import { Redirect } from "expo-router";

export default function Index() {
  // Yahan tum apni SplashSC ka path do
  // Agar SplashSC "app/screens/SplashSC.tsx" mein hai, to path "screens/SplashSC" hoga
  return <Redirect href="/screens/SplashSC" />;
}
