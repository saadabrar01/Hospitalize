import messaging, {
  FirebaseMessagingTypes,
} from "@react-native-firebase/messaging";
import { arrayUnion, doc, updateDoc } from "firebase/firestore";
import { Alert, Platform } from "react-native";
import { db } from "../firebaseConfig";

// Background / quit-state messages (runs outside React — headless JS task).
// Android shows notification-payload messages automatically in system tray.
// This handler is needed for data-only messages or extra processing.
messaging().setBackgroundMessageHandler(async (_remoteMessage) => {
  // Notification payload wale messages Android automatically show karta hai.
  // Data-only messages ke liye yahan custom logic add kar sakte hain.
});


// 1. User se Notification ki Permission mangein aur FCM Token lein
export async function registerForPushNotificationsAsync(): Promise<
  string | null
> {
  if (Platform.OS === "web") return null;

  // Permission request karein (Android 13+ ke liye zaroori hai)
  const authStatus = await messaging().requestPermission();
  const enabled =
    authStatus === messaging.AuthorizationStatus.AUTHORIZED ||
    authStatus === messaging.AuthorizationStatus.PROVISIONAL;

  if (enabled) {
    // Direct native FCM token get karein
    const fcmToken = await messaging().getToken();
    return fcmToken;
  } else {
    Alert.alert(
      "Permission Denied",
      "Notification permission was not granted.",
    );
    return null;
  }
}

// 2. Token ko Firestore mein save karne ka function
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
    console.log("FCM Token saved successfully:", token);
  }
}

// 3. Foreground Notifications Handle karne ke liye listener (with explicit Firebase type)
type AppointmentNotificationHandler = (appointmentId?: string) => void;

function isAppointmentNotification(
  remoteMessage: FirebaseMessagingTypes.RemoteMessage,
): boolean {
  return remoteMessage.data?.route === "appointment-queue";
}

function appointmentIdFrom(
  remoteMessage: FirebaseMessagingTypes.RemoteMessage,
): string | undefined {
  const appointmentId = remoteMessage.data?.appointmentId;
  return typeof appointmentId === "string" ? appointmentId : undefined;
}

// Android shows FCM notification payloads in its system tray when the app is
// backgrounded or closed. In the foreground, show an in-app action instead.
export function setupForegroundNotificationListener(
  onAppointmentNotification?: AppointmentNotificationHandler,
): () => void {
  const unsubscribe = messaging().onMessage(
    async (remoteMessage: FirebaseMessagingTypes.RemoteMessage) => {
      if (isAppointmentNotification(remoteMessage) && onAppointmentNotification) {
        Alert.alert(
          remoteMessage.notification?.title || "New appointment",
          remoteMessage.notification?.body || "You have a new appointment.",
          [
            { text: "Later", style: "cancel" },
            {
              text: "Open appointments",
              onPress: () =>
                onAppointmentNotification(appointmentIdFrom(remoteMessage)),
            },
          ],
        );
        return;
      }

      Alert.alert(
        remoteMessage.notification?.title || "New Notification",
        remoteMessage.notification?.body || "",
      );
    },
  );
  return unsubscribe;
}

// Background and quit-state notification taps are delivered through these APIs.
export function setupNotificationOpenListener(
  onAppointmentNotification: AppointmentNotificationHandler,
): () => void {
  if (Platform.OS === "web") return () => undefined;

  const handleOpen = (remoteMessage: FirebaseMessagingTypes.RemoteMessage) => {
    if (isAppointmentNotification(remoteMessage)) {
      onAppointmentNotification(appointmentIdFrom(remoteMessage));
    }
  };

  const unsubscribe = messaging().onNotificationOpenedApp(handleOpen);
  void messaging()
    .getInitialNotification()
    .then((remoteMessage) => {
      if (remoteMessage) handleOpen(remoteMessage);
    })
    .catch((error) => console.warn("Could not read initial notification", error));

  return unsubscribe;
}
