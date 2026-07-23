import * as Notifications from "expo-notifications";
import { arrayUnion, doc, updateDoc } from "firebase/firestore";
import { Platform } from "react-native";
import { db } from "../firebaseConfig";

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

export async function registerForPushNotificationsAsync(): Promise<
  string | null
> {
  if (Platform.OS === "web") return null;

  const { status: existingStatus } = await Notifications.getPermissionsAsync();
  let finalStatus = existingStatus;

  if (existingStatus !== "granted") {
    const { status } = await Notifications.requestPermissionsAsync();
    finalStatus = status;
  }

  if (finalStatus !== "granted") {
    return null;
  }

  const token = await Notifications.getExpoPushTokenAsync();
  return token.data;
}

export async function saveTokenToFirestore(
  userId: string,
  role: "doctors" | "patients",
): Promise<void> {
  const token = await registerForPushNotificationsAsync();
  if (token) {
    const userRef = doc(db, role, userId);
    await updateDoc(userRef, {
      fcmTokens: arrayUnion(token),
    });
    console.log("Expo Push Token saved:", token);
  }
}

type NotificationHandler = (appointmentId?: string) => void;

function isAppointmentNotification(
  data: Record<string, unknown> | undefined,
): boolean {
  return data?.route === "appointment-queue";
}

function appointmentIdFrom(
  data: Record<string, unknown> | undefined,
): string | undefined {
  const id = data?.appointmentId;
  return typeof id === "string" ? id : undefined;
}

export function setupForegroundNotificationListener(
  onAppointmentNotification?: NotificationHandler,
): () => void {
  const subscription = Notifications.addNotificationReceivedListener(
    (notification) => {
      const data = notification.request.content.data as Record<
        string,
        unknown
      >;

      if (isAppointmentNotification(data) && onAppointmentNotification) {
        onAppointmentNotification(appointmentIdFrom(data));
      }
    },
  );
  return () => subscription.remove();
}

export function setupNotificationOpenListener(
  onAppointmentNotification: NotificationHandler,
): () => void {
  const subscription = Notifications.addNotificationResponseReceivedListener(
    (response) => {
      const data = response.notification.request.content.data as Record<
        string,
        unknown
      >;
      if (isAppointmentNotification(data)) {
        onAppointmentNotification(appointmentIdFrom(data));
      }
    },
  );
  return () => subscription.remove();
}

export function handleInitialNotification(
  response: Notifications.NotificationResponse | null,
  onAppointmentNotification: NotificationHandler,
): void {
  if (!response) return;
  const data = response.notification.request.content.data as Record<
    string,
    unknown
  >;
  if (isAppointmentNotification(data)) {
    onAppointmentNotification(appointmentIdFrom(data));
  }
}
