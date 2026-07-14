import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React, { useState } from "react";
import {
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

const DAYS = [
  { short: "Mon", num: "12" },
  { short: "Tue", num: "13" },
  { short: "Wed", num: "14" },
  { short: "Thu", num: "15" },
  { short: "Fri", num: "16" },
  { short: "Sat", num: "17" },
];

const INITIAL_SLOTS = [
  { time: "09:00 – 09:30 AM", label: "Morning Session", type: "active", enabled: true },
  { time: "09:30 – 10:00 AM", label: "Morning Session II", type: "active", enabled: false },
  { time: "10:00 – 10:30 AM", label: "Morning Session III", type: "active", enabled: true },
  { time: "12:30 – 01:30 PM", label: "Scheduled Break", type: "break", enabled: false },
  { time: "01:30 – 02:00 PM", label: "Afternoon Session", type: "active", enabled: true },
  { time: "02:00 – 02:30 PM", label: "Afternoon Session II", type: "active", enabled: true },
  { time: "04:00 – 04:30 PM", label: "Evening Session", type: "active", enabled: false },
];

const ScheduleManager = () => {
  const router = useRouter();
  const [activeDay, setActiveDay] = useState(0);
  const [slots, setSlots] = useState(INITIAL_SLOTS);

  const toggleSlot = (index: number) => {
    const updated = [...slots];
    updated[index] = { ...updated[index], enabled: !updated[index].enabled };
    setSlots(updated);
  };

  const availableCount = slots.filter((s) => s.type !== "break" && s.enabled).length;
  const totalActive = slots.filter((s) => s.type !== "break").length;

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
            <Text style={styles.statsTitle}>
              {availableCount} / {totalActive}
            </Text>
            <Text style={styles.statsSubtitle}>Slots Active Today</Text>
          </View>
          <View style={styles.statsDivider} />
          <View style={styles.statsRight}>
            <View style={styles.statsRow}>
              <View style={[styles.statsDot, { backgroundColor: "#4ade80" }]} />
              <Text style={styles.statsRowText}>{availableCount} Available</Text>
            </View>
            <View style={styles.statsRow}>
              <View style={[styles.statsDot, { backgroundColor: "#f87171" }]} />
              <Text style={styles.statsRowText}>{totalActive - availableCount} Unavailable</Text>
            </View>
            <View style={styles.statsRow}>
              <View style={[styles.statsDot, { backgroundColor: "#fbbf24" }]} />
              <Text style={styles.statsRowText}>1 Break</Text>
            </View>
          </View>
        </View>

        {/* Day Selector */}
        <Text style={styles.sectionLabel}>SELECT DAY</Text>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.daysRow}
        >
          {DAYS.map((day, i) => (
            <TouchableOpacity
              key={i}
              onPress={() => setActiveDay(i)}
              style={[styles.dayCard, activeDay === i && styles.dayCardActive]}
            >
              <Text style={[styles.dayShort, activeDay === i && { color: "#fff" }]}>
                {day.short}
              </Text>
              <Text style={[styles.dayNum, activeDay === i && { color: "#fff" }]}>
                {day.num}
              </Text>
              {i === 0 && (
                <View style={styles.todayDot} />
              )}
            </TouchableOpacity>
          ))}
        </ScrollView>

        {/* Session Settings Cards */}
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
            <Text style={styles.infoCardValue}>12 / day</Text>
            <TouchableOpacity style={styles.infoCardEditBtn}>
              <Text style={styles.infoCardEditText}>Change ›</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Time Slots */}
        <View style={styles.slotsSectionHeader}>
          <Text style={styles.sectionLabel}>TIME SLOTS</Text>
          <View style={styles.availBadge}>
            <Text style={styles.availBadgeText}>{availableCount} available</Text>
          </View>
        </View>

        {slots.map((slot, index) => {
          const isBreak = slot.type === "break";

          return (
            <View
              key={index}
              style={[
                styles.slotCard,
                isBreak && styles.slotCardBreak,
                !isBreak && !slot.enabled && styles.slotCardDisabled,
              ]}
            >
              <View style={styles.slotLeft}>
                <View style={[
                  styles.slotIconBox,
                  { backgroundColor: isBreak ? "#fff7ed" : slot.enabled ? "#eff6ff" : "#f1f5f9" },
                ]}>
                  <Ionicons
                    name={isBreak ? "cafe-outline" : slot.enabled ? "time" : "time-outline"}
                    size={18}
                    color={isBreak ? "#f97316" : slot.enabled ? "#2563eb" : "#94a3b8"}
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.slotTime, !slot.enabled && !isBreak && { color: "#94a3b8" }]}>
                    {slot.time}
                  </Text>
                  <Text style={[styles.slotLabel, isBreak && { color: "#f97316" }]}>
                    {slot.label}
                  </Text>
                </View>
              </View>

              {isBreak ? (
                <TouchableOpacity style={styles.removeBreakBtn}>
                  <Ionicons name="close" size={14} color="#ef4444" />
                  <Text style={styles.removeBreakText}>Remove</Text>
                </TouchableOpacity>
              ) : (
                <Switch
                  value={slot.enabled}
                  onValueChange={() => toggleSlot(index)}
                  trackColor={{ false: "#e2e8f0", true: "#bfdbfe" }}
                  thumbColor={slot.enabled ? "#2563eb" : "#94a3b8"}
                />
              )}
            </View>
          );
        })}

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

  // Day Selector
  sectionLabel: {
    fontSize: 10,
    fontWeight: "900",
    color: "#94a3b8",
    letterSpacing: 1.5,
    marginBottom: 12,
  },
  daysRow: { gap: 10, paddingBottom: 4, marginBottom: 22 },
  dayCard: {
    width: 58,
    paddingVertical: 12,
    borderRadius: 16,
    alignItems: "center",
    backgroundColor: "#fff",
    shadowColor: "#94a3b8",
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 2,
    position: "relative",
  },
  dayCardActive: {
    backgroundColor: "#1e3a8a",
    shadowColor: "#1e3a8a",
    shadowOpacity: 0.35,
    shadowRadius: 8,
    elevation: 5,
  },
  dayShort: { fontSize: 12, fontWeight: "700", color: "#64748b", marginBottom: 6 },
  dayNum: { fontSize: 18, fontWeight: "900", color: "#1e293b" },
  todayDot: {
    position: "absolute",
    bottom: 6,
    width: 5,
    height: 5,
    borderRadius: 3,
    backgroundColor: "#22c55e",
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
    alignItems: "center",
    backgroundColor: "#fff",
    borderRadius: 16,
    padding: 14,
    marginBottom: 10,
    shadowColor: "#94a3b8",
    shadowOpacity: 0.07,
    shadowRadius: 6,
    elevation: 2,
  },
  slotCardBreak: {
    backgroundColor: "#fff7ed",
    borderWidth: 1.5,
    borderColor: "#fed7aa",
    borderStyle: "dashed",
  },
  slotCardDisabled: { opacity: 0.6 },
  slotLeft: { flex: 1, flexDirection: "row", alignItems: "center" },
  slotIconBox: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 12,
  },
  slotTime: { fontSize: 14, fontWeight: "700", color: "#1e293b", marginBottom: 3 },
  slotLabel: { fontSize: 12, color: "#64748b", fontWeight: "500" },
  removeBreakBtn: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#fff5f5",
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#fecaca",
    gap: 4,
  },
  removeBreakText: { fontSize: 12, fontWeight: "700", color: "#ef4444" },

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
