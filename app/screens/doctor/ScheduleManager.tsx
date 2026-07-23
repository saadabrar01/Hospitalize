import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React, { useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Image,
  Modal,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { Calendar } from "react-native-calendars";
import { getAuth } from "firebase/auth";
import {
  collection,
  doc,
  getDoc,
  onSnapshot,
  query,
  setDoc,
  where,
  writeBatch,
} from "firebase/firestore";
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
  const [doctorInfo, setDoctorInfo] = useState<any>(null);

  // ── Doctor Schedule Settings State ──
  const [slotDuration, setSlotDuration] = useState("30 min");
  const [dailyBreak, setDailyBreak] = useState("12:30 PM");
  const [maxPatients, setMaxPatients] = useState("20 / day");

  // ── Settings Change Modal State ──
  const [activeSettingsModal, setActiveSettingsModal] = useState<
    "duration" | "break" | "maxPatients" | null
  >(null);
  const [tempValue, setTempValue] = useState("");

  // ── Emergency Leave Modal State ──
  const [isLeaveModalOpen, setIsLeaveModalOpen] = useState(false);
  const [leaveDate, setLeaveDate] = useState(selectedDate);
  const [leaveTimeRange, setLeaveTimeRange] = useState("All Day");
  const [leaveReason, setLeaveReason] = useState("");
  const [isSubmittingLeave, setIsSubmittingLeave] = useState(false);

  const isSelectedToday = selectedDate === toDateString(new Date());

  // Load doctor profile & saved schedule preferences
  useEffect(() => {
    if (!user?.uid) return;

    const docRef = doc(db, "doctors", user.uid);
    getDoc(docRef)
      .then((snap) => {
        if (snap.exists()) {
          const d = snap.data();
          setDoctorInfo(d);
          if (d.slotDuration) setSlotDuration(d.slotDuration);
          if (d.dailyBreak) setDailyBreak(d.dailyBreak);
          if (d.maxPatients) setMaxPatients(d.maxPatients);
        }
      })
      .catch((err) => console.log("Failed to load doctor settings", err));
  }, [user?.uid]);

  // Update leave default date whenever selectedDate changes
  useEffect(() => {
    setLeaveDate(selectedDate);
  }, [selectedDate]);

  // Subscribe to doctor appointments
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

  // ── Open Settings Modal ──
  const openSettingsModal = (type: "duration" | "break" | "maxPatients") => {
    setActiveSettingsModal(type);
    if (type === "duration") setTempValue(slotDuration);
    else if (type === "break") setTempValue(dailyBreak);
    else if (type === "maxPatients") setTempValue(maxPatients.replace(" / day", ""));
  };

  // ── Save Setting to State & Firestore ──
  const handleSaveSetting = async () => {
    if (!tempValue.trim()) return;

    try {
      let updatePayload: any = {};

      if (activeSettingsModal === "duration") {
        const val = tempValue.toLowerCase().includes("min") ? tempValue : `${tempValue} min`;
        setSlotDuration(val);
        updatePayload = { slotDuration: val };
      } else if (activeSettingsModal === "break") {
        setDailyBreak(tempValue);
        updatePayload = { dailyBreak: tempValue };
      } else if (activeSettingsModal === "maxPatients") {
        const val = tempValue.includes("day") ? tempValue : `${tempValue} / day`;
        setMaxPatients(val);
        updatePayload = { maxPatients: val };
      }

      if (user?.uid) {
        await setDoc(doc(db, "doctors", user.uid), updatePayload, { merge: true });
      }

      setActiveSettingsModal(null);
      setTempValue("");
    } catch (err) {
      console.log("Failed to save setting", err);
      Alert.alert("Error", "Could not save setting. Please try again.");
    }
  };

  // ── Submit Emergency Leave & Cancel Appointments ──
  const handleAddLeave = async () => {
    if (!user?.uid) return;
    if (!leaveReason.trim()) {
      Alert.alert("Missing Reason", "Please enter a reason for the emergency leave.");
      return;
    }

    setIsSubmittingLeave(true);
    try {
      const targetDate = normalizeDate(leaveDate || selectedDate);
      const doctorName =
        doctorInfo?.name ||
        doctorInfo?.fullName ||
        user.displayName ||
        `Dr. ${user.email?.split("@")[0] || "Doctor"}`;

      // 1. Find matching active appointments on that date
      const matchingAppointments = appointments.filter((app) => {
        const appDate = normalizeDate(app.date);
        if (appDate !== targetDate) return false;
        if (app.status === "Cancelled") return false;
        return true;
      });

      // 2. Batch update appointments and create patient notifications in Firestore
      const batch = writeBatch(db);

      matchingAppointments.forEach((app) => {
        // Cancel appointment document
        const appRef = doc(db, "AppointmentfromDoctor", app.id);
        batch.update(appRef, {
          status: "Cancelled",
          cancelledBy: "Doctor",
          cancellationReason: leaveReason,
          cancelledAt: new Date().toISOString(),
        });

        // Create notification for patient
        if (app.patientId) {
          const notifRef = doc(collection(db, "notifications"));
          batch.set(notifRef, {
            patientId: app.patientId,
            title: "🚨 Appointment Cancelled (Emergency Leave)",
            message: `${doctorName} is on emergency leave on ${targetDate} (${leaveTimeRange}) due to: "${leaveReason}". Your appointment scheduled for ${app.time || "this day"} has been cancelled.`,
            status: "unread",
            type: "cancellation",
            createdAt: new Date().toISOString(),
          });
        }
      });

      // 3. Log doctor leave in Firestore
      const leaveRef = doc(collection(db, "doctorLeaves"));
      batch.set(leaveRef, {
        doctorId: user.uid,
        doctorName: doctorName,
        date: targetDate,
        timeRange: leaveTimeRange,
        reason: leaveReason,
        createdAt: new Date().toISOString(),
      });

      await batch.commit();

      setIsSubmittingLeave(false);
      setIsLeaveModalOpen(false);
      setLeaveReason("");

      Alert.alert(
        "Emergency Leave Added",
        `Leave for ${targetDate} has been saved.\n\n${matchingAppointments.length} appointment(s) have been cancelled and affected patients have received notifications.`
      );
    } catch (err) {
      console.log("Error adding emergency leave", err);
      setIsSubmittingLeave(false);
      Alert.alert("Error", "Failed to process emergency leave. Please try again.");
    }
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
        <TouchableOpacity
          style={styles.leaveBtn}
          onPress={() => setIsLeaveModalOpen(true)}
          activeOpacity={0.8}
        >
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

        {/* Calendar */}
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

        {/* Session Settings Cards (Duration, Daily Break, Max Patients) */}
        <View style={styles.infoCardsRow}>
          {/* Duration Card */}
          <View style={styles.infoCard}>
            <View style={[styles.infoIconBox, { backgroundColor: "#eff6ff" }]}>
              <Ionicons name="timer-outline" size={20} color="#2563eb" />
            </View>
            <Text style={styles.infoCardLabel}>Duration</Text>
            <Text style={styles.infoCardValue}>{slotDuration}</Text>
            <TouchableOpacity
              style={styles.infoCardEditBtn}
              onPress={() => openSettingsModal("duration")}
            >
              <Text style={styles.infoCardEditText}>Change ›</Text>
            </TouchableOpacity>
          </View>

          {/* Daily Break Card */}
          <View style={styles.infoCard}>
            <View style={[styles.infoIconBox, { backgroundColor: "#f0fdf4" }]}>
              <MaterialCommunityIcons name="coffee-outline" size={20} color="#16a34a" />
            </View>
            <Text style={styles.infoCardLabel}>Daily Break</Text>
            <Text style={styles.infoCardValue}>{dailyBreak}</Text>
            <TouchableOpacity
              style={styles.infoCardEditBtn}
              onPress={() => openSettingsModal("break")}
            >
              <Text style={styles.infoCardEditText}>Change ›</Text>
            </TouchableOpacity>
          </View>

          {/* Max Patients Card */}
          <View style={styles.infoCard}>
            <View style={[styles.infoIconBox, { backgroundColor: "#fff7ed" }]}>
              <Ionicons name="people-outline" size={20} color="#ea580c" />
            </View>
            <Text style={styles.infoCardLabel}>Max Patients</Text>
            <Text style={styles.infoCardValue}>{maxPatients}</Text>
            <TouchableOpacity
              style={styles.infoCardEditBtn}
              onPress={() => openSettingsModal("maxPatients")}
            >
              <Text style={styles.infoCardEditText}>Change ›</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Time Slots List */}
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
          <Ionicons
            name="calendar"
            size={70}
            color="rgba(255,255,255,0.15)"
            style={styles.bannerBgIcon}
          />
        </View>
      </ScrollView>

      {/* ── Settings Change Modal ── */}
      <Modal
        visible={activeSettingsModal !== null}
        transparent
        animationType="fade"
        onRequestClose={() => setActiveSettingsModal(null)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <View style={styles.modalHeaderIconBox}>
                <Ionicons
                  name={
                    activeSettingsModal === "duration"
                      ? "timer"
                      : activeSettingsModal === "break"
                      ? "cafe"
                      : "people"
                  }
                  size={24}
                  color="#1e3a8a"
                />
              </View>
              <Text style={styles.modalTitle}>
                {activeSettingsModal === "duration"
                  ? "Change Slot Duration"
                  : activeSettingsModal === "break"
                  ? "Change Daily Break"
                  : "Change Max Patients"}
              </Text>
            </View>

            <Text style={styles.modalSubtitle}>
              Select or enter your custom preference below:
            </Text>

            {/* Quick Chips */}
            <View style={styles.chipsRow}>
              {activeSettingsModal === "duration" &&
                ["15 min", "30 min", "45 min", "60 min"].map((option) => (
                  <TouchableOpacity
                    key={option}
                    style={[
                      styles.chip,
                      tempValue === option && styles.chipActive,
                    ]}
                    onPress={() => setTempValue(option)}
                  >
                    <Text
                      style={[
                        styles.chipText,
                        tempValue === option && styles.chipTextActive,
                      ]}
                    >
                      {option}
                    </Text>
                  </TouchableOpacity>
                ))}

              {activeSettingsModal === "break" &&
                ["12:30 PM", "01:00 PM", "02:00 PM", "No Break"].map((option) => (
                  <TouchableOpacity
                    key={option}
                    style={[
                      styles.chip,
                      tempValue === option && styles.chipActive,
                    ]}
                    onPress={() => setTempValue(option)}
                  >
                    <Text
                      style={[
                        styles.chipText,
                        tempValue === option && styles.chipTextActive,
                      ]}
                    >
                      {option}
                    </Text>
                  </TouchableOpacity>
                ))}

              {activeSettingsModal === "maxPatients" &&
                ["10", "15", "20", "25", "30"].map((option) => (
                  <TouchableOpacity
                    key={option}
                    style={[
                      styles.chip,
                      tempValue === option && styles.chipActive,
                    ]}
                    onPress={() => setTempValue(option)}
                  >
                    <Text
                      style={[
                        styles.chipText,
                        tempValue === option && styles.chipTextActive,
                      ]}
                    >
                      {option}
                    </Text>
                  </TouchableOpacity>
                ))}
            </View>

            {/* Custom Input */}
            <TextInput
              style={styles.modalInput}
              value={tempValue}
              onChangeText={setTempValue}
              placeholder={
                activeSettingsModal === "duration"
                  ? "e.g. 30 min"
                  : activeSettingsModal === "break"
                  ? "e.g. 1:00 PM - 2:00 PM"
                  : "e.g. 25"
              }
              placeholderTextColor="#94a3b8"
            />

            {/* Modal Actions */}
            <View style={styles.modalActionsRow}>
              <TouchableOpacity
                style={styles.modalCancelBtn}
                onPress={() => setActiveSettingsModal(null)}
              >
                <Text style={styles.modalCancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.modalSaveBtn}
                onPress={handleSaveSetting}
              >
                <Text style={styles.modalSaveText}>Save Setting</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* ── Emergency Leave Modal ── */}
      <Modal
        visible={isLeaveModalOpen}
        transparent
        animationType="slide"
        onRequestClose={() => {
          if (!isSubmittingLeave) setIsLeaveModalOpen(false);
        }}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.leaveModalCard}>
            <View style={styles.leaveModalHeader}>
              <View style={styles.leaveIconBox}>
                <Ionicons name="alert-circle" size={24} color="#ef4444" />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.leaveModalTitle}>Add Emergency Leave</Text>
                <Text style={styles.leaveModalSub}>
                  Cancel appointments & notify patients
                </Text>
              </View>
              <TouchableOpacity
                onPress={() => setIsLeaveModalOpen(false)}
                disabled={isSubmittingLeave}
              >
                <Ionicons name="close" size={22} color="#64748b" />
              </TouchableOpacity>
            </View>

            {/* Leave Date Input */}
            <Text style={styles.inputLabel}>LEAVE DATE (YYYY-MM-DD)</Text>
            <View style={styles.inputIconWrapper}>
              <Ionicons name="calendar-outline" size={18} color="#2563eb" />
              <TextInput
                style={styles.leaveInput}
                value={leaveDate}
                onChangeText={setLeaveDate}
                placeholder="2026-07-22"
                placeholderTextColor="#94a3b8"
              />
            </View>

            {/* Time Slot / Session Scope */}
            <Text style={styles.inputLabel}>TIME SCOPE</Text>
            <View style={styles.scopeRow}>
              {["All Day", "Morning Session", "Afternoon Session"].map((scope) => (
                <TouchableOpacity
                  key={scope}
                  style={[
                    styles.scopeChip,
                    leaveTimeRange === scope && styles.scopeChipActive,
                  ]}
                  onPress={() => setLeaveTimeRange(scope)}
                >
                  <Text
                    style={[
                      styles.scopeChipText,
                      leaveTimeRange === scope && styles.scopeChipTextActive,
                    ]}
                  >
                    {scope}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            {/* Emergency Reason */}
            <Text style={styles.inputLabel}>REASON FOR LEAVE</Text>
            <TextInput
              style={styles.reasonInput}
              value={leaveReason}
              onChangeText={setLeaveReason}
              placeholder="e.g. Medical Emergency, Family Urgent Work, Hospital Duty..."
              placeholderTextColor="#94a3b8"
              multiline
              numberOfLines={3}
            />

            {/* Warning Box */}
            <View style={styles.warningBox}>
              <Ionicons name="information-circle" size={18} color="#ea580c" />
              <Text style={styles.warningBoxText}>
                Pressing OK will cancel all scheduled appointments on this date and automatically notify each booked patient.
              </Text>
            </View>

            {/* Actions */}
            <View style={styles.modalActionsRow}>
              <TouchableOpacity
                style={styles.modalCancelBtn}
                onPress={() => setIsLeaveModalOpen(false)}
                disabled={isSubmittingLeave}
              >
                <Text style={styles.modalCancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.leaveConfirmBtn, isSubmittingLeave && { opacity: 0.7 }]}
                onPress={handleAddLeave}
                disabled={isSubmittingLeave}
              >
                {isSubmittingLeave ? (
                  <ActivityIndicator size="small" color="#fff" />
                ) : (
                  <>
                    <Ionicons name="checkmark-circle" size={18} color="#fff" />
                    <Text style={styles.leaveConfirmText}>OK (Submit Leave)</Text>
                  </>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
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

  // ── Modals General Overlay ──
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(15, 23, 42, 0.6)",
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 20,
  },

  // Settings Modal Card
  modalCard: {
    width: "100%",
    backgroundColor: "#fff",
    borderRadius: 24,
    padding: 22,
    shadowColor: "#000",
    shadowOpacity: 0.2,
    shadowRadius: 16,
    elevation: 8,
  },
  modalHeader: { flexDirection: "row", alignItems: "center", marginBottom: 10 },
  modalHeaderIconBox: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: "#eff6ff",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 12,
  },
  modalTitle: { fontSize: 18, fontWeight: "800", color: "#0f172a" },
  modalSubtitle: { fontSize: 13, color: "#64748b", marginBottom: 16 },
  chipsRow: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginBottom: 16 },
  chip: {
    backgroundColor: "#f1f5f9",
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "#cbd5e1",
  },
  chipActive: { backgroundColor: "#1e3a8a", borderColor: "#1e3a8a" },
  chipText: { fontSize: 13, color: "#334155", fontWeight: "600" },
  chipTextActive: { color: "#fff" },
  modalInput: {
    backgroundColor: "#f8fafc",
    borderWidth: 1.5,
    borderColor: "#cbd5e1",
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
    color: "#0f172a",
    marginBottom: 20,
    fontWeight: "600",
  },
  modalActionsRow: { flexDirection: "row", gap: 12 },
  modalCancelBtn: {
    flex: 1,
    backgroundColor: "#f1f5f9",
    paddingVertical: 13,
    borderRadius: 14,
    alignItems: "center",
  },
  modalCancelText: { fontSize: 14, fontWeight: "700", color: "#64748b" },
  modalSaveBtn: {
    flex: 1,
    backgroundColor: "#1e3a8a",
    paddingVertical: 13,
    borderRadius: 14,
    alignItems: "center",
  },
  modalSaveText: { fontSize: 14, fontWeight: "800", color: "#fff" },

  // Emergency Leave Modal Card
  leaveModalCard: {
    width: "100%",
    backgroundColor: "#fff",
    borderRadius: 24,
    padding: 22,
    shadowColor: "#000",
    shadowOpacity: 0.25,
    shadowRadius: 20,
    elevation: 10,
  },
  leaveModalHeader: { flexDirection: "row", alignItems: "center", marginBottom: 18 },
  leaveIconBox: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: "#fef2f2",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 12,
  },
  leaveModalTitle: { fontSize: 18, fontWeight: "800", color: "#991b1b" },
  leaveModalSub: { fontSize: 12, color: "#64748b", fontWeight: "500" },
  inputLabel: {
    fontSize: 11,
    fontWeight: "800",
    color: "#475569",
    letterSpacing: 1,
    marginBottom: 6,
    marginTop: 4,
  },
  inputIconWrapper: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#f8fafc",
    borderWidth: 1.5,
    borderColor: "#cbd5e1",
    borderRadius: 14,
    paddingHorizontal: 12,
    marginBottom: 14,
  },
  leaveInput: {
    flex: 1,
    paddingVertical: 10,
    paddingHorizontal: 8,
    fontSize: 14,
    color: "#0f172a",
    fontWeight: "600",
  },
  scopeRow: { flexDirection: "row", gap: 8, marginBottom: 14 },
  scopeChip: {
    flex: 1,
    backgroundColor: "#f1f5f9",
    paddingVertical: 8,
    borderRadius: 12,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#cbd5e1",
  },
  scopeChipActive: { backgroundColor: "#2563eb", borderColor: "#2563eb" },
  scopeChipText: { fontSize: 11, fontWeight: "700", color: "#475569" },
  scopeChipTextActive: { color: "#fff" },
  reasonInput: {
    backgroundColor: "#f8fafc",
    borderWidth: 1.5,
    borderColor: "#cbd5e1",
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    color: "#0f172a",
    minHeight: 70,
    textAlignVertical: "top",
    marginBottom: 14,
  },
  warningBox: {
    flexDirection: "row",
    backgroundColor: "#fff7ed",
    borderWidth: 1,
    borderColor: "#ffedd5",
    borderRadius: 12,
    padding: 12,
    alignItems: "center",
    marginBottom: 20,
    gap: 8,
  },
  warningBoxText: { flex: 1, fontSize: 11, color: "#c2410c", fontWeight: "600", lineHeight: 16 },
  leaveConfirmBtn: {
    flex: 1.4,
    flexDirection: "row",
    backgroundColor: "#dc2626",
    paddingVertical: 13,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
  },
  leaveConfirmText: { fontSize: 13, fontWeight: "800", color: "#fff" },
});

export default ScheduleManager;
