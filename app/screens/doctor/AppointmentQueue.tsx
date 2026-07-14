import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React, { useState, useEffect } from "react";
import {
  Alert,
  Image,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { getAuth } from "firebase/auth";
import { doc, collection, query, where, onSnapshot, setDoc, addDoc } from "firebase/firestore";
import { db } from "../../../firebaseConfig";

const AppointmentQueue = () => {
  const router = useRouter();
  const auth = getAuth();
  const user = auth.currentUser;

  const [appointments, setAppointments] = useState<any[]>([]);
  const [activeTab, setActiveTab] = useState<"All" | "Waiting" | "Remote">("All");
  const [stats, setStats] = useState({ total: 0, waiting: 0, remote: 0 });

  useEffect(() => {
    if (!user?.uid) return;

    const q = query(
      collection(db, "AppointmentfromDoctor"),
      where("doctorId", "==", user.uid)
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const list: any[] = [];
      let waitingCount = 0;
      let remoteCount = 0;

      snapshot.forEach((docSnap) => {
        const data = docSnap.data();
        list.push({ id: docSnap.id, ...data });
        if (data.status === "Pending") waitingCount++;
        if (data.type === "Remote") remoteCount++;
      });

      list.sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
      setAppointments(list);
      setStats({ total: list.length, waiting: waitingCount, remote: remoteCount });
    }, (error) => {
      console.log("Failed to load appointments for queue", error);
    });

    return () => unsubscribe();
  }, [user?.uid]);

  const handleStartCall = async (item: any) => {
    try {
      await setDoc(doc(db, "AppointmentfromDoctor", item.id), {
        status: "Completed"
      }, { merge: true });

      // Save notification to Firestore
      await addDoc(collection(db, "notifications"), {
        patientId: item.patientId || "",
        title: "Appointment Completed",
        message: `Your appointment with Dr. ${item.doctorName || "Doctor"} has been marked as Completed.`,
        status: "unread",
        createdAt: new Date().toISOString(),
        type: "Completed"
      });

      alert("Appointment marked as Completed!");
    } catch (error) {
      console.log("Failed to update appointment status", error);
    }
  };

  const handleCancelAppointment = (item: any) => {
    Alert.alert(
      "Cancel Appointment",
      "Are you sure to cancel patient Appointment?",
      [
        { text: "No", style: "cancel" },
        {
          text: "Yes",
          style: "destructive",
          onPress: async () => {
            try {
              await setDoc(doc(db, "AppointmentfromDoctor", item.id), {
                status: "Cancelled"
              }, { merge: true });

              // Save notification to Firestore
              await addDoc(collection(db, "notifications"), {
                patientId: item.patientId || "",
                title: "Appointment Cancelled",
                message: `Your appointment with Dr. ${item.doctorName || "Doctor"} has been Cancelled.`,
                status: "unread",
                createdAt: new Date().toISOString(),
                type: "Cancelled"
              });

              alert("Appointment Cancelled successfully!");
            } catch (error) {
              console.log("Failed to cancel appointment", error);
            }
          }
        }
      ]
    );
  };

  const handleCardPress = (item: any) => {
    router.push({
      pathname: "/screens/doctor/PatientDetails",
      params: {
        appointmentId: item.id,
        patientName: item.patientName || "Patient",
        patientId: item.patientId || "",
        patientImage: item.patientImage || "",
        date: item.date || "",
        time: item.time || "",
        reason: item.reason || "General Consultation",
        type: item.type || "In-Clinic",
        status: item.status || "Pending",
        doctorName: item.doctorName || "",
        doctorSpecialty: item.doctorSpecialty || "",
      }
    });
  };

  const filteredAppointments = appointments.filter((app) => {
    if (activeTab === "All") return true;
    if (activeTab === "Waiting") return app.status === "Pending";
    if (activeTab === "Remote") return app.type === "Remote";
    return true;
  });

  const today = new Date();
  const dateStr = today.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" });

  const getStatusColor = (status: string) => {
    if (status === "Pending") return { bg: "#fff7ed", text: "#ea580c", label: "WAITING" };
    if (status === "Completed") return { bg: "#f0fdf4", text: "#16a34a", label: "DONE" };
    return { bg: "#eff6ff", text: "#2563eb", label: status?.toUpperCase() };
  };

  const getTypeIcon = (type: string) => {
    return type === "Remote" ? "videocam-outline" : "business-outline";
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        style={styles.scroll}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 100 }}
      >
        {/* Header */}
        <View style={styles.header}>
          <View>
            <Text style={styles.scheduleLabel}>APPOINTMENT QUEUE</Text>
            <Text style={styles.title}>Today's Schedule</Text>
            <Text style={styles.dateText}>{dateStr}</Text>
          </View>
          <TouchableOpacity
            style={styles.profileBtn}
            onPress={() => router.back()}
          >
            <Ionicons name="arrow-back" size={22} color="#1e3a8a" />
          </TouchableOpacity>
        </View>

        {/* Stats Cards */}
        <View style={styles.statsRow}>
          <TouchableOpacity
            onPress={() => setActiveTab("All")}
            style={[styles.statCard, styles.statCardBlue, activeTab === "All" && styles.statCardActive]}
          >
            <Text style={styles.statNumber}>{stats.total}</Text>
            <View style={styles.statLabelRow}>
              <Ionicons name="calendar" size={13} color={activeTab === "All" ? "#bfdbfe" : "#93c5fd"} />
              <Text style={styles.statLabel}> TOTAL</Text>
            </View>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => setActiveTab("Waiting")}
            style={[styles.statCard, styles.statCardOrange, activeTab === "Waiting" && styles.statCardOrangeActive]}
          >
            <Text style={[styles.statNumber, { color: activeTab === "Waiting" ? "#fff" : "#ea580c" }]}>{stats.waiting}</Text>
            <View style={styles.statLabelRow}>
              <Ionicons name="time-outline" size={13} color={activeTab === "Waiting" ? "#fed7aa" : "#fb923c"} />
              <Text style={[styles.statLabel, { color: activeTab === "Waiting" ? "#fed7aa" : "#ea580c" }]}> WAITING</Text>
            </View>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => setActiveTab("Remote")}
            style={[styles.statCard, styles.statCardGreen, activeTab === "Remote" && styles.statCardGreenActive]}
          >
            <Text style={[styles.statNumber, { color: activeTab === "Remote" ? "#fff" : "#16a34a" }]}>{stats.remote}</Text>
            <View style={styles.statLabelRow}>
              <Ionicons name="videocam-outline" size={13} color={activeTab === "Remote" ? "#bbf7d0" : "#4ade80"} />
              <Text style={[styles.statLabel, { color: activeTab === "Remote" ? "#bbf7d0" : "#16a34a" }]}> REMOTE</Text>
            </View>
          </TouchableOpacity>
        </View>

        {/* Tab Bar */}
        <View style={styles.tabBar}>
          {(["All", "Waiting", "Remote"] as const).map((tab) => (
            <TouchableOpacity
              key={tab}
              onPress={() => setActiveTab(tab)}
              style={[styles.tabBtn, activeTab === tab && styles.tabBtnActive]}
            >
              <Text style={[styles.tabText, activeTab === tab && styles.tabTextActive]}>
                {tab}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Section Title */}
        <View style={styles.sectionRow}>
          <Text style={styles.sectionTitle}>
            {activeTab === "All" ? "All Appointments" : activeTab === "Waiting" ? "Waiting Patients" : "Remote Sessions"}
          </Text>
          <View style={styles.countBadge}>
            <Text style={styles.countText}>{filteredAppointments.length}</Text>
          </View>
        </View>

        {/* Appointment Cards */}
        {filteredAppointments.length > 0 ? (
          filteredAppointments.map((item, index) => {
            const isPending = item.status === "Pending";
            const statusInfo = getStatusColor(item.status);

            return (
              <TouchableOpacity
                key={item.id || index}
                style={styles.card}
                onPress={() => handleCardPress(item)}
                activeOpacity={0.85}
              >
                {/* Card Top Row */}
                <View style={styles.cardTop}>
                  {/* Avatar */}
                  <View style={styles.avatarContainer}>
                    {item.patientImage ? (
                      <Image source={{ uri: item.patientImage }} style={styles.avatarImg} />
                    ) : (
                      <View style={styles.avatar}>
                        <Text style={styles.avatarText}>
                          {(item.patientName || "P").charAt(0).toUpperCase()}
                        </Text>
                      </View>
                    )}
                    {isPending && <View style={styles.avatarDot} />}
                  </View>

                  {/* Info */}
                  <View style={styles.cardInfo}>
                    <Text style={styles.patientName}>{item.patientName || "Patient"}</Text>
                    <Text style={styles.reasonText} numberOfLines={1}>
                      {item.reason || "General Consultation"}
                    </Text>
                    <View style={styles.metaRow}>
                      <View style={styles.typeBadge}>
                        <Ionicons name={getTypeIcon(item.type) as any} size={11} color="#6366f1" />
                        <Text style={styles.typeText}> {item.type || "In-Clinic"}</Text>
                      </View>
                      <Text style={styles.dotSep}>•</Text>
                      <Text style={styles.timeText}>{item.time || "—"}</Text>
                    </View>
                  </View>

                  {/* Status Badge */}
                  <View style={[styles.statusBadge, { backgroundColor: statusInfo.bg }]}>
                    <Text style={[styles.statusText, { color: statusInfo.text }]}>
                      {statusInfo.label}
                    </Text>
                  </View>
                </View>

                {/* Date Row */}
                <View style={styles.cardMeta}>
                  <Ionicons name="calendar-outline" size={13} color="#94a3b8" />
                  <Text style={styles.cardMetaText}> {item.date || "—"}</Text>
                  <Text style={styles.dotSep}>  •  </Text>
                  <Ionicons name="location-outline" size={13} color="#94a3b8" />
                  <Text style={styles.cardMetaText}> {item.type === "Remote" ? "Telehealth" : "Clinic Visit"}</Text>
                </View>

                {/* Divider */}
                <View style={styles.divider} />

                {/* Action Buttons */}
                <View style={styles.cardActions}>
                  <TouchableOpacity
                    style={styles.detailBtn}
                    onPress={() => handleCardPress(item)}
                  >
                    <Ionicons name="person-outline" size={15} color="#2563eb" />
                    <Text style={styles.detailBtnText}> Details</Text>
                  </TouchableOpacity>

                  {isPending && (
                    <TouchableOpacity
                      style={styles.cancelBtn}
                      onPress={() => handleCancelAppointment(item)}
                    >
                      <Ionicons name="close-circle-outline" size={15} color="#ef4444" />
                      <Text style={styles.cancelBtnText}> Cancel</Text>
                    </TouchableOpacity>
                  )}

                  {isPending && (
                    <TouchableOpacity
                      style={styles.startBtn}
                      onPress={() => handleStartCall(item)}
                    >
                      <Ionicons
                        name={item.type === "Remote" ? "videocam" : "play-circle"}
                        size={15}
                        color="#fff"
                      />
                      <Text style={styles.startBtnText}>
                        {" "}{item.type === "Remote" ? "Call" : "Start"}
                      </Text>
                    </TouchableOpacity>
                  )}
                </View>
              </TouchableOpacity>
            );
          })
        ) : (
          <View style={styles.emptyState}>
            <MaterialCommunityIcons name="calendar-check-outline" size={60} color="#cbd5e1" />
            <Text style={styles.emptyTitle}>No Appointments</Text>
            <Text style={styles.emptyText}>
              {activeTab === "All"
                ? "No appointments booked yet."
                : `No ${activeTab.toLowerCase()} appointments found.`}
            </Text>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#f1f5f9" },
  scroll: { paddingHorizontal: 16, paddingTop: 20 },

  // Header
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: 24,
  },
  scheduleLabel: {
    fontSize: 11,
    fontWeight: "800",
    color: "#2563eb",
    letterSpacing: 1.5,
    marginBottom: 4,
  },
  title: { fontSize: 26, fontWeight: "800", color: "#0f172a" },
  dateText: { fontSize: 13, color: "#64748b", marginTop: 2 },
  profileBtn: {
    backgroundColor: "#e0e7ff",
    padding: 10,
    borderRadius: 14,
  },

  // Stats
  statsRow: { flexDirection: "row", gap: 10, marginBottom: 20 },
  statCard: {
    flex: 1,
    padding: 14,
    borderRadius: 18,
  },
  statCardBlue: { backgroundColor: "#1e3a8a" },
  statCardActive: { backgroundColor: "#1d4ed8" },
  statCardOrange: { backgroundColor: "#fff7ed", borderWidth: 1, borderColor: "#fed7aa" },
  statCardOrangeActive: { backgroundColor: "#ea580c" },
  statCardGreen: { backgroundColor: "#f0fdf4", borderWidth: 1, borderColor: "#bbf7d0" },
  statCardGreenActive: { backgroundColor: "#16a34a" },
  statNumber: { fontSize: 28, fontWeight: "800", color: "#fff", marginBottom: 4 },
  statLabelRow: { flexDirection: "row", alignItems: "center" },
  statLabel: { fontSize: 10, fontWeight: "700", color: "#bfdbfe" },

  // Tabs
  tabBar: {
    flexDirection: "row",
    backgroundColor: "#e2e8f0",
    borderRadius: 14,
    padding: 4,
    marginBottom: 20,
  },
  tabBtn: { flex: 1, paddingVertical: 10, borderRadius: 10, alignItems: "center" },
  tabBtnActive: { backgroundColor: "#fff", shadowColor: "#000", shadowOpacity: 0.06, shadowRadius: 4, elevation: 2 },
  tabText: { fontSize: 13, fontWeight: "600", color: "#64748b" },
  tabTextActive: { color: "#0f172a", fontWeight: "700" },

  // Section
  sectionRow: { flexDirection: "row", alignItems: "center", marginBottom: 14 },
  sectionTitle: { fontSize: 16, fontWeight: "700", color: "#1e293b", flex: 1 },
  countBadge: { backgroundColor: "#1e3a8a", paddingHorizontal: 10, paddingVertical: 3, borderRadius: 20 },
  countText: { color: "#fff", fontSize: 12, fontWeight: "700" },

  // Cards
  card: {
    backgroundColor: "#fff",
    borderRadius: 20,
    padding: 16,
    marginBottom: 14,
    shadowColor: "#94a3b8",
    shadowOpacity: 0.12,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 3,
  },
  cardTop: { flexDirection: "row", alignItems: "center", marginBottom: 10 },
  avatarContainer: { position: "relative", marginRight: 12 },
  avatar: {
    width: 52,
    height: 52,
    borderRadius: 16,
    backgroundColor: "#eff6ff",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
    borderColor: "#bfdbfe",
  },
  avatarText: { fontSize: 22, fontWeight: "800", color: "#2563eb" },
  avatarImg: {
    width: 52,
    height: 52,
    borderRadius: 16,
    borderWidth: 2,
    borderColor: "#bfdbfe",
  },
  avatarDot: {
    position: "absolute",
    top: -2,
    right: -2,
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: "#f97316",
    borderWidth: 2,
    borderColor: "#fff",
  },
  cardInfo: { flex: 1 },
  patientName: { fontSize: 16, fontWeight: "700", color: "#0f172a", marginBottom: 3 },
  reasonText: { fontSize: 13, color: "#64748b", marginBottom: 5 },
  metaRow: { flexDirection: "row", alignItems: "center" },
  typeBadge: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#eef2ff",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  typeText: { fontSize: 11, color: "#6366f1", fontWeight: "600" },
  dotSep: { color: "#cbd5e1", marginHorizontal: 5, fontSize: 12 },
  timeText: { fontSize: 12, color: "#64748b", fontWeight: "500" },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 10,
    alignSelf: "flex-start",
  },
  statusText: { fontSize: 11, fontWeight: "800" },

  // Card Meta
  cardMeta: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#f8fafc",
    padding: 10,
    borderRadius: 10,
    marginBottom: 10,
  },
  cardMetaText: { fontSize: 12, color: "#64748b" },

  // Divider
  divider: { height: 1, backgroundColor: "#f1f5f9", marginBottom: 10 },

  // Card Actions
  cardActions: { flexDirection: "row", gap: 10 },
  detailBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 11,
    borderRadius: 12,
    backgroundColor: "#eff6ff",
    borderWidth: 1,
    borderColor: "#bfdbfe",
  },
  detailBtnText: { fontSize: 13, fontWeight: "700", color: "#2563eb" },
  cancelBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 11,
    borderRadius: 12,
    backgroundColor: "#fff5f5",
    borderWidth: 1,
    borderColor: "#fecaca",
  },
  cancelBtnText: { fontSize: 13, fontWeight: "700", color: "#ef4444" },
  startBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 11,
    borderRadius: 12,
    backgroundColor: "#1e3a8a",
  },
  startBtnText: { fontSize: 13, fontWeight: "700", color: "#fff" },

  // Empty State
  emptyState: {
    alignItems: "center",
    padding: 40,
    backgroundColor: "#fff",
    borderRadius: 20,
    marginTop: 10,
  },
  emptyTitle: { fontSize: 18, fontWeight: "700", color: "#1e293b", marginTop: 16 },
  emptyText: { fontSize: 13, color: "#94a3b8", marginTop: 6, textAlign: "center" },
});

export default AppointmentQueue;
