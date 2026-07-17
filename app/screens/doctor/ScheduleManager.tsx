import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React, { useEffect, useMemo, useState } from "react";
import {
  Image,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { Calendar } from "react-native-calendars";
import { getAuth } from "firebase/auth";
import { collection, onSnapshot, query, where } from "firebase/firestore";
import { db } from "../../../firebaseConfig";

const toDateString = (date: Date) => {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
};

const normalizeDate = (dateStr: string) => {
  if (!dateStr) return "";
  if (/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return dateStr;
  const parsed = new Date(dateStr);
  if (!Number.isNaN(parsed.getTime())) return toDateString(parsed);
  return dateStr.trim();
};

const parseTimeToMinutes = (timeStr: string) => {
  const match = timeStr.match(/(\d+):(\d+)\s*(AM|PM)/i);
  if (!match) return 0;
  let hours = parseInt(match[1], 10);
  const minutes = parseInt(match[2], 10);
  const period = match[3].toUpperCase();
  if (period === "PM" && hours !== 12) hours += 12;
  if (period === "AM" && hours === 12) hours = 0;
  return hours * 60 + minutes;
};

const getStatusStyle = (status: string) => {
  if (status === "Pending") return { bg: "#fff7ed", text: "#ea580c", label: "WAITING" };
  if (status === "Completed") return { bg: "#f0fdf4", text: "#16a34a", label: "DONE" };
  if (status === "Cancelled") return { bg: "#fef2f2", text: "#ef4444", label: "CANCELLED" };
  return { bg: "#eff6ff", text: "#2563eb", label: (status || "BOOKED").toUpperCase() };
};

const ScheduleManager = () => {
  const router = useRouter();
  const auth = getAuth();
  const user = auth.currentUser;

  const [selectedDate, setSelectedDate] = useState(toDateString(new Date()));
  const [appointments, setAppointments] = useState<any[]>([]);

  const isSelectedToday = selectedDate === toDateString(new Date());

  useEffect(() => {
    if (!user?.uid) return;

    const q = query(
      collection(db, "AppointmentfromDoctor"),
      where("doctorId", "==", user.uid)
    );

    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const list: any[] = [];
        snapshot.forEach((docSnap) => {
          list.push({ id: docSnap.id, ...docSnap.data() });
        });
        setAppointments(list);
      },
      (error) => {
        console.log("Failed to load appointments for schedule", error);
      }
    );

    return () => unsubscribe();
  }, [user?.uid]);

  const dayAppointments = useMemo(
    () =>
      appointments
        .filter((app) => normalizeDate(app.date) === selectedDate)
        .sort(
          (a, b) =>
            parseTimeToMinutes(a.time || "") - parseTimeToMinutes(b.time || "")
        ),
    [appointments, selectedDate]
  );

  const calendarMarkedDates = useMemo(() => {
    const marks: Record<string, object> = {};

    appointments.forEach((app) => {
      const dateKey = normalizeDate(app.date);
      if (!dateKey) return;
      marks[dateKey] = { marked: true, dotColor: "#2563eb" };
    });

    marks[selectedDate] = {
      ...(marks[selectedDate] || {}),
      selected: true,
      selectedColor: "#1e3a8a",
    };

    return marks;
  }, [appointments, selectedDate]);

  const selectedDateLabel = useMemo(() => {
    const [y, m, d] = selectedDate.split("-").map(Number);
    const date = new Date(y, m - 1, d);
    return date.toLocaleDateString("en-US", {
      weekday: "long",
      month: "long",
      day: "numeric",
    });
  }, [selectedDate]);

  const pendingCount = dayAppointments.filter((app) => app.status === "Pending").length;
  const completedCount = dayAppointments.filter((app) => app.status === "Completed").length;

  const openPatientDetails = (item: any) => {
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
      },
    });
  };

  return (
    <SafeAreaView style={styles.container}>
      {/* Top Header */}
      <View style={styles.topBar}>
        <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={20} color="#1e3a8a" />
        </TouchableOpacity>
        <View style={{ flex: 1, marginLeft: 12 }}>
          <Text style={styles.topBarLabel}>SCHEDULE CONTROL</Text>
          <Text style={styles.topBarTitle}>Weekly Availability</Text>
        </View>
        <TouchableOpacity style={styles.leaveBtn}>
          <Ionicons name="calendar-outline" size={16} color="#1e3a8a" />
          <Text style={styles.leaveBtnText}> Add Leave</Text>
        </TouchableOpacity>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {/* Stats Banner */}
        <View style={styles.statsBanner}>
          <View style={styles.statsLeft}>
            <Text style={styles.statsTitle}>{dayAppointments.length}</Text>
            <Text style={styles.statsSubtitle}>
              {isSelectedToday ? "Appointments Today" : "Appointments"}
            </Text>
          </View>
          <View style={styles.statsDivider} />
          <View style={styles.statsRight}>
            <View style={styles.statsRow}>
              <View style={[styles.statsDot, { backgroundColor: "#fbbf24" }]} />
              <Text style={styles.statsRowText}>{pendingCount} Waiting</Text>
            </View>
            <View style={styles.statsRow}>
              <View style={[styles.statsDot, { backgroundColor: "#4ade80" }]} />
              <Text style={styles.statsRowText}>{completedCount} Done</Text>
            </View>
            <View style={styles.statsRow}>
              <View style={[styles.statsDot, { backgroundColor: "#93c5fd" }]} />
              <Text style={styles.statsRowText}>
                {dayAppointments.length - pendingCount - completedCount} Other
              </Text>
            </View>
          </View>
        </View>

        {/* Calendar — full month table like patient booking */}
        <Text style={styles.sectionLabel}>SELECT DATE</Text>
        <Calendar
          onDayPress={(day: { dateString: string }) => setSelectedDate(day.dateString)}
          markedDates={calendarMarkedDates}
          theme={{
            todayTextColor: "#1e3a8a",
            selectedDayBackgroundColor: "#1e3a8a",
            selectedDayTextColor: "#ffffff",
            arrowColor: "#1e3a8a",
            textMonthFontWeight: "bold",
            textDayFontWeight: "600",
          }}
          style={styles.calendar}
        />
        <Text style={styles.selectedDateText}>{selectedDateLabel}</Text>

        {/* Session Settings Cards — above time slots */}
        <View style={styles.infoCardsRow}>
          <View style={styles.infoCard}>
            <View style={[styles.infoIconBox, { backgroundColor: "#eff6ff" }]}>
              <Ionicons name="timer-outline" size={20} color="#2563eb" />
            </View>
            <Text style={styles.infoCardLabel}>Duration</Text>
            <Text style={styles.infoCardValue}>30 min</Text>
            <TouchableOpacity style={styles.infoCardEditBtn}>
              <Text style={styles.infoCardEditText}>Change ›</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.infoCard}>
            <View style={[styles.infoIconBox, { backgroundColor: "#f0fdf4" }]}>
              <MaterialCommunityIcons name="coffee-outline" size={20} color="#16a34a" />
            </View>
            <Text style={styles.infoCardLabel}>Daily Break</Text>
            <Text style={styles.infoCardValue}>12:30 PM</Text>
            <TouchableOpacity style={styles.infoCardEditBtn}>
              <Text style={styles.infoCardEditText}>Change ›</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.infoCard}>
            <View style={[styles.infoIconBox, { backgroundColor: "#fff7ed" }]}>
              <Ionicons name="people-outline" size={20} color="#ea580c" />
            </View>
            <Text style={styles.infoCardLabel}>Max Patients</Text>
            <Text style={styles.infoCardValue}>{dayAppointments.length} / day</Text>
            <TouchableOpacity style={styles.infoCardEditBtn}>
              <Text style={styles.infoCardEditText}>Change ›</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Time Slots — all patient appointments for selected date */}
        <View style={styles.slotsSectionHeader}>
          <Text style={styles.sectionLabel}>TIME SLOTS</Text>
          <View style={styles.availBadge}>
            <Text style={styles.availBadgeText}>{dayAppointments.length} booked</Text>
          </View>
        </View>

        {dayAppointments.length > 0 ? (
          dayAppointments.map((item) => {
            const statusInfo = getStatusStyle(item.status);

            return (
              <TouchableOpacity
                key={item.id}
                style={styles.slotCard}
                onPress={() => openPatientDetails(item)}
                activeOpacity={0.85}
              >
                <View style={styles.slotLeft}>
                  <View style={[styles.slotIconBox, { backgroundColor: "#eff6ff" }]}>
                    <Ionicons name="time" size={18} color="#2563eb" />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.slotTime}>{item.time || "—"}</Text>
                    <View style={styles.slotPatientRow}>
                      {item.patientImage ? (
                        <Image source={{ uri: item.patientImage }} style={styles.slotAvatar} />
                      ) : (
                        <View style={styles.slotAvatarPlaceholder}>
                          <Text style={styles.slotAvatarText}>
                            {(item.patientName || "P").charAt(0).toUpperCase()}
                          </Text>
                        </View>
                      )}
                      <View style={{ flex: 1 }}>
                        <Text style={styles.slotPatientName}>
                          {item.patientName || "Patient"}
                        </Text>
                        <Text style={styles.slotLabel} numberOfLines={1}>
                          {item.reason || "General Consultation"}
                        </Text>
                        <View style={styles.slotMetaRow}>
                          <Ionicons
                            name={item.type === "Remote" ? "videocam-outline" : "business-outline"}
                            size={11}
                            color="#64748b"
                          />
                          <Text style={styles.slotMetaText}> {item.type || "In-Clinic"}</Text>
                        </View>
                      </View>
                    </View>
                  </View>
                </View>

                <View style={[styles.appointmentStatusBadge, { backgroundColor: statusInfo.bg }]}>
                  <Text style={[styles.appointmentStatusText, { color: statusInfo.text }]}>
                    {statusInfo.label}
                  </Text>
                </View>
              </TouchableOpacity>
            );
          })
        ) : (
          <View style={styles.noAppointmentBox}>
            <MaterialCommunityIcons name="calendar-remove-outline" size={44} color="#cbd5e1" />
            <Text style={styles.noAppointmentTitle}>
              {isSelectedToday ? "No appointment today" : "No appointments on this day"}
            </Text>
            <Text style={styles.noAppointmentSubtitle}>
              Patient bookings will appear here as time slots.
            </Text>
          </View>
        )}

        {/* Bottom Banner */}
        <View style={styles.banner}>
          <View style={{ flex: 1 }}>
            <Text style={styles.bannerTitle}>Schedule synced with patient portal</Text>
            <Text style={styles.bannerSubtitle}>
              Patients can only book active time slots in real-time.
            </Text>
            <TouchableOpacity style={styles.bannerBtn}>
              <Text style={styles.bannerBtnText}>Save Schedule</Text>
              <Ionicons name="checkmark" size={14} color="#1e3a8a" />
            </TouchableOpacity>
          </View>
          <Ionicons name="calendar" size={70} color="rgba(255,255,255,0.15)" style={styles.bannerBgIcon} />
        </View>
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
  },
  backBtn: {
    backgroundColor: "#e0e7ff",
    padding: 10,
    borderRadius: 14,
  },
  topBarLabel: { fontSize: 10, fontWeight: "800", color: "#2563eb", letterSpacing: 1.5 },
  topBarTitle: { fontSize: 20, fontWeight: "800", color: "#0f172a" },
  leaveBtn: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#e0e7ff",
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 12,
  },
  leaveBtnText: { fontSize: 13, fontWeight: "700", color: "#1e3a8a" },

  scrollContent: { paddingHorizontal: 20, paddingBottom: 50 },

  // Stats Banner
  statsBanner: {
    flexDirection: "row",
    backgroundColor: "#1e3a8a",
    borderRadius: 22,
    padding: 20,
    marginBottom: 22,
    shadowColor: "#1e3a8a",
    shadowOpacity: 0.25,
    shadowRadius: 12,
    elevation: 6,
  },
  statsLeft: { flex: 1, justifyContent: "center" },
  statsTitle: { fontSize: 38, fontWeight: "900", color: "#fff" },
  statsSubtitle: { fontSize: 12, color: "#93c5fd", fontWeight: "600", marginTop: 2 },
  statsDivider: { width: 1, backgroundColor: "rgba(255,255,255,0.15)", marginHorizontal: 20 },
  statsRight: { justifyContent: "center", gap: 8 },
  statsRow: { flexDirection: "row", alignItems: "center" },
  statsDot: { width: 8, height: 8, borderRadius: 4, marginRight: 8 },
  statsRowText: { fontSize: 13, color: "#bfdbfe", fontWeight: "600" },

  // Calendar
  calendar: {
    borderRadius: 20,
    paddingBottom: 10,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: "#e2e8f0",
    backgroundColor: "#fff",
    overflow: "hidden",
  },
  selectedDateText: {
    fontSize: 14,
    fontWeight: "700",
    color: "#1e3a8a",
    marginBottom: 22,
    textAlign: "center",
  },

  // Section label
  sectionLabel: {
    fontSize: 10,
    fontWeight: "900",
    color: "#94a3b8",
    letterSpacing: 1.5,
    marginBottom: 12,
  },

  // Appointments empty state
  appointmentStatusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 10,
    marginLeft: 8,
    alignSelf: "flex-start",
  },
  appointmentStatusText: { fontSize: 10, fontWeight: "800" },
  noAppointmentBox: {
    alignItems: "center",
    backgroundColor: "#fff",
    borderRadius: 18,
    padding: 28,
    marginBottom: 22,
    borderWidth: 1,
    borderColor: "#e2e8f0",
  },
  noAppointmentTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: "#1e293b",
    marginTop: 12,
  },
  noAppointmentSubtitle: {
    fontSize: 12,
    color: "#94a3b8",
    marginTop: 6,
    textAlign: "center",
  },

  // Info Cards
  infoCardsRow: { flexDirection: "row", gap: 10, marginBottom: 22 },
  infoCard: {
    flex: 1,
    backgroundColor: "#fff",
    borderRadius: 18,
    padding: 14,
    shadowColor: "#94a3b8",
    shadowOpacity: 0.08,
    shadowRadius: 6,
    elevation: 2,
  },
  infoIconBox: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 10,
  },
  infoCardLabel: { fontSize: 11, color: "#64748b", fontWeight: "600", marginBottom: 3 },
  infoCardValue: { fontSize: 14, fontWeight: "800", color: "#1e293b", marginBottom: 8 },
  infoCardEditBtn: {},
  infoCardEditText: { fontSize: 11, color: "#2563eb", fontWeight: "700" },

  // Slots Section
  slotsSectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 12,
  },
  availBadge: {
    backgroundColor: "#1e3a8a",
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 20,
  },
  availBadgeText: { color: "#fff", fontSize: 11, fontWeight: "700" },

  // Slot Cards
  slotCard: {
    flexDirection: "row",
    alignItems: "flex-start",
    backgroundColor: "#fff",
    borderRadius: 16,
    padding: 14,
    marginBottom: 10,
    borderWidth: 1.5,
    borderColor: "#bfdbfe",
    shadowColor: "#94a3b8",
    shadowOpacity: 0.07,
    shadowRadius: 6,
    elevation: 2,
  },
  slotLeft: { flex: 1, flexDirection: "row", alignItems: "flex-start" },
  slotIconBox: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 12,
    marginTop: 2,
  },
  slotTime: { fontSize: 15, fontWeight: "800", color: "#1e3a8a", marginBottom: 10 },
  slotPatientRow: { flexDirection: "row", alignItems: "center" },
  slotAvatar: {
    width: 40,
    height: 40,
    borderRadius: 12,
    marginRight: 10,
    borderWidth: 2,
    borderColor: "#bfdbfe",
  },
  slotAvatarPlaceholder: {
    width: 40,
    height: 40,
    borderRadius: 12,
    marginRight: 10,
    backgroundColor: "#eff6ff",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
    borderColor: "#bfdbfe",
  },
  slotAvatarText: { fontSize: 16, fontWeight: "800", color: "#2563eb" },
  slotPatientName: { fontSize: 14, fontWeight: "700", color: "#0f172a", marginBottom: 2 },
  slotLabel: { fontSize: 12, color: "#64748b", fontWeight: "500", marginBottom: 4 },
  slotMetaRow: { flexDirection: "row", alignItems: "center" },
  slotMetaText: { fontSize: 11, color: "#64748b", fontWeight: "500" },

  // Banner
  banner: {
    flexDirection: "row",
    backgroundColor: "#1e3a8a",
    borderRadius: 22,
    padding: 22,
    marginTop: 10,
    overflow: "hidden",
    position: "relative",
  },
  bannerTitle: { fontSize: 15, fontWeight: "800", color: "#fff", marginBottom: 6, lineHeight: 22 },
  bannerSubtitle: { fontSize: 12, color: "#93c5fd", marginBottom: 14 },
  bannerBtn: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#fff",
    alignSelf: "flex-start",
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: 12,
    gap: 6,
  },
  bannerBtnText: { fontSize: 13, fontWeight: "700", color: "#1e3a8a" },
  bannerBgIcon: { position: "absolute", right: -10, bottom: -10 },
});

export default ScheduleManager;
