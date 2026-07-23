import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React, { useState } from "react";
import {
  SafeAreaView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

const PortalSelectionSC = () => {
  const router = useRouter();
  const [selectedRole, setSelectedRole] = useState<"Doctor" | "Patient" | null>(
    null,
  );

  const handleSelection = (role: "Doctor" | "Patient") => {
    setSelectedRole(role);
  };

  const goToLogin = () => {
    if (!selectedRole) return;
    router.push({
      pathname: "/screens/LoginSC",
      params: { role: selectedRole },
    });
  };

  const goToSignup = () => {
    if (!selectedRole) return;
    router.push({
      pathname: "/screens/SignupSC",
      params: { role: selectedRole },
    });
  };

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.logoCircle}>
          <Ionicons name="medical" size={24} color="#fff" />
        </View>
        <Text style={styles.brandName}>MedPulse</Text>
      </View>

      {/* Main Text */}
      <Text style={styles.title}>Select Your Portal</Text>
      <Text style={styles.subtitle}>
        Easily select your preferred doctor and manage your health journey
        through our intuitive portal
      </Text>

      {/* Patient Portal */}
      <TouchableOpacity
        style={[styles.card, styles.patientCard]}
        onPress={() => handleSelection("Patient")}
      >
        <View style={styles.iconBoxPatient}>
          <Ionicons name="person-outline" size={28} color="#2c7bf5" />
        </View>
        <View style={styles.cardContent}>
          <Text style={styles.cardTitle}>Patient Portal</Text>
          <Text style={styles.cardDesc}>
            View records and book appointments.
          </Text>
        </View>
        <Ionicons name="chevron-forward" size={24} color="#2c7bf5" />
      </TouchableOpacity>

      {/* Doctor Portal */}
      <TouchableOpacity
        style={[styles.card, styles.doctorCard]}
        onPress={() => handleSelection("Doctor")}
      >
        <View style={styles.iconBoxDoctor}>
          <MaterialCommunityIcons name="stethoscope" size={28} color="#fff" />
        </View>
        <View style={styles.cardContent}>
          <Text style={styles.cardTitleDoctor}>Doctor Portal</Text>
          <Text style={styles.cardDescDoctor}>
            Manage patients and digital prescriptions.
          </Text>
        </View>
        <Ionicons name="chevron-forward" size={24} color="#fff" />
      </TouchableOpacity>

      {selectedRole ? (
        <View style={styles.actionBox}>
          <Text style={styles.selectedRoleText}>
            Selected Portal: {selectedRole}
          </Text>
          <View style={styles.actionRow}>
            <TouchableOpacity
              style={styles.secondaryAction}
              onPress={goToLogin}
            >
              <Text style={styles.secondaryActionText}>Log In</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.primaryAction} onPress={goToSignup}>
              <Text style={styles.primaryActionText}>Sign Up</Text>
            </TouchableOpacity>
          </View>
        </View>
      ) : null}

      {/* Footer */}
      <View style={styles.footer}>
        <Text style={styles.newAccount}>
          Do not have an account?
          <Text
            style={styles.link}
            onPress={() =>
              router.push({
                pathname: "/screens/SignupSC",
                params: { role: selectedRole || "Patient" },
              })
            }
          >
            {" "}
            Sign Up
          </Text>
        </Text>
      </View>
    </SafeAreaView>
  );
};

// Styles wahi rahenge jo tumne diye hain
const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#f4f7fa", padding: 25 },
  header: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 40,
    marginTop: 10,
  },
  logoCircle: {
    backgroundColor: "#2c7bf5",
    padding: 8,
    borderRadius: 12,
    marginRight: 10,
  },
  brandName: { fontSize: 22, fontWeight: "800", color: "#0a1931" },
  title: {
    fontSize: 32,
    fontWeight: "900",
    color: "#0a1931",
    marginBottom: 10,
  },
  subtitle: {
    fontSize: 16,
    color: "#667085",
    marginBottom: 40,
    lineHeight: 24,
  },
  card: {
    flexDirection: "row",
    alignItems: "center",
    padding: 22,
    borderRadius: 20,
    marginBottom: 20,
    elevation: 5,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
  },
  patientCard: { backgroundColor: "#fff" },
  doctorCard: { backgroundColor: "#1a5dbf" },
  iconBoxPatient: {
    backgroundColor: "#eef6ff",
    padding: 15,
    borderRadius: 15,
    marginRight: 15,
  },
  iconBoxDoctor: {
    backgroundColor: "rgba(255,255,255,0.2)",
    padding: 15,
    borderRadius: 15,
    marginRight: 15,
  },
  cardContent: { flex: 1 },
  cardTitle: { fontSize: 18, fontWeight: "700", color: "#0a1931" },
  cardTitleDoctor: { fontSize: 18, fontWeight: "700", color: "#fff" },
  cardDesc: { fontSize: 14, color: "#667085", marginTop: 4 },
  cardDescDoctor: { fontSize: 14, color: "#d1d9e6", marginTop: 4 },
  footer: { marginTop: 12, alignItems: "center", marginBottom: 30 },
  newAccount: { fontSize: 15, color: "#667085" },
  link: { color: "#2c7bf5", fontWeight: "bold" },
  actionBox: {
    backgroundColor: "#fff",
    borderRadius: 16,
    padding: 14,
    marginTop: 8,
    marginBottom: 10,
    width: "100%",
  },
  selectedRoleText: {
    fontSize: 14,
    fontWeight: "700",
    color: "#0a1931",
    marginBottom: 10,
  },
  actionRow: { flexDirection: "row", gap: 10 },
  secondaryAction: {
    flex: 1,
    backgroundColor: "#eef6ff",
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: "center",
  },
  secondaryActionText: { color: "#2c7bf5", fontWeight: "700" },
  primaryAction: {
    flex: 1,
    backgroundColor: "#1a5dbf",
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: "center",
  },
  primaryActionText: { color: "#fff", fontWeight: "700" },
});

export default PortalSelectionSC;
