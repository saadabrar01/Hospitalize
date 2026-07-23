import { Ionicons } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";
import { signInWithEmailAndPassword } from "firebase/auth";
import { doc, getDoc } from "firebase/firestore";
import React, { useState } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { auth, db } from "../../firebaseConfig";
import { saveTokenToFirestore } from "../../utils/notificationHelper";

const LoginSC = () => {
  const [showPassword, setShowPassword] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const router = useRouter();
  const params = useLocalSearchParams();
  const selectedRole = params.role === "Doctor" ? "Doctor" : "Patient";

  const handleLogin = async () => {
    if (!email || !password) {
      alert("Please enter your email and password");
      return;
    }

    try {
      const userCredential = await signInWithEmailAndPassword(
        auth,
        email,
        password,
      );
      const user = userCredential.user;
      const collectionName = selectedRole === "Doctor" ? "doctors" : "patients";
      const userDoc = await getDoc(doc(db, collectionName, user.uid));

      if (!userDoc.exists()) {
        alert(`No ${selectedRole.toLowerCase()} account found for this user.`);
        return;
      }

      const userData = userDoc.data();
      const userRole = userData.role || (selectedRole === "Doctor" ? "Doctor" : "Patient");
      if (userRole.toLowerCase() !== selectedRole.toLowerCase()) {
        alert("This account does not belong to the selected portal.");
        return;
      }

      try {
        await saveTokenToFirestore(
          user.uid,
          selectedRole === "Doctor" ? "doctors" : "patients",
        );
      } catch (tokenError) {
        console.warn("Could not save FCM token during login", tokenError);
      }

      router.replace(
        selectedRole === "Doctor"
          ? "/screens/doctor/DoctorHome"
          : "/screens/patient/UserDashboard",
      );
    } catch (error: any) {
      alert(error.message);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        style={{ flex: 1 }}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
        >
          {/* Header Logo */}
          <View style={styles.logoContainer}>
            <View style={styles.logoCircle}>
              <Ionicons name="medical" size={24} color="#fff" />
            </View>
            <Text style={styles.brandName}>MedPulse</Text>
          </View>

          {/* Login Card */}
          <View style={styles.card}>
          <Text style={styles.title}>Welcome back</Text>
          <Text style={styles.subtitle}>
            Enter your credentials to access your portal
          </Text>
          <View style={styles.roleBadge}>
            <Text style={styles.roleBadgeText}>Portal: {selectedRole}</Text>
          </View>

          {/* Email Input */}
          <Text style={styles.label}>Email Address</Text>
          <View style={styles.inputContainer}>
            <Ionicons
              name="mail-outline"
              size={20}
              color="#667085"
              style={styles.inputIcon}
            />
            <TextInput
              placeholder="alex.johnson@example.com"
              style={styles.input}
              keyboardType="email-address"
              placeholderTextColor="#98a2b3"
              value={email}
              onChangeText={setEmail}
              autoCapitalize="none"
            />
          </View>

          {/* Password Input */}
          <Text style={styles.label}>Password</Text>
          <View style={styles.inputContainer}>
            <Ionicons
              name="lock-closed-outline"
              size={20}
              color="#667085"
              style={styles.inputIcon}
            />
            <TextInput
              placeholder="••••••••"
              secureTextEntry={!showPassword}
              style={styles.input}
              placeholderTextColor="#98a2b3"
              value={password}
              onChangeText={setPassword}
            />
            <TouchableOpacity onPress={() => setShowPassword(!showPassword)}>
              <Ionicons
                name={showPassword ? "eye-off-outline" : "eye-outline"}
                size={20}
                color="#667085"
              />
            </TouchableOpacity>
          </View>

          <TouchableOpacity
            onPress={() => router.push("/screens/ForgotPasswordSC")}
            style={styles.forgotPassword}
          >
            <Text style={styles.forgotText}>Forgot Password?</Text>
          </TouchableOpacity>

          <TouchableOpacity onPress={handleLogin} style={styles.loginButton}>
            <Text style={styles.buttonText}>Log In</Text>
          </TouchableOpacity>

          {/* Divider */}
          <View style={styles.dividerContainer}>
            <View style={styles.divider} />
            <Text style={styles.dividerText}>Or continue with</Text>
            <View style={styles.divider} />
          </View>

          {/* Social Buttons */}
          <View style={styles.socialContainer}>
            <TouchableOpacity style={styles.socialButton}>
              <Ionicons name="logo-google" size={20} color="#000" />
              <Text style={styles.socialText}> Google</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.socialButton}>
              <Ionicons name="logo-apple" size={20} color="#000" />
              <Text style={styles.socialText}> Apple</Text>
            </TouchableOpacity>
          </View>

          <Text style={styles.footerText}>
            New to MedPulse?{" "}
            <Text
              onPress={() =>
                router.push({
                  pathname: "/screens/SignupSC",
                  params: { role: selectedRole },
                })
              }
              style={styles.signUp}
            >
              Sign Up
            </Text>
          </Text>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#f4f7fa" },
  scrollContent: { flexGrow: 1, padding: 25, paddingBottom: 40 },
  logoContainer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    marginVertical: 30,
  },
  logoCircle: {
    backgroundColor: "#2c7bf5",
    padding: 8,
    borderRadius: 12,
    marginRight: 10,
  },
  brandName: { fontSize: 24, fontWeight: "800", color: "#0a1931" },
  card: {
    backgroundColor: "#fff",
    padding: 25,
    borderRadius: 24,
    elevation: 5,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 10,
  },
  title: {
    fontSize: 28,
    fontWeight: "900",
    color: "#0a1931",
    textAlign: "center",
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 15,
    color: "#667085",
    textAlign: "center",
    marginBottom: 12,
  },
  roleBadge: {
    alignSelf: "center",
    backgroundColor: "#eef6ff",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    marginBottom: 20,
  },
  roleBadgeText: { color: "#2c7bf5", fontWeight: "700" },
  label: { fontSize: 14, fontWeight: "600", color: "#344054", marginBottom: 8 },
  inputContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#f9fafb",
    borderWidth: 1,
    borderColor: "#eaecf0",
    borderRadius: 12,
    paddingHorizontal: 15,
    marginBottom: 20,
  },
  inputIcon: { marginRight: 10 },
  input: { flex: 1, paddingVertical: 14, fontSize: 16, color: "#0a1931" },
  forgotPassword: { alignSelf: "flex-end", marginBottom: 20 },
  forgotText: { color: "#2c7bf5", fontWeight: "600" },
  loginButton: {
    backgroundColor: "#0056b3",
    paddingVertical: 18,
    borderRadius: 12,
    alignItems: "center",
  },
  buttonText: { color: "#fff", fontSize: 16, fontWeight: "700" },
  dividerContainer: {
    flexDirection: "row",
    alignItems: "center",
    marginVertical: 25,
  },
  divider: { flex: 1, height: 1, backgroundColor: "#eaecf0" },
  dividerText: { marginHorizontal: 10, color: "#667085", fontSize: 13 },
  socialContainer: { flexDirection: "row", gap: 15, marginBottom: 25 },
  socialButton: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "#eaecf0",
    paddingVertical: 14,
    borderRadius: 12,
  },
  socialText: { fontWeight: "600", marginLeft: 8 },
  footerText: { textAlign: "center", color: "#667085" },
  signUp: { color: "#2c7bf5", fontWeight: "bold" },
});

export default LoginSC;
