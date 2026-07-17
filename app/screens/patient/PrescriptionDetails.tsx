import { Ionicons } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";
import { getAuth } from "firebase/auth";
import { doc, getDoc } from "firebase/firestore";
import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { db } from "../../../firebaseConfig";

interface Medicine {
  name: string;
  dosage: string;
  duration: string;
  frequency: string;
}

interface Prescription {
  diagnosis: string;
  instructions: string;
  medicines: Medicine[];
  issuedAt: string;
  appointmentDate: string;
  appointmentTime: string;
}

const PrescriptionDetails = () => {
  const router = useRouter();
  const { prescriptionId } = useLocalSearchParams<{ prescriptionId?: string }>();
  const user = getAuth().currentUser;
  const [prescription, setPrescription] = useState<Prescription | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const loadPrescription = async () => {
      if (!prescriptionId || !user?.uid) {
        setError("Prescription is unavailable.");
        setIsLoading(false);
        return;
      }

      try {
        const prescriptionDoc = await getDoc(
          doc(db, "prescriptions", prescriptionId),
        );
        if (!prescriptionDoc.exists()) {
          setError("Prescription not found.");
          return;
        }

        const data = prescriptionDoc.data();
        if (data.patientId !== user.uid) {
          setError("You cannot view this prescription.");
          return;
        }

        setPrescription({
          diagnosis: data.diagnosis || "No diagnosis provided",
          instructions: data.instructions || "No additional instructions.",
          medicines: Array.isArray(data.medicines) ? data.medicines : [],
          issuedAt: data.issuedAt || "",
          appointmentDate: data.appointmentDate || "",
          appointmentTime: data.appointmentTime || "",
        });
      } catch (loadError) {
        console.log("Failed to load prescription", loadError);
        setError("Could not load the prescription. Please try again.");
      } finally {
        setIsLoading(false);
      }
    };

    loadPrescription();
  }, [prescriptionId, user?.uid]);

  if (isLoading) {
    return (
      <SafeAreaView style={styles.centered}>
        <ActivityIndicator size="large" color="#2563eb" />
      </SafeAreaView>
    );
  }

  if (!prescription || error) {
    return (
      <SafeAreaView style={styles.centered}>
        <Ionicons name="document-text-outline" size={48} color="#94a3b8" />
        <Text style={styles.errorText}>{error || "Prescription not found."}</Text>
        <TouchableOpacity style={styles.backAction} onPress={() => router.back()}>
          <Text style={styles.backActionText}>Go Back</Text>
        </TouchableOpacity>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={20} color="#1e3a8a" />
        </TouchableOpacity>
        <View>
          <Text style={styles.headerLabel}>PRESCRIPTION</Text>
          <Text style={styles.headerTitle}>Doctor&apos;s Prescription</Text>
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.heroCard}>
          <Ionicons name="document-text-outline" size={34} color="#bfdbfe" />
          <Text style={styles.heroTitle}>Your treatment plan</Text>
          <Text style={styles.heroSubtitle}>Review the medicines and follow the instructions below.</Text>
          {prescription.issuedAt ? (
            <Text style={styles.issuedAt}>
              Issued: {new Date(prescription.issuedAt).toLocaleString()}
            </Text>
          ) : null}
        </View>

        <View style={styles.appointmentCard}>
          <View style={styles.appointmentIcon}>
            <Ionicons name="calendar-outline" size={20} color="#2563eb" />
          </View>
          <View>
            <Text style={styles.appointmentLabel}>APPOINTMENT</Text>
            <Text style={styles.appointmentValue}>
              {[prescription.appointmentDate, prescription.appointmentTime]
                .filter(Boolean)
                .join(" • ") || "Appointment details unavailable"}
            </Text>
          </View>
        </View>

        <View style={styles.card}>
          <Text style={styles.label}>DIAGNOSIS</Text>
          <Text style={styles.diagnosis}>{prescription.diagnosis}</Text>
        </View>

        <View style={styles.card}>
          <Text style={styles.label}>MEDICINES</Text>
          {prescription.medicines.length ? (
            prescription.medicines.map((medicine, index) => (
              <View key={`${medicine.name}-${index}`} style={styles.medicineRow}>
                <View style={styles.medicineNumber}>
                  <Text style={styles.medicineNumberText}>{index + 1}</Text>
                </View>
                <View style={styles.medicineInfo}>
                  <Text style={styles.medicineName}>{medicine.name || "Medicine"}</Text>
                  <Text style={styles.medicineDetail}>
                    {[medicine.dosage, medicine.frequency, medicine.duration]
                      .filter(Boolean)
                      .join(" • ") || "Follow doctor's directions"}
                  </Text>
                </View>
              </View>
            ))
          ) : (
            <Text style={styles.emptyText}>No medicines added.</Text>
          )}
        </View>

        <View style={styles.card}>
          <Text style={styles.label}>ADDITIONAL INSTRUCTIONS</Text>
          <Text style={styles.instructions}>{prescription.instructions}</Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#f8fbff" },
  centered: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
    backgroundColor: "#f8fbff",
  },
  header: { flexDirection: "row", alignItems: "center", padding: 20, gap: 12 },
  backButton: { padding: 10, borderRadius: 12, backgroundColor: "#eef6ff" },
  headerLabel: { fontSize: 10, fontWeight: "800", color: "#2563eb", letterSpacing: 1.2 },
  headerTitle: { fontSize: 20, fontWeight: "800", color: "#0f172a" },
  content: { padding: 20, paddingTop: 4, paddingBottom: 40 },
  heroCard: {
    alignItems: "center",
    backgroundColor: "#1e3a8a",
    borderRadius: 22,
    padding: 24,
    marginBottom: 16,
  },
  heroTitle: { color: "#fff", fontSize: 20, fontWeight: "800", marginTop: 8 },
  heroSubtitle: { color: "#dbeafe", fontSize: 13, textAlign: "center", lineHeight: 19, marginTop: 4 },
  issuedAt: { color: "#bfdbfe", fontSize: 12, marginTop: 10, fontWeight: "600" },
  appointmentCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#fff",
    borderRadius: 18,
    padding: 16,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: "#dbeafe",
  },
  appointmentIcon: {
    width: 42,
    height: 42,
    borderRadius: 14,
    backgroundColor: "#eff6ff",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 12,
  },
  appointmentLabel: { color: "#64748b", fontSize: 10, fontWeight: "800", letterSpacing: 1 },
  appointmentValue: { color: "#1e3a8a", fontSize: 14, fontWeight: "800", marginTop: 3 },
  card: { backgroundColor: "#fff", borderRadius: 18, padding: 18, marginBottom: 14 },
  label: { fontSize: 11, fontWeight: "800", letterSpacing: 1, color: "#64748b", marginBottom: 10 },
  diagnosis: { fontSize: 16, fontWeight: "700", color: "#1e293b", lineHeight: 24 },
  medicineRow: { flexDirection: "row", paddingVertical: 12, borderBottomWidth: 1, borderColor: "#eef2f6" },
  medicineNumber: { width: 30, height: 30, borderRadius: 10, backgroundColor: "#eff6ff", alignItems: "center", justifyContent: "center", marginRight: 12 },
  medicineNumberText: { color: "#2563eb", fontWeight: "800" },
  medicineInfo: { flex: 1 },
  medicineName: { color: "#1e293b", fontWeight: "800", fontSize: 15 },
  medicineDetail: { color: "#64748b", fontSize: 13, marginTop: 3 },
  instructions: { color: "#334155", fontSize: 14, lineHeight: 22 },
  emptyText: { color: "#64748b" },
  errorText: { color: "#475467", fontSize: 15, marginTop: 14, textAlign: "center" },
  backAction: { marginTop: 18, backgroundColor: "#2563eb", borderRadius: 12, paddingHorizontal: 18, paddingVertical: 12 },
  backActionText: { color: "#fff", fontWeight: "700" },
});

export default PrescriptionDetails;
