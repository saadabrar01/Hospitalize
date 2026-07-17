import { Ionicons } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";
import React, { useState } from "react";
import {
  Alert,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import {
  addDoc,
  collection,
} from "firebase/firestore";
import { db } from "../../../firebaseConfig";

interface Medicine {
  name: string;
  dosage: string;
  duration: string;
  frequency: string;
}

const FREQUENCIES = ["Once daily", "Twice daily", "Three times", "As needed"];

const PrescriptionForm = () => {
  const router = useRouter();
  const params = useLocalSearchParams<{
    patientName?: string;
    appointmentId?: string;
    reason?: string;
    patientId?: string;
    date?: string;
    time?: string;
  }>();
  const patientName = params.patientName || "Patient";
  const reason = params.reason || "";
  const patientId = params.patientId || "";
  const appointmentDate = params.date || "";
  const appointmentTime = params.time || "";

  const [diagnosis, setDiagnosis] = useState(reason);
  const [instructions, setInstructions] = useState("");
  const [medicines, setMedicines] = useState<Medicine[]>([
    { name: "", dosage: "", duration: "", frequency: "Once daily" },
  ]);

  const addMedicine = () => {
    setMedicines([...medicines, { name: "", dosage: "", duration: "", frequency: "Once daily" }]);
  };

  const removeMedicine = (index: number) => {
    if (medicines.length === 1) return;
    setMedicines(medicines.filter((_, i) => i !== index));
  };

  const updateMedicine = (index: number, field: keyof Medicine, value: string) => {
    const updated = [...medicines];
    updated[index] = { ...updated[index], [field]: value };
    setMedicines(updated);
  };

  const handleIssue = () => {
    Alert.alert(
      "Issue Prescription",
      `Confirm prescription for ${patientName}?`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Issue",
          style: "default",
          onPress: async () => {
            try {
              const issuedAt = new Date().toISOString();
              // 1. Save prescription to Firestore
              const prescriptionRef = await addDoc(collection(db, "prescriptions"), {
                patientId,
                patientName,
                appointmentId: params.appointmentId || "",
                diagnosis,
                instructions,
                medicines,
                issuedAt,
                appointmentDate,
                appointmentTime,
              });

              // 2. Create notification for patient
              await addDoc(collection(db, "notifications"), {
                patientId,
                type: "prescription",
                title: "New Prescription",
                message: `Your doctor has issued a new prescription. Diagnosis: ${diagnosis || "See details"}`,
                status: "unread",
                prescriptionId: prescriptionRef.id,
                appointmentId: params.appointmentId || "",
                appointmentDate,
                appointmentTime,
                createdAt: issuedAt,
              });

              // 3. Navigate to ScheduleManager
              router.push("/screens/doctor/ScheduleManager");
            } catch (e) {
              console.log("Failed to save prescription", e);
              Alert.alert("Error", "Could not issue prescription. Try again.");
            }
          },
        },
      ]
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      {/* Top Header Bar */}
      <View style={styles.topBar}>
        <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={20} color="#1e3a8a" />
        </TouchableOpacity>
        <View style={{ flex: 1, marginLeft: 12 }}>
          <Text style={styles.topBarLabel}>PRESCRIPTION</Text>
          <Text style={styles.topBarTitle}>Write Prescription</Text>
        </View>
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Patient Banner */}
        <View style={styles.patientBanner}>
          <View style={styles.patientAvatar}>
            <Text style={styles.patientAvatarText}>
              {patientName.charAt(0).toUpperCase()}
            </Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.patientLabel}>Prescribing for</Text>
            <Text style={styles.patientName}>{patientName}</Text>
          </View>
          <View style={styles.dateBadge}>
            <Ionicons name="calendar-outline" size={12} color="#2563eb" />
            <Text style={styles.dateText}>
              {" "}{new Date().toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}
            </Text>
          </View>
        </View>
        {appointmentDate || appointmentTime ? (
          <View style={styles.appointmentInfo}>
            <Ionicons name="time-outline" size={15} color="#2563eb" />
            <Text style={styles.appointmentInfoText}>
              Appointment: {[appointmentDate, appointmentTime].filter(Boolean).join(" • ")}
            </Text>
          </View>
        ) : null}

        {/* Diagnosis Section */}
        <View style={styles.sectionCard}>
          <View style={styles.sectionHeader}>
            <View style={[styles.sectionIcon, { backgroundColor: "#fff7ed" }]}>
              <Ionicons name="medical-outline" size={18} color="#ea580c" />
            </View>
            <Text style={styles.sectionTitle}>Diagnosis & Clinical Notes</Text>
          </View>
          <TextInput
            style={styles.textArea}
            placeholder="Enter primary diagnosis and relevant symptoms..."
            placeholderTextColor="#94a3b8"
            multiline
            textAlignVertical="top"
            value={diagnosis}
            onChangeText={setDiagnosis}
          />
        </View>

        {/* Medication List */}
        <View style={styles.sectionCard}>
          <View style={styles.sectionHeader}>
            <View style={[styles.sectionIcon, { backgroundColor: "#eff6ff" }]}>
              <Ionicons name="flask-outline" size={18} color="#2563eb" />
            </View>
            <Text style={styles.sectionTitle}>Medication List</Text>
            <View style={styles.medCountBadge}>
              <Text style={styles.medCountText}>{medicines.length} item{medicines.length > 1 ? "s" : ""}</Text>
            </View>
          </View>

          {medicines.map((med, index) => (
            <View key={index} style={styles.medCard}>
              {/* Med Header */}
              <View style={styles.medCardHeader}>
                <View style={styles.medNumber}>
                  <Text style={styles.medNumberText}>{index + 1}</Text>
                </View>
                <Text style={styles.medCardTitle}>Medicine #{index + 1}</Text>
                {medicines.length > 1 && (
                  <TouchableOpacity onPress={() => removeMedicine(index)} style={styles.removeBtn}>
                    <Ionicons name="trash-outline" size={16} color="#ef4444" />
                  </TouchableOpacity>
                )}
              </View>

              {/* Medicine Name */}
              <Text style={styles.fieldLabel}>Medicine Name</Text>
              <TextInput
                style={styles.fieldInput}
                placeholder="e.g. Amoxicillin 500mg"
                placeholderTextColor="#94a3b8"
                value={med.name}
                onChangeText={(v) => updateMedicine(index, "name", v)}
              />

              {/* Dosage & Duration */}
              <View style={styles.rowGap}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.fieldLabel}>Dosage</Text>
                  <TextInput
                    style={styles.fieldInput}
                    placeholder="500mg"
                    placeholderTextColor="#94a3b8"
                    value={med.dosage}
                    onChangeText={(v) => updateMedicine(index, "dosage", v)}
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.fieldLabel}>Duration</Text>
                  <TextInput
                    style={styles.fieldInput}
                    placeholder="7 days"
                    placeholderTextColor="#94a3b8"
                    value={med.duration}
                    onChangeText={(v) => updateMedicine(index, "duration", v)}
                  />
                </View>
              </View>

              {/* Frequency Pills */}
              <Text style={styles.fieldLabel}>Frequency</Text>
              <View style={styles.freqRow}>
                {FREQUENCIES.map((freq) => (
                  <TouchableOpacity
                    key={freq}
                    onPress={() => updateMedicine(index, "frequency", freq)}
                    style={[
                      styles.freqPill,
                      med.frequency === freq && styles.freqPillActive,
                    ]}
                  >
                    <Text style={[
                      styles.freqPillText,
                      med.frequency === freq && styles.freqPillTextActive,
                    ]}>
                      {freq}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          ))}

          {/* Add Medicine Button */}
          <TouchableOpacity style={styles.addMedBtn} onPress={addMedicine}>
            <Ionicons name="add-circle-outline" size={20} color="#2563eb" />
            <Text style={styles.addMedText}>Add Another Medicine</Text>
          </TouchableOpacity>
        </View>

        {/* Additional Instructions */}
        <View style={styles.sectionCard}>
          <View style={styles.sectionHeader}>
            <View style={[styles.sectionIcon, { backgroundColor: "#f0fdf4" }]}>
              <Ionicons name="document-text-outline" size={18} color="#16a34a" />
            </View>
            <Text style={styles.sectionTitle}>Additional Instructions</Text>
          </View>
          <TextInput
            style={[styles.textArea, { height: 90 }]}
            placeholder="Special notes for pharmacist or patient (e.g. Take after meals, avoid alcohol)..."
            placeholderTextColor="#94a3b8"
            multiline
            textAlignVertical="top"
            value={instructions}
            onChangeText={setInstructions}
          />
        </View>

        {/* Disclaimer */}
        <View style={styles.disclaimerBox}>
          <Ionicons name="shield-checkmark-outline" size={18} color="#0891b2" style={{ marginRight: 10 }} />
          <Text style={styles.disclaimerText}>
            By issuing this prescription, you confirm that you have reviewed the patient&apos;s medical history for potential drug interactions.
          </Text>
        </View>

        {/* Issue Button */}
        <TouchableOpacity style={styles.issueBtn} onPress={handleIssue} activeOpacity={0.85}>
          <Ionicons name="checkmark-circle-outline" size={22} color="#fff" />
          <Text style={styles.issueBtnText}>Issue Prescription</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#f1f5f9" },

  // Top Bar
  topBar: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingTop: 45,
    paddingBottom: 16,
    backgroundColor: "#f1f5f9",
  },
  backBtn: {
    backgroundColor: "#e0e7ff",
    padding: 10,
    borderRadius: 14,
  },
  topBarLabel: { fontSize: 10, fontWeight: "800", color: "#2563eb", letterSpacing: 1.5 },
  topBarTitle: { fontSize: 20, fontWeight: "800", color: "#0f172a" },

  scrollContent: { paddingHorizontal: 20, paddingBottom: 50 },

  // Patient Banner
  patientBanner: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#1e3a8a",
    borderRadius: 20,
    padding: 16,
    marginBottom: 16,
    shadowColor: "#1e3a8a",
    shadowOpacity: 0.25,
    shadowRadius: 10,
    elevation: 5,
  },
  patientAvatar: {
    width: 46,
    height: 46,
    borderRadius: 14,
    backgroundColor: "rgba(255,255,255,0.2)",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 12,
    borderWidth: 2,
    borderColor: "rgba(255,255,255,0.3)",
  },
  patientAvatarText: { fontSize: 20, fontWeight: "900", color: "#fff" },
  patientLabel: { fontSize: 11, color: "#93c5fd", fontWeight: "600", marginBottom: 2 },
  patientName: { fontSize: 16, fontWeight: "800", color: "#fff" },
  dateBadge: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(255,255,255,0.15)",
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
  },
  dateText: { fontSize: 11, color: "#bfdbfe", fontWeight: "600" },
  appointmentInfo: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#eff6ff",
    borderRadius: 12,
    padding: 12,
    marginTop: -6,
    marginBottom: 16,
    gap: 8,
  },
  appointmentInfoText: { color: "#1e3a8a", fontSize: 12, fontWeight: "700", flex: 1 },

  // Section Cards
  sectionCard: {
    backgroundColor: "#fff",
    borderRadius: 20,
    padding: 18,
    marginBottom: 14,
    shadowColor: "#94a3b8",
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 2,
  },
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 14,
  },
  sectionIcon: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 10,
  },
  sectionTitle: { fontSize: 15, fontWeight: "800", color: "#1e293b", flex: 1 },
  medCountBadge: {
    backgroundColor: "#eff6ff",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 20,
  },
  medCountText: { fontSize: 11, color: "#2563eb", fontWeight: "700" },

  // Text Area
  textArea: {
    backgroundColor: "#f8fafc",
    borderWidth: 1.5,
    borderColor: "#e2e8f0",
    borderRadius: 14,
    padding: 14,
    fontSize: 14,
    color: "#1e293b",
    minHeight: 100,
  },

  // Med Card
  medCard: {
    backgroundColor: "#f8fafc",
    borderRadius: 16,
    padding: 14,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: "#e2e8f0",
  },
  medCardHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 12,
  },
  medNumber: {
    width: 26,
    height: 26,
    borderRadius: 8,
    backgroundColor: "#1e3a8a",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 10,
  },
  medNumberText: { color: "#fff", fontSize: 12, fontWeight: "800" },
  medCardTitle: { fontSize: 14, fontWeight: "700", color: "#334155", flex: 1 },
  removeBtn: {
    backgroundColor: "#fff5f5",
    padding: 7,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#fecaca",
  },

  // Field
  fieldLabel: { fontSize: 12, fontWeight: "700", color: "#64748b", marginBottom: 6 },
  fieldInput: {
    backgroundColor: "#fff",
    borderWidth: 1.5,
    borderColor: "#e2e8f0",
    borderRadius: 12,
    padding: 12,
    fontSize: 14,
    color: "#1e293b",
    marginBottom: 12,
  },
  rowGap: { flexDirection: "row", gap: 10 },

  // Frequency Pills
  freqRow: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginBottom: 4 },
  freqPill: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: "#e2e8f0",
    borderWidth: 1.5,
    borderColor: "#e2e8f0",
  },
  freqPillActive: {
    backgroundColor: "#eff6ff",
    borderColor: "#2563eb",
  },
  freqPillText: { fontSize: 12, fontWeight: "600", color: "#64748b" },
  freqPillTextActive: { color: "#2563eb" },

  // Add Medicine
  addMedBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1.5,
    borderColor: "#bfdbfe",
    borderStyle: "dashed",
    borderRadius: 14,
    paddingVertical: 14,
    gap: 8,
    marginTop: 4,
  },
  addMedText: { fontSize: 14, fontWeight: "700", color: "#2563eb" },

  // Disclaimer
  disclaimerBox: {
    flexDirection: "row",
    backgroundColor: "#ecfeff",
    borderRadius: 16,
    padding: 14,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: "#a5f3fc",
    alignItems: "flex-start",
  },
  disclaimerText: { fontSize: 12, color: "#0e7490", lineHeight: 18, flex: 1 },

  // Issue Button
  issueBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#1e3a8a",
    paddingVertical: 18,
    borderRadius: 18,
    gap: 10,
    shadowColor: "#1e3a8a",
    shadowOpacity: 0.3,
    shadowRadius: 10,
    elevation: 5,
    marginBottom: 10,
  },
  issueBtnText: { fontSize: 16, fontWeight: "800", color: "#fff" },
});

export default PrescriptionForm;
