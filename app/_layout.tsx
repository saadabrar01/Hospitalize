import { useColorScheme } from "@/hooks/use-color-scheme";
import {
  DarkTheme,
  DefaultTheme,
  ThemeProvider,
} from "@react-navigation/native";
import { Stack, useRouter } from "expo-router";
import { useCallback, useEffect } from "react";
import "react-native-reanimated";
import {
  setupForegroundNotificationListener,
  setupNotificationOpenListener,
} from "../utils/notificationHelper";

export default function RootLayout() {
  const colorScheme = useColorScheme();
  const router = useRouter();
  const openAppointmentQueue = useCallback(
    (_appointmentId?: string) => {
      router.push("/screens/doctor/AppointmentQueue");
    },
    [router],
  );

  useEffect(
    () => setupForegroundNotificationListener(openAppointmentQueue),
    [openAppointmentQueue],
  );
  useEffect(
    () => setupNotificationOpenListener(openAppointmentQueue),
    [openAppointmentQueue],
  );

  return (
    <ThemeProvider value={colorScheme === "dark" ? DarkTheme : DefaultTheme}>
      <Stack screenOptions={{ headerShown: false }}>
        {/* Yahan hum ne sirf main screens define karni hain */}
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
      </Stack>
    </ThemeProvider>
  );
}
