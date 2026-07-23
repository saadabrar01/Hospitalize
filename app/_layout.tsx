import { useColorScheme } from "@/hooks/use-color-scheme";
import {
  DarkTheme,
  DefaultTheme,
  ThemeProvider,
} from "@react-navigation/native";
import { Stack, useRouter } from "expo-router";
import { KeyboardProvider } from "react-native-keyboard-controller";
import { useCallback, useEffect, useState } from "react";
import "react-native-reanimated";
import { getAuth } from "firebase/auth";
import { doc, getDoc } from "firebase/firestore";
import { db } from "../firebaseConfig";
import {
  setupForegroundNotificationListener,
  setupNotificationOpenListener,
  handleInitialNotification,
} from "../utils/notificationHelper";
import { useLastNotificationResponse } from "expo-notifications";

export default function RootLayout() {
  const colorScheme = useColorScheme();
  const router = useRouter();
  const [userRole, setUserRole] = useState<"Doctor" | "Patient" | null>(null);
  const lastResponse = useLastNotificationResponse();

  const user = getAuth().currentUser;

  useEffect(() => {
    if (!user?.uid) return;

    (async () => {
      try {
        const doctorDoc = await getDoc(doc(db, "doctors", user.uid));
        if (doctorDoc.exists()) {
          setUserRole("Doctor");
          return;
        }
        const patientDoc = await getDoc(doc(db, "patients", user.uid));
        if (patientDoc.exists()) {
          setUserRole("Patient");
        }
      } catch (error) {
        console.warn("Could not determine user role", error);
      }
    })();
  }, [user?.uid]);

  const handleNotificationTap = useCallback(
    (_appointmentId?: string) => {
      if (userRole === "Doctor") {
        router.push("/screens/doctor/AppointmentQueue");
      } else {
        router.push("/screens/patient/UserDashboard");
      }
    },
    [router, userRole],
  );

  useEffect(
    () => setupForegroundNotificationListener(handleNotificationTap),
    [handleNotificationTap],
  );
  useEffect(
    () => setupNotificationOpenListener(handleNotificationTap),
    [handleNotificationTap],
  );

  useEffect(() => {
    if (lastResponse && userRole) {
      handleInitialNotification(lastResponse, handleNotificationTap);
    }
  }, [lastResponse, userRole, handleNotificationTap]);

  return (
    <KeyboardProvider>
      <ThemeProvider value={colorScheme === "dark" ? DarkTheme : DefaultTheme}>
        <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="index" />
        <Stack.Screen name="screens/SplashSC" />
        <Stack.Screen name="screens/OnboardingSC" />
        <Stack.Screen name="screens/LoginSC" />
        <Stack.Screen name="screens/SignupSC" />
        <Stack.Screen name="screens/PortalSelectionSC" />

        <Stack.Screen name="screens/patient/UserDashboard" />
        <Stack.Screen name="screens/patient/NotificationsScreen" />
        <Stack.Screen name="screens/patient/DoctorExamine" />
        <Stack.Screen name="screens/patient/BookingAppointment" />
        <Stack.Screen name="screens/patient/PatientProfileScreen" />
        <Stack.Screen name="screens/patient/PrescriptionDetails" />
        <Stack.Screen name="screens/doctor/AppointmentQueue" />
        <Stack.Screen name="screens/doctor/PatientDetails" />
        <Stack.Screen name="screens/doctor/PrescriptionForm" />
        <Stack.Screen name="screens/doctor/ScheduleManager" />
        <Stack.Screen name="screens/doctor/DoctorProfileScreen" />
        <Stack.Screen name="screens/doctor/DoctorNotificationsScreen" />
        </Stack>
      </ThemeProvider>
    </KeyboardProvider>
  );
}
