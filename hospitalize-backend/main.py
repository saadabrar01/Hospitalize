import os
from pathlib import Path
from typing import Literal

import firebase_admin
from fastapi import FastAPI, Depends, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from firebase_admin import auth, credentials, firestore, messaging
from pydantic import BaseModel, Field


BASE_DIR = Path(__file__).resolve().parent
SERVICE_ACCOUNT_ENV = "FIREBASE_SERVICE_ACCOUNT_PATH"
security = HTTPBearer(auto_error=False)


def get_service_account_path() -> Path:
    """Locate the Firebase Admin service-account JSON without hard-coding its name."""
    configured_path = os.getenv(SERVICE_ACCOUNT_ENV)
    if configured_path:
        path = Path(configured_path).expanduser()
        if not path.is_absolute():
            path = BASE_DIR / path
        if path.is_file():
            return path
        raise RuntimeError(f"{SERVICE_ACCOUNT_ENV} does not point to a file.")

    keys = list(BASE_DIR.glob("*-firebase-adminsdk-*.json"))
    if len(keys) == 1:
        return keys[0]
    if not keys:
        raise RuntimeError(
            "Firebase service-account JSON was not found in hospitalize-backend. "
            f"Set {SERVICE_ACCOUNT_ENV} to its file name or path."
        )
    raise RuntimeError(
        f"Multiple Firebase service-account JSON files were found. Set {SERVICE_ACCOUNT_ENV}."
    )


if not firebase_admin._apps:
    firebase_admin.initialize_app(credentials.Certificate(get_service_account_path()))

db = firestore.client()
app = FastAPI(title="Hospitalize notifications API")

# React Native apps do not need CORS, but this keeps the endpoint usable from Expo web.
cors_origins = [origin.strip() for origin in os.getenv("CORS_ORIGINS", "*").split(",")]
app.add_middleware(
    CORSMiddleware,
    allow_origins=cors_origins,
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)


class AppointmentRequest(BaseModel):
    patientId: str = Field(min_length=1)
    patientName: str = Field(min_length=1)
    patientImage: str = ""
    doctorId: str = Field(min_length=1)
    doctorName: str = Field(min_length=1)
    doctorSpecialty: str = ""
    doctorImage: str = ""
    date: str = Field(min_length=1)
    time: str = Field(min_length=1)
    reason: str = ""
    type: Literal["In-Clinic", "Remote"] = "In-Clinic"


def require_patient(
    token: HTTPAuthorizationCredentials | None = Depends(security),
) -> str:
    if token is None:
        raise HTTPException(status_code=401, detail="Missing Firebase ID token.")
    try:
        return auth.verify_id_token(token.credentials)["uid"]
    except Exception as error:
        raise HTTPException(status_code=401, detail="Invalid Firebase ID token.") from error


@app.get("/health")
def health() -> dict[str, str]:
    return {"status": "ok"}


@app.post("/book-appointment")
def book_appointment(
    appointment: AppointmentRequest,
    authenticated_patient_id: str = Depends(require_patient),
) -> dict[str, object]:
    if appointment.patientId != authenticated_patient_id:
        raise HTTPException(status_code=403, detail="patientId does not match the signed-in user.")

    doctor_snapshot = db.collection("doctors").document(appointment.doctorId).get()
    if not doctor_snapshot.exists:
        raise HTTPException(status_code=404, detail="Doctor not found.")

    appointment_data = {
        **appointment.model_dump(),
        "status": "Pending",
        "createdAt": firestore.SERVER_TIMESTAMP,
    }
    appointment_ref = db.collection("AppointmentfromDoctor").document()
    batch = db.batch()
    batch.set(appointment_ref, appointment_data)
    batch.set(
        db.collection("notifications").document(),
        {
            "userId": appointment.doctorId,
            "title": "New Appointment",
            "body": f"Appointment with {appointment.patientName}",
            "route": "appointment-queue",
            "appointmentId": appointment_ref.id,
            "read": False,
            "createdAt": firestore.SERVER_TIMESTAMP,
        },
    )
    batch.commit()

    raw_tokens = doctor_snapshot.to_dict().get("fcmTokens", [])
    fcm_tokens = list(dict.fromkeys(token for token in raw_tokens if isinstance(token, str) and token))
    if not fcm_tokens:
        return {
            "status": "booked_without_push_token",
            "appointmentId": appointment_ref.id,
            "message": "Appointment saved, but the doctor has no registered device token.",
        }

    try:
        response = messaging.send_each_for_multicast(
            messaging.MulticastMessage(
                notification=messaging.Notification(
                    title="New appointment booked",
                    body=f"{appointment.patientName} booked {appointment.date} at {appointment.time}.",
                ),
                data={
                    "route": "appointment-queue",
                    "appointmentId": appointment_ref.id,
                },
                tokens=fcm_tokens,
                android=messaging.AndroidConfig(
                    priority="high",
                ),
            )
        )
    except Exception as error:
        # The booking must remain successful even if FCM is temporarily unavailable.
        return {
            "status": "booked_push_failed",
            "appointmentId": appointment_ref.id,
            "message": "Appointment saved, but the push notification could not be sent.",
            "pushError": str(error),
        }

    return {
        "status": "success",
        "appointmentId": appointment_ref.id,
        "successCount": response.success_count,
        "failureCount": response.failure_count,
    }
