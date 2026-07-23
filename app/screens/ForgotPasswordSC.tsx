import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useRouter } from "expo-router";
import React from "react";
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

const ForgotPasswordSC = () => {
  const router = useRouter();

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
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => router.back()}
          >
            <View style={styles.iconCircle}>
              <Ionicons name="arrow-back" size={20} color="#2c7bf5" />
            </View>
          </TouchableOpacity>
          <Text style={styles.brandName}>MedPulse</Text>
        </View>

        {/* Reset Card */}
        <View style={styles.card}>
          <View style={styles.lockIconBox}>
            <Ionicons name="lock-closed" size={32} color="#2c7bf5" />
          </View>
          <Text style={styles.title}>Forgot Password?</Text>
          <Text style={styles.description}>
            No worries! Enter your email and we will send you a reset link.
          </Text>

          <Text style={styles.label}>Email Address</Text>
          <View style={styles.inputContainer}>
            <Ionicons
              name="mail-outline"
              size={20}
              color="#667085"
              style={styles.inputIcon}
            />
            <TextInput
              placeholder="e.g. alex@medical.com"
              style={styles.input}
              keyboardType="email-address"
            />
          </View>

          <TouchableOpacity style={styles.resetButton}>
            <LinearGradient
              colors={["#2c7bf5", "#1a5dbf"]}
              style={styles.gradientButton}
            >
              <Text style={styles.buttonText}>Send Reset Link</Text>
            </LinearGradient>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => router.back()}
            style={styles.backToLoginBtn}
          >
            <Text style={styles.footerLink}>Back to Login</Text>
          </TouchableOpacity>
        </View>

        <Text style={styles.copyright}>© 2026 MedPulse Medical Systems.</Text>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#f8fbff" },
  scrollContent: { flexGrow: 1, padding: 25, paddingBottom: 40 },
  header: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 40,
    marginTop: 10,
  },
  // FIX: Ye property missing thi
  backButton: { marginRight: 5 },
  iconCircle: { backgroundColor: "#eef6ff", padding: 10, borderRadius: 12 },
  brandName: {
    fontSize: 20,
    fontWeight: "800",
    color: "#0a1931",
    marginLeft: 15,
  },
  card: {
    backgroundColor: "#fff",
    padding: 30,
    borderRadius: 30,
    elevation: 8,
    shadowColor: "#2c7bf5",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 20,
  },
  lockIconBox: {
    width: 70,
    height: 70,
    backgroundColor: "#eef6ff",
    borderRadius: 35,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 20,
    alignSelf: "center",
  },
  title: {
    fontSize: 26,
    fontWeight: "900",
    color: "#0a1931",
    marginBottom: 12,
    textAlign: "center",
  },
  description: {
    fontSize: 15,
    color: "#667085",
    marginBottom: 30,
    lineHeight: 22,
    textAlign: "center",
    paddingHorizontal: 10,
  },
  label: { fontSize: 14, fontWeight: "600", color: "#344054", marginBottom: 8 },
  inputContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#f9fafb",
    borderWidth: 1.5,
    borderColor: "#eaecf0",
    borderRadius: 16,
    paddingHorizontal: 15,
    marginBottom: 25,
  },
  inputIcon: { marginRight: 10 },
  input: { flex: 1, paddingVertical: 16, fontSize: 16 },
  resetButton: { borderRadius: 16, overflow: "hidden", marginBottom: 20 },
  gradientButton: { paddingVertical: 18, alignItems: "center" },
  buttonText: { color: "#fff", fontSize: 16, fontWeight: "700" },
  backToLoginBtn: { alignItems: "center" },
  footerLink: { color: "#2c7bf5", fontWeight: "bold", fontSize: 16 },
  copyright: {
    textAlign: "center",
    color: "#98a2b3",
    fontSize: 12,
    marginTop: "auto",
    marginBottom: 10,
  },
});

export default ForgotPasswordSC;
