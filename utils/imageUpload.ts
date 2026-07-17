import * as FileSystem from "expo-file-system/legacy";
import {
  collection,
  getDocs,
  query,
  where,
  writeBatch,
} from "firebase/firestore";
import { db } from "../firebaseConfig";

const REMOTE_URI_PATTERN = /^https?:\/\//i;
const LOCAL_URI_PATTERN = /^(file|content|ph|assets-library):\/\//i;
const cloudName = process.env.EXPO_PUBLIC_CLOUDINARY_CLOUD_NAME;
const uploadPreset = process.env.EXPO_PUBLIC_CLOUDINARY_UPLOAD_PRESET;

export function isRemoteImageUri(uri: string): boolean {
  return REMOTE_URI_PATTERN.test(uri);
}

export function isLocalImageUri(uri: string): boolean {
  return LOCAL_URI_PATTERN.test(uri);
}

async function resolveLocalUri(uri: string): Promise<string> {
  if (uri.startsWith("content://") || uri.startsWith("ph://")) {
    const dest = `${FileSystem.cacheDirectory}upload-${Date.now()}.jpg`;
    await FileSystem.copyAsync({ from: uri, to: dest });
    return dest;
  }
  return uri;
}

function getImageContentType(uri: string): string {
  const extension = uri.split("?")[0].split(".").pop()?.toLowerCase();
  if (extension === "png") return "image/png";
  if (extension === "webp") return "image/webp";
  if (extension === "heic" || extension === "heif") return "image/heic";
  return "image/jpeg";
}

function getImageFileName(uri: string): string {
  const extension = uri.split("?")[0].split(".").pop()?.toLowerCase();
  return `profile-${Date.now()}.${extension || "jpg"}`;
}

/**
 * Upload a local image URI to Cloudinary and return its secure URL.
 * This uses React Native multipart form data and does not use Firebase Storage.
 * Remote URLs are returned unchanged.
 */
export async function uploadImageToCloudinary(
  localUri: string,
  folder: string,
): Promise<string> {
  if (!localUri) {
    throw new Error("No image selected.");
  }

  if (isRemoteImageUri(localUri)) {
    return localUri;
  }

  if (!cloudName || !uploadPreset) {
    throw new Error(
      "Cloudinary configuration missing. Add EXPO_PUBLIC_CLOUDINARY_CLOUD_NAME and EXPO_PUBLIC_CLOUDINARY_UPLOAD_PRESET to .env, then restart Expo.",
    );
  }

  try {
    const readableUri = await resolveLocalUri(localUri);
    const formData = new FormData();
    formData.append("file", {
      uri: readableUri,
      name: getImageFileName(readableUri),
      type: getImageContentType(readableUri),
    } as never);
    formData.append("upload_preset", uploadPreset);
    formData.append("folder", folder);

    const response = await fetch(
      `https://api.cloudinary.com/v1_1/${encodeURIComponent(cloudName)}/image/upload`,
      { method: "POST", body: formData },
    );
    const payload = (await response.json()) as {
      secure_url?: string;
      error?: { message?: string };
    };

    if (!response.ok || !payload.secure_url) {
      throw new Error(payload.error?.message || "Cloudinary image upload failed.");
    }

    return payload.secure_url;
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Cloudinary image upload failed.";
    throw new Error(`Photo upload failed: ${message}`);
  }
}

/** Update a patient's avatar in every existing appointment. */
export async function syncPatientImageInAppointments(
  patientId: string,
  imageUrl: string,
): Promise<void> {
  const q = query(
    collection(db, "AppointmentfromDoctor"),
    where("patientId", "==", patientId),
  );

  const snapshot = await getDocs(q);
  if (snapshot.empty) return;

  const batch = writeBatch(db);
  snapshot.forEach((docSnap) => {
    batch.update(docSnap.ref, { patientImage: imageUrl });
  });
  await batch.commit();
}

/** Update a doctor's avatar in every existing appointment. */
export async function syncDoctorImageInAppointments(
  doctorId: string,
  imageUrl: string,
): Promise<void> {
  const q = query(
    collection(db, "AppointmentfromDoctor"),
    where("doctorId", "==", doctorId),
  );

  const snapshot = await getDocs(q);
  if (snapshot.empty) return;

  const batch = writeBatch(db);
  snapshot.forEach((docSnap) => {
    batch.update(docSnap.ref, { doctorImage: imageUrl });
  });
  await batch.commit();
}

export function defaultPatientAvatar(uid: string): string {
  return `https://i.pravatar.cc/150?u=${uid}`;
}
