import { Ionicons } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";
import React, { useEffect, useState } from "react";
import {
  Image,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { doc, getDoc, updateDoc, collection, addDoc } from "firebase/firestore";
import { db } from "../../../firebaseConfig";

const PatientDetails = () => {
  const router = useRouter();
  const params = useLocalSearchParams<{
    appointmentId?: string;
    patientName?: string;
    patientId?: string;
    patientImage?: string;
    date?: string;
    time?: string;
    reason?: string;
    type?: string;
    status?: string;
    doctorName?: string;
    doctorSpecialty?: string;
  }>();

  const patientName = params.patientName || "Patient";
  const date = params.date || "—";
  const time = params.time || "—";
  const reason = params.reason || "General Consultation";
  const type = params.type || "In-Clinic";
  const status = params.status || "Pending";
  const isPending = status === "Pending";

  const initials = patientName
    .split(" ")
    .map((n) => n.charAt(0))
    .join("")
    .toUpperCase()
    .slice(0, 2);

  const [patientAvatar, setPatientAvatar] = useState<string | null>(params.patientImage || null);

  useEffect(() => {
    const fetchPatientImage = async () => {
      if (!params.patientId) return;
      try {
        const pDoc = await getDoc(doc(db, "PatientProfile", params.patientId));
        if (pDoc.exists() && pDoc.data().avatar) {
          setPatientAvatar(pDoc.data().avatar);
        }
      } catch (error) {
        console.log("Failed to fetch patient image dynamically", error);
      }
    };
    fetchPatientImage();
  }, [params.patientId, params.patientImage]);

  // Cancel appointment handler
  const handleCancelAppointment = async () => {
    if (!params.appointmentId) return;
    try {
      // Update appointment status to Cancelled
      await updateDoc(doc(db, "AppointmentfromDoctor", params.appointmentId), { status: "Cancelled" });
      // Create notification for patient
      await addDoc(collection(db, "notifications"), {
        patientId: params.patientId,
        type: "appointment",
        title: "Appointment Cancelled",
        message: `${params.doctorName || "Doctor"} cancelled the appointment`,
        status: "unread",
        createdAt: new Date().toISOString(),
      });
      // Go back to previous screen
      router.back();
    } catch (e) {
      console.log("Failed to cancel appointment", e);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 40 }}>

        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
            <Ionicons name="arrow-back" size={20} color="#1e3a8a" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Patient Details</Text>
          <View style={styles.placeholder} />
        </View>

        {/* Patient Info Card */}
        <View style={styles.profileCard}>
          {patientAvatar ? (
            <Image source={{ uri: patientAvatar }} style={styles.avatarImgBig} />
          ) : (
            <View style={styles.avatarBig}>
              <Text style={styles.avatarText}>{initials}</Text>
            </View>
          )}
          <Text style={styles.patientName}>{patientName}</Text>


          {/* Status Chip */}
          <View style={[styles.statusChip, { backgroundColor: isPending ? "#fff7ed" : "#f0fdf4" }]}>
            <View style={[styles.statusDot, { backgroundColor: isPending ? "#f97316" : "#16a34a" }]} />
            <Text style={[styles.statusChipText, { color: isPending ? "#ea580c" : "#15803d" }]}>
              {isPending ? "Waiting for Doctor" : "Appointment Completed"}
            </Text>
          </View>
        </View>

        {/* Appointment Info */}
        <View style={styles.sectionCard}>
          <Text style={styles.sectionLabel}>APPOINTMENT DETAILS</Text>

          <View style={styles.infoRow}>
            <View style={styles.infoIcon}>
              <Ionicons name="calendar-outline" size={18} color="#2563eb" />
            </View>
            <View>
              <Text style={styles.infoTitle}>Date</Text>
              <Text style={styles.infoValue}>{date}</Text>
            </View>
          </View>

          <View style={styles.divider} />

          <View style={styles.infoRow}>
            <View style={styles.infoIcon}>
              <Ionicons name="time-outline" size={18} color="#7c3aed" />
            </View>
            <View>
              <Text style={styles.infoTitle}>Time</Text>
              <Text style={styles.infoValue}>{time}</Text>
            </View>
          </View>

          <View style={styles.divider} />

          <View style={styles.infoRow}>
            <View style={styles.infoIcon}>
              <Ionicons name={type === "Remote" ? "videocam-outline" : "business-outline"} size={18} color="#0891b2" />
            </View>
            <View>
              <Text style={styles.infoTitle}>Appointment Type</Text>
              <Text style={styles.infoValue}>{type}</Text>
            </View>
          </View>
        </View>

        {/* Reason / Complaint */}
        <View style={styles.sectionCard}>
          <Text style={styles.sectionLabel}>CHIEF COMPLAINT</Text>
          <View style={styles.complaintBox}>
            <Ionicons name="medical-outline" size={18} color="#dc2626" style={{ marginRight: 8, marginTop: 2 }} />
            <Text style={styles.complaintText}>{reason}</Text>
          </View>

          {/* Tags */}
          <View style={styles.tagsRow}>
            {reason.split(" ").slice(0, 3).map((word, i) =>
              word.length > 3 ? (
                <View key={i} style={styles.tag}>
                  <Text style={styles.tagText}>{word}</Text>
                </View>
              ) : null
            )}
          </View>
        </View>

        {/* Action Buttons */}
        <View style={styles.actionsSection}>
          <TouchableOpacity
            style={styles.primaryBtn}
            onPress={() =>
              router.push({
                pathname: "/screens/doctor/PrescriptionForm",
                params: {
                  appointmentId: params.appointmentId,
                  patientName,
                  patientId: params.patientId,
                  reason,
                  date,
                  time,
                },
              })
            }
          >
            <Ionicons name="document-text-outline" size={20} color="#fff" />
            <Text style={styles.primaryBtnText}>Write Prescription</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.secondaryBtn}
            onPress={() => router.push("/screens/doctor/ScheduleManager")}
          >
            <Ionicons name="calendar-outline" size={20} color="#1e3a8a" />
            <Text style={styles.secondaryBtnText}>Manage Schedule</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.cancelBtn}
            onPress={handleCancelAppointment}
          >
            <Ionicons name="close-circle-outline" size={20} color="#fff" />
            <Text style={styles.cancelBtnText}>Cancel Appointment</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#f1f5f9" },

  // Header
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingTop: 45,
    paddingBottom: 16,
  },
  backBtn: {
    backgroundColor: "#e0e7ff",
    padding: 10,
    borderRadius: 14,
  },
  headerTitle: { fontSize: 18, fontWeight: "800", color: "#0f172a" },
  placeholder: { width: 40 },

  // Profile Card
  profileCard: {
    backgroundColor: "#1e3a8a",
    marginHorizontal: 20,
    borderRadius: 24,
    padding: 24,
    alignItems: "center",
    marginBottom: 16,
    shadowColor: "#1e3a8a",
    shadowOpacity: 0.3,
    shadowRadius: 15,
    shadowOffset: { width: 0, height: 6 },
    elevation: 8,
  },
  avatarBig: {
    width: 80,
    height: 80,
    borderRadius: 24,
    backgroundColor: "rgba(255,255,255,0.2)",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 14,
    borderWidth: 2,
    borderColor: "rgba(255,255,255,0.3)",
  },
  avatarImgBig: {
    width: 80,
    height: 80,
    borderRadius: 24,
    marginBottom: 14,
    borderWidth: 2,
    borderColor: "rgba(255,255,255,0.3)",
  },
  avatarText: { fontSize: 30, fontWeight: "900", color: "#fff" },
  patientName: { fontSize: 22, fontWeight: "800", color: "#fff", marginBottom: 8 },
  idBadge: {
    backgroundColor: "rgba(255,255,255,0.15)",
    paddingHorizontal: 14,
    paddingVertical: 5,
    borderRadius: 20,
    marginBottom: 14,
  },
  idText: { fontSize: 12, color: "#bfdbfe", fontWeight: "700" },
  statusChip: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 20,
  },
  statusDot: { width: 8, height: 8, borderRadius: 4, marginRight: 7 },
  statusChipText: { fontSize: 13, fontWeight: "700" },

  // Section Cards
  sectionCard: {
    backgroundColor: "#fff",
    marginHorizontal: 20,
    borderRadius: 20,
    padding: 18,
    marginBottom: 14,
    shadowColor: "#94a3b8",
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 2,
  },
  sectionLabel: {
    fontSize: 10,
    fontWeight: "900",
    color: "#94a3b8",
    letterSpacing: 1.5,
    marginBottom: 16,
  },
  infoRow: { flexDirection: "row", alignItems: "center", paddingVertical: 6 },
  infoIcon: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: "#f8fafc",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 14,
  },
  infoTitle: { fontSize: 11, color: "#94a3b8", fontWeight: "600", marginBottom: 2 },
  infoValue: { fontSize: 15, fontWeight: "700", color: "#1e293b" },
  divider: { height: 1, backgroundColor: "#f1f5f9", marginVertical: 6 },

  // Complaint
  complaintBox: {
    flexDirection: "row",
    backgroundColor: "#fff5f5",
    borderRadius: 12,
    padding: 14,
    marginBottom: 12,
    alignItems: "flex-start",
  },
  complaintText: { fontSize: 14, color: "#334155", lineHeight: 22, flex: 1 },
  tagsRow: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  tag: {
    backgroundColor: "#eff6ff",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
  },
  tagText: { fontSize: 12, color: "#2563eb", fontWeight: "600" },

  // Actions
  actionsSection: { paddingHorizontal: 20, gap: 12 },
  primaryBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#1e3a8a",
    paddingVertical: 16,
    borderRadius: 16,
    gap: 10,
    shadowColor: "#1e3a8a",
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 4,
  },
  primaryBtnText: { fontSize: 15, fontWeight: "800", color: "#fff" },
  secondaryBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#fff",
    paddingVertical: 16,
    borderRadius: 16,
    gap: 10,
    borderWidth: 1.5,
    borderColor: "#bfdbfe",
  },
  secondaryBtnText: { fontSize: 15, fontWeight: "800", color: "#1e3a8a" },
  cancelBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#dc2626",
    paddingVertical: 16,
    borderRadius: 16,
    gap: 10,
    shadowColor: "#dc2626",
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 4,
  },
  cancelBtnText: { fontSize: 15, fontWeight: "800", color: "#fff" },
});

export default PatientDetails;
