import React, { useState, useCallback } from "react";
import {
  Image,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
// 1. useRouter import karein
import { useRouter, useFocusEffect } from "expo-router";
import { getAuth } from "firebase/auth";
import { doc, getDoc, collection, query, where, onSnapshot, setDoc, addDoc } from "firebase/firestore";
import { db } from "../../../firebaseConfig";

const DoctorHome = () => {
  // 2. router hook initialize karein
  const router = useRouter();
  const auth = getAuth();
  const user = auth.currentUser;

  const [name, setName] = useState("Dr. Johnson");
  const [image, setImage] = useState("https://i.pravatar.cc/100");
  const [appointments, setAppointments] = useState<any[]>([]);
  const [stats, setStats] = useState({ total: 0, pending: 0, completed: 0 });

  useFocusEffect(
    useCallback(() => {
      const loadDoctorData = async () => {
        try {
          if (user?.uid) {
            let docRef = doc(db, "DoctorProfile", user.uid);
            let docSnap = await getDoc(docRef);
            
            if (!docSnap.exists()) {
              docRef = doc(db, "doctors", user.uid);
              docSnap = await getDoc(docRef);
            }

            if (docSnap.exists()) {
              const data = docSnap.data();
              if (data.name) setName(data.name);
              if (data.image) setImage(data.image);
            }
          }
        } catch (error) {
          console.log("Failed to load doctor data on Home", error);
        }
      };

      loadDoctorData();
    }, [user?.uid])
  );

  // Real-time appointments listener
  React.useEffect(() => {
    if (!user?.uid) return;

    const q = query(
      collection(db, "AppointmentfromDoctor"),
      where("doctorId", "==", user.uid)
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const list: any[] = [];
      let pendingCount = 0;
      let completedCount = 0;
      
      snapshot.forEach((doc) => {
        const data = doc.data();
        list.push({
          id: doc.id,
          ...data
        });
        if (data.status === "Pending") {
          pendingCount++;
        } else if (data.status === "Completed") {
          completedCount++;
        }
      });

      // Sort by createdAt
      list.sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());

      setAppointments(list);
      setStats({
        total: list.length,
        pending: pendingCount,
        completed: completedCount,
      });
    }, (error) => {
      console.log("Real-time appointments load failed", error);
    });

    return () => unsubscribe();
  }, [user?.uid]);

  const handleStartAppointment = async (item: any) => {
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

  const formatTime = (timeStr: string) => {
    if (!timeStr) return { time: "09:00", amPm: "AM" };
    const parts = timeStr.split(" ");
    return {
      time: parts[0] || "09:00",
      amPm: parts[1] || "AM"
    };
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.title}>Home</Text>
          <View style={styles.headerIcons}>
            <View style={styles.blackCircle} />
            <TouchableOpacity
              style={styles.profileCircle}
              onPress={() => router.push("/screens/doctor/DoctorProfileScreen")}
            >
              <Image
                source={{ uri: image }}
                style={styles.profileImage}
              />
            </TouchableOpacity>
          </View>
        </View>

        {/* Date and Greeting */}
        <Text style={styles.dateText}>MONDAY, OCT 24</Text>
        <Text style={styles.greeting}>Good Morning, {name}</Text>

        {/* Stats Card */}
        <View style={styles.statsCard}>
          <View style={styles.row}>
            <Text style={styles.subText}>Total Appointments Today</Text>
            <View style={[styles.icon, { backgroundColor: "#3b82f6" }]} />
          </View>
          <Text style={styles.bigNumber}>{stats.total}</Text>
          <View style={styles.row}>
            <View style={styles.statusBox}>
              <Text style={styles.subText}>Pending</Text>
              <Text style={styles.statLabel}>
                {stats.pending} <Text style={{ color: "#22c55e" }}>•</Text>
              </Text>
            </View>
            <View style={styles.statusBox}>
              <Text style={styles.subText}>Completed</Text>
              <Text style={styles.statLabel}>{stats.completed}</Text>
            </View>
          </View>
        </View>

        {/* Urgent Alert */}
        <View style={styles.alertCard}>
          <View style={styles.row}>
            <Text style={styles.urgentTitle}>✱ Urgent Alerts</Text>
            <Text style={styles.alertAction}>2 Action Required</Text>
          </View>
          <View
            style={[
              styles.row,
              { marginTop: 12, justifyContent: "flex-start" },
            ]}
          >
            <View style={styles.avatar} />
            <View style={{ flex: 1, marginLeft: 12 }}>
              <Text style={styles.patientName}>
                Alex Smith <Text style={styles.criticalBadge}>Critical</Text>
              </Text>
              <Text style={styles.alertDetail}>
                Abnormal lab results: Potassium levels (6.2 mEq/L).
              </Text>
            </View>
          </View>
        </View>

        {/* Upcoming Schedule */}
        <View style={[styles.row, { marginBottom: 15 }]}>
          <Text style={styles.sectionTitle}>Upcoming Schedule</Text>
          {/* 3. router.push ka use karein (yahan apni file ka path dein) */}
          <TouchableOpacity
            onPress={() => router.push("/screens/doctor/AppointmentQueue")}
          >
            <Text style={styles.viewAll}>View Full Day</Text>
          </TouchableOpacity>
        </View>

        {/* List */}
        {appointments.length > 0 ? (
          appointments.map((item, index) => {
            const timeInfo = formatTime(item.time);
            return (
              <TouchableOpacity
                key={item.id || index}
                style={styles.listItem}
                activeOpacity={0.8}
                onPress={() => router.push({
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
                })}
              >
                <View style={styles.timeBadge}>
                  <Text style={styles.timeText}>{timeInfo.time}</Text>
                  <Text style={styles.amPm}>{timeInfo.amPm}</Text>
                </View>
                <View style={{ flex: 1, marginLeft: 12 }}>
                  <Text style={styles.patientName}>{item.patientName || "Patient"}</Text>
                  <Text style={styles.subText}>{item.reason || "General Consultation"}</Text>
                </View>
                 {item.status === "Pending" && (
                  <TouchableOpacity style={styles.btnBlue} onPress={(e) => { e.stopPropagation?.(); handleStartAppointment(item); }}>
                    <Text style={styles.btnText}>Start</Text>
                  </TouchableOpacity>
                )}
              </TouchableOpacity>
            );
          })
        ) : (
          <View style={{ padding: 20, alignItems: "center", backgroundColor: "#fff", borderRadius: 16 }}>
            <Text style={{ color: "#667085", fontSize: 14 }}>No upcoming appointments for today.</Text>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#f4f7fe" },
  scrollContent: { padding: 20, paddingTop: 40 },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 20,
  },
  title: { fontSize: 28, fontWeight: "800", color: "#1e293b" },
  headerIcons: { flexDirection: "row", gap: 15, alignItems: "center" },
  blackCircle: {
    width: 36,
    height: 36,
    backgroundColor: "#000",
    borderRadius: 18,
  },
  profileCircle: {
    width: 36,
    height: 36,
    backgroundColor: "#2563eb",
    borderRadius: 18,
    overflow: "hidden",
  },
  profileImage: { width: "100%", height: "100%" },
  dateText: { color: "#64748b", fontSize: 13, fontWeight: "600" },
  greeting: {
    fontSize: 26,
    fontWeight: "700",
    color: "#0f172a",
    marginBottom: 20,
  },
  statsCard: {
    backgroundColor: "#fff",
    padding: 22,
    borderRadius: 20,
    marginBottom: 25,
    elevation: 5,
  },
  statusBox: { flex: 1 },
  bigNumber: {
    fontSize: 48,
    fontWeight: "800",
    color: "#1e3a8a",
    marginVertical: 8,
  },
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  subText: { color: "#64748b", fontSize: 14 },
  statLabel: {
    fontSize: 20,
    fontWeight: "700",
    color: "#1e293b",
    marginTop: 4,
  },
  alertCard: {
    backgroundColor: "#fff",
    padding: 18,
    borderRadius: 16,
    borderLeftWidth: 6,
    borderLeftColor: "#ef4444",
    marginBottom: 25,
    elevation: 3,
  },
  urgentTitle: { color: "#ef4444", fontWeight: "700" },
  alertAction: {
    fontSize: 11,
    backgroundColor: "#fee2e2",
    color: "#b91c1c",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    fontWeight: "600",
  },
  patientName: { fontWeight: "700", fontSize: 15, color: "#1e293b" },
  criticalBadge: { color: "#ef4444", fontSize: 11, marginLeft: 5 },
  alertDetail: { fontSize: 13, color: "#64748b", marginTop: 2 },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: "#e2e8f0",
  },
  sectionTitle: { fontSize: 19, fontWeight: "700", color: "#1e293b" },
  viewAll: { color: "#2563eb", fontWeight: "600" },
  listItem: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#fff",
    padding: 16,
    borderRadius: 16,
    marginBottom: 12,
    elevation: 2,
  },
  timeBadge: {
    backgroundColor: "#f1f5f9",
    padding: 8,
    borderRadius: 10,
    alignItems: "center",
  },
  timeText: { fontWeight: "700", color: "#334155" },
  amPm: { fontSize: 10, color: "#94a3b8" },
  btnBlue: {
    backgroundColor: "#2563eb",
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 10,
  },
  btnText: { color: "white", fontWeight: "600" },
  icon: { width: 22, height: 22, borderRadius: 11 },
});

export default DoctorHome;
