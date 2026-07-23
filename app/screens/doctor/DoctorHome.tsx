import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect, useRouter } from "expo-router";
import { getAuth } from "firebase/auth";
import {
  collection,
  doc,
  getDoc,
  onSnapshot,
  query,
  where,
} from "firebase/firestore";
import React, { useCallback, useState } from "react";
import {
  Image,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { db } from "../../../firebaseConfig";

type Appointment = {
  id: string;
  patientId?: string;
  patientName?: string;
  patientImage?: string;
  date?: string;
  time?: string;
  reason?: string;
  type?: string;
  status?: string;
  doctorName?: string;
  doctorSpecialty?: string;
  createdAt?: string;
};

const DoctorHome = () => {
  const router = useRouter();
  const user = getAuth().currentUser;
  const [name, setName] = useState("Doctor");
  const [image, setImage] = useState("https://i.pravatar.cc/100?u=doctor");
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [stats, setStats] = useState({ total: 0, pending: 0, completed: 0 });
  const [unreadCount, setUnreadCount] = useState(0);

  useFocusEffect(
    useCallback(() => {
      if (!user?.uid) return;

      return onSnapshot(doc(db, "DoctorProfile", user.uid), async (profileDoc) => {
        try {
          if (profileDoc.exists()) {
            const data = profileDoc.data();
            setName(data.name || "Doctor");
            setImage(data.image || "https://i.pravatar.cc/100?u=doctor");
            return;
          }

          const doctorDoc = await getDoc(doc(db, "doctors", user.uid));
          if (doctorDoc.exists()) {
            const data = doctorDoc.data();
            setName(data.name || "Doctor");
            setImage(data.image || "https://i.pravatar.cc/100?u=doctor");
          }
        } catch (error) {
          console.log("Failed to load doctor data on Home", error);
        }
      });
    }, [user?.uid]),
  );

  React.useEffect(() => {
    if (!user?.uid) return;

    const appointmentsQuery = query(
      collection(db, "AppointmentfromDoctor"),
      where("doctorId", "==", user.uid),
    );

    return onSnapshot(appointmentsQuery, (snapshot) => {
      const list: Appointment[] = [];
      let pending = 0;
      let completed = 0;

      snapshot.forEach((appointmentDoc) => {
        const appointment = {
          id: appointmentDoc.id,
          ...appointmentDoc.data(),
        } as Appointment;
        list.push(appointment);
        if (appointment.status === "Pending") pending += 1;
        if (appointment.status === "Completed") completed += 1;
      });

      setAppointments(list);
      setStats({ total: list.length, pending, completed });
    });
  }, [user?.uid]);

  React.useEffect(() => {
    if (!user?.uid) return;

    const notifQuery = query(
      collection(db, "notifications"),
      where("doctorId", "==", user.uid),
      where("status", "==", "unread"),
    );

    return onSnapshot(notifQuery, (snapshot) => {
      setUnreadCount(snapshot.size);
    });
  }, [user?.uid]);

  const getAppointmentDateTime = (appointment: Appointment): Date | null => {
    if (!appointment.date) return null;
    const date = /^\d{4}-\d{2}-\d{2}$/.test(appointment.date)
      ? new Date(`${appointment.date}T00:00:00`)
      : new Date(appointment.date);
    if (Number.isNaN(date.getTime())) return null;

    const match = String(appointment.time || "").match(
      /(\d{1,2}):(\d{2})\s*(AM|PM)?/i,
    );
    if (match) {
      let hours = Number(match[1]);
      const minutes = Number(match[2]);
      const period = match[3]?.toUpperCase();
      if (period === "PM" && hours < 12) hours += 12;
      if (period === "AM" && hours === 12) hours = 0;
      date.setHours(hours, minutes, 0, 0);
    }
    return date;
  };

  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const endOfWeek = new Date(startOfToday);
  endOfWeek.setDate(endOfWeek.getDate() + 6);
  endOfWeek.setHours(23, 59, 59, 999);
  const weeklyAppointments = appointments
    .map((appointment) => ({ appointment, scheduledAt: getAppointmentDateTime(appointment) }))
    .filter(
      ({ scheduledAt }) =>
        scheduledAt && scheduledAt >= startOfToday && scheduledAt <= endOfWeek,
    )
    .sort((a, b) => a.scheduledAt!.getTime() - b.scheduledAt!.getTime());

  const todayLabel = now
    .toLocaleDateString("en-US", { weekday: "long", month: "short", day: "numeric" })
    .toUpperCase();

  const openPatientDetails = (appointment: Appointment) => {
    router.push({
      pathname: "/screens/doctor/PatientDetails",
      params: {
        appointmentId: appointment.id,
        patientName: appointment.patientName || "Patient",
        patientId: appointment.patientId || "",
        patientImage: appointment.patientImage || "",
        date: appointment.date || "",
        time: appointment.time || "",
        reason: appointment.reason || "General Consultation",
        type: appointment.type || "In-Clinic",
        status: appointment.status || "Pending",
        doctorName: appointment.doctorName || "",
        doctorSpecialty: appointment.doctorSpecialty || "",
      },
    });
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.header}>
          <Text style={styles.title}>Home</Text>
          <View style={styles.headerActions}>
            <TouchableOpacity
              style={styles.notifBtn}
              onPress={() => router.push("/screens/doctor/DoctorNotificationsScreen")}
            >
              <Ionicons name="notifications-outline" size={22} color="#1e293b" />
              {unreadCount > 0 && (
                <View style={styles.badge}>
                  <Text style={styles.badgeText}>
                    {unreadCount > 9 ? "9+" : unreadCount}
                  </Text>
                </View>
              )}
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.profileCircle}
              onPress={() => router.push("/screens/doctor/DoctorProfileScreen")}
            >
              <Image source={{ uri: image }} style={styles.profileImage} />
            </TouchableOpacity>
          </View>
        </View>

        <Text style={styles.dateText}>{todayLabel}</Text>
        <Text style={styles.greeting}>Good Morning, {name}</Text>

        <View style={styles.statsCard}>
          <Text style={styles.subText}>Total Appointments</Text>
          <Text style={styles.bigNumber}>{stats.total}</Text>
          <View style={styles.row}>
            <View style={styles.statusBox}>
              <Text style={styles.subText}>Pending</Text>
              <Text style={styles.statLabel}>{stats.pending}</Text>
            </View>
            <View style={styles.statusBox}>
              <Text style={styles.subText}>Completed</Text>
              <Text style={styles.statLabel}>{stats.completed}</Text>
            </View>
          </View>
        </View>

        <View style={styles.scheduleHeader}>
          <View>
            <Text style={styles.sectionTitle}>Next 7 Days</Text>
            <Text style={styles.sectionSubtitle}>Upcoming patient appointments</Text>
          </View>
          <TouchableOpacity
            onPress={() => router.push("/screens/doctor/AppointmentQueue")}
          >
            <Text style={styles.viewAll}>View Full Appointments</Text>
          </TouchableOpacity>
        </View>

        {weeklyAppointments.length ? (
          weeklyAppointments.map(({ appointment, scheduledAt }) => (
            <TouchableOpacity
              key={appointment.id}
              style={styles.listItem}
              activeOpacity={0.8}
              onPress={() => openPatientDetails(appointment)}
            >
              <View style={styles.dateBadge}>
                <Text style={styles.appointmentDate}>
                  {scheduledAt!.toLocaleDateString("en-US", {
                    weekday: "short",
                    month: "short",
                    day: "numeric",
                  })}
                </Text>
                <Text style={styles.appointmentTime}>{appointment.time || "Time TBD"}</Text>
              </View>

              {appointment.patientImage ? (
                <Image source={{ uri: appointment.patientImage }} style={styles.patientAvatar} />
              ) : (
                <View style={styles.patientAvatarPlaceholder}>
                  <Text style={styles.patientInitial}>
                    {(appointment.patientName || "P").charAt(0).toUpperCase()}
                  </Text>
                </View>
              )}

              <View style={styles.patientInfo}>
                <Text style={styles.patientName}>{appointment.patientName || "Patient"}</Text>
                <Text style={styles.diagnosis} numberOfLines={1}>
                  {appointment.reason || "General Consultation"}
                </Text>
              </View>
              <Ionicons name="ellipsis-horizontal" size={22} color="#94a3b8" />
            </TouchableOpacity>
          ))
        ) : (
          <View style={styles.emptyState}>
            <Ionicons name="calendar-outline" size={28} color="#94a3b8" />
            <Text style={styles.emptyText}>No appointments scheduled in the next 7 days.</Text>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#f4f7fe" },
  scrollContent: { padding: 20, paddingTop: 40, paddingBottom: 36 },
  header: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 20 },
  headerActions: { flexDirection: "row", alignItems: "center", gap: 10 },
  title: { fontSize: 28, fontWeight: "800", color: "#1e293b" },
  notifBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "#dbeafe",
    alignItems: "center",
    justifyContent: "center",
  },
  badge: {
    position: "absolute",
    top: -2,
    right: -2,
    backgroundColor: "#ef4444",
    borderRadius: 10,
    minWidth: 18,
    height: 18,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 4,
  },
  badgeText: { color: "#fff", fontSize: 10, fontWeight: "800" },
  profileCircle: { width: 40, height: 40, borderRadius: 20, overflow: "hidden", backgroundColor: "#dbeafe" },
  profileImage: { width: "100%", height: "100%" },
  dateText: { color: "#64748b", fontSize: 13, fontWeight: "700", letterSpacing: 0.5 },
  greeting: { fontSize: 26, fontWeight: "700", color: "#0f172a", marginTop: 3, marginBottom: 20 },
  statsCard: { backgroundColor: "#fff", padding: 22, borderRadius: 20, marginBottom: 26, elevation: 3 },
  row: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  subText: { color: "#64748b", fontSize: 14 },
  bigNumber: { fontSize: 46, fontWeight: "800", color: "#1e3a8a", marginVertical: 8 },
  statusBox: { flex: 1 },
  statLabel: { fontSize: 20, fontWeight: "700", color: "#1e293b", marginTop: 4 },
  scheduleHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 14 },
  sectionTitle: { fontSize: 19, fontWeight: "800", color: "#1e293b" },
  sectionSubtitle: { fontSize: 12, color: "#64748b", marginTop: 2 },
  viewAll: { color: "#2563eb", fontWeight: "700", fontSize: 12, textAlign: "right", maxWidth: 130 },
  listItem: { flexDirection: "row", alignItems: "center", backgroundColor: "#fff", padding: 14, borderRadius: 18, marginBottom: 12, elevation: 2 },
  dateBadge: { width: 68, marginRight: 10 },
  appointmentDate: { fontSize: 11, color: "#2563eb", fontWeight: "800", lineHeight: 16 },
  appointmentTime: { fontSize: 12, color: "#475569", fontWeight: "700", marginTop: 2 },
  patientAvatar: { width: 44, height: 44, borderRadius: 22 },
  patientAvatarPlaceholder: { width: 44, height: 44, borderRadius: 22, backgroundColor: "#e2e8f0", alignItems: "center", justifyContent: "center" },
  patientInitial: { fontWeight: "800", color: "#475569", fontSize: 16 },
  patientInfo: { flex: 1, marginLeft: 12, marginRight: 8 },
  patientName: { fontWeight: "800", fontSize: 15, color: "#1e293b" },
  diagnosis: { color: "#64748b", fontSize: 13, marginTop: 3 },
  emptyState: { alignItems: "center", gap: 8, backgroundColor: "#fff", borderRadius: 18, padding: 28 },
  emptyText: { color: "#64748b", fontSize: 14, textAlign: "center" },
});

export default DoctorHome;
