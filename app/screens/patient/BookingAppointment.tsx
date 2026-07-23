import { Ionicons } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";
import React, { useState } from "react";
import {
  ActivityIndicator,
  Image,
  Platform,
  SafeAreaView,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { Calendar } from "react-native-calendars";
import { getAuth } from "firebase/auth";
import {
  addDoc,
  collection,
  doc,
  getDoc,
  serverTimestamp,
  setDoc,
} from "firebase/firestore";
import { db } from "../../../firebaseConfig";
import {
  defaultPatientAvatar,
  isRemoteImageUri,
} from "../../../utils/imageUpload";
import { sendDirectPush } from "../../../utils/directPush";

const BookingAppointment = () => {
  const router = useRouter();
  const auth = getAuth();
  const user = auth.currentUser;

  const params = useLocalSearchParams<{
    id?: string;
    name?: string;
    specialty?: string;
    category?: string;
    clinic?: string;
    rating?: string;
    time?: string;
    image?: string;
    bio?: string;
    experience?: string;
    hospital?: string;
    address?: string;
    patients?: string;
    awards?: string;
    availability?: string;
  }>();

  const [selected, setSelected] = useState("");
  const [selectedTime, setSelectedTime] = useState("09:00 AM");
  const [reason, setReason] = useState("");
  const [isBooking, setIsBooking] = useState(false);
  const [appointmentType, setAppointmentType] = useState<"In-Clinic" | "Remote">("In-Clinic");
  const [errorMsg, setErrorMsg] = useState("");

  const doctor = {
    id: params.id?.toString() || "1",
    name: params.name?.toString() || "Dr. Sarah Jenkins",
    specialty: params.specialty?.toString() || "Senior Cardiologist",
    category: params.category?.toString() || "Heart",
    clinic: params.clinic?.toString() || "City Heart Center",
    rating: params.rating?.toString() || "4.9",
    time: params.time?.toString() || "Next: Mon, 10:00 AM",
    image: params.image?.toString() || "",
    bio: params.bio?.toString() || "",
    experience: params.experience?.toString() || "10+ years",
    hospital: params.hospital?.toString() || "City Heart Center",
    address: params.address?.toString() || "North Medical District, Lahore",
    patients: params.patients?.toString() || "2K+",
    awards: params.awards?.toString() || "15+",
    availability: params.availability?.toString() || "98%",
  };

  const handleConfirmBooking = async () => {
    if (!selected) {
      setErrorMsg("Please select a date for your appointment");
      return;
    }
    if (!user) {
      setErrorMsg("Please login to book an appointment");
      return;
    }
    setErrorMsg("");
    setIsBooking(true);
    try {
      // ── Step 1: Patient ka naam aur image Firestore se lo ──
      let patientName = "Anonymous Patient";
      let patientImage = defaultPatientAvatar(user.uid);

      const patientDoc = await getDoc(doc(db, "PatientProfile", user.uid));
      if (patientDoc.exists()) {
        const data = patientDoc.data();
        patientName = data.name || patientName;
        const avatar = data.avatar || "";
        patientImage = isRemoteImageUri(avatar)
          ? avatar
          : defaultPatientAvatar(user.uid);
      } else {
        const signupDoc = await getDoc(doc(db, "patients", user.uid));
        if (signupDoc.exists()) {
          patientName = signupDoc.data().name || patientName;
        }
      }

      // ── Step 2: Appointment directly Firestore mein save karo ──
      await addDoc(collection(db, "AppointmentfromDoctor"), {
        doctorId: doctor.id,
        doctorName: doctor.name,
        doctorSpecialty: doctor.specialty,
        doctorImage: doctor.image,
        patientId: user.uid,
        patientName,
        patientImage,
        date: selected,
        time: selectedTime,
        reason,
        type: appointmentType,
        status: "Pending",
        createdAt: serverTimestamp(),
      });

      // ── Step 3: Doctor ka FCM token Firestore se lo ──
      const doctorDoc = await getDoc(doc(db, "doctors", doctor.id));
      if (doctorDoc.exists()) {
        const doctorData = doctorDoc.data();
        const fcmTokens: string[] = doctorData?.fcmTokens ?? [];

        // ── Step 4: Cloud Function ke zariye push bhejo ──
        for (const token of fcmTokens) {
          await sendDirectPush({
            token,
            title: "New Appointment Booked",
            body: `${patientName} ne ${selected} ko ${selectedTime} ka appointment book kiya`,
            extra: {
              route: "appointment-queue",
              doctorId: doctor.id,
            },
          });
        }
      }

      // ── Step 5: Doctor ke liye in-app notification save karo ──
      await setDoc(doc(db, "notifications", `appt-${Date.now()}`), {
        doctorId: doctor.id,
        type: "new-appointment",
        title: "New Appointment Booked",
        message: `${patientName} booked an appointment on ${selected} at ${selectedTime}`,
        status: "unread",
        patientId: user.uid,
        patientName,
        appointmentDate: selected,
        appointmentTime: selectedTime,
        createdAt: new Date().toISOString(),
      });

      // Directly navigate without success alert popup
      router.replace("/screens/patient/UserDashboard");
    } catch (error: any) {
      setErrorMsg("Booking failed: " + (error.message || "Something went wrong"));
    } finally {
      setIsBooking(false);
    }
  };

  const timeSlots = [
    "09:00 AM",
    "10:30 AM",
    "11:00 AM",
    "01:30 PM",
    "02:00 PM",
    "03:45 PM",
  ];

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#f8fafc" />

      {/* Header with Top Margin */}
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => router.back()}
          style={styles.backBtn}
          activeOpacity={0.7}
        >
          <Ionicons name="chevron-back" size={22} color="#0f172a" />
        </TouchableOpacity>
        <View style={{ flex: 1 }}>
          <Text style={styles.headerTitle}>Book Appointment</Text>
          <Text style={styles.headerSubtitle}>Schedule a consultation with your doctor</Text>
        </View>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 50, paddingTop: 10 }}
      >
        {/* Doctor Info Card */}
        <View style={styles.docCard}>
          {doctor.image ? (
            <Image source={{ uri: doctor.image }} style={styles.avatarImage} />
          ) : (
            <View style={styles.avatarPlaceholder}>
              <Ionicons name="person" size={32} color="#94a3b8" />
            </View>
          )}
          <View style={{ flex: 1 }}>
            <Text style={styles.docName}>{doctor.name}</Text>
            <Text style={styles.docSpec}>{doctor.specialty}</Text>
            <View style={styles.docMetaRow}>
              <View style={styles.ratingBadge}>
                <Ionicons name="star" size={12} color="#f59e0b" />
                <Text style={styles.ratingText}>{doctor.rating}</Text>
              </View>
              <Text style={styles.clinicText} numberOfLines={1}>
                📍 {doctor.hospital || doctor.clinic}
              </Text>
            </View>
          </View>
        </View>

        {/* Validation error message if any */}
        {errorMsg ? (
          <View style={styles.errorBox}>
            <Ionicons name="alert-circle-outline" size={18} color="#ef4444" />
            <Text style={styles.errorText}>{errorMsg}</Text>
          </View>
        ) : null}

        {/* Date Selection */}
        <View style={styles.sectionHeader}>
          <Ionicons name="calendar-outline" size={20} color="#2563eb" />
          <Text style={styles.sectionTitle}>Select Date</Text>
        </View>
        <View style={styles.calendarContainer}>
          <Calendar
            onDayPress={(day: any) => {
              setSelected(day.dateString);
              setErrorMsg("");
            }}
            markedDates={{
              [selected]: {
                selected: true,
                disableTouchEvent: true,
                selectedColor: "#2563eb",
              },
            }}
            theme={{
              backgroundColor: "#ffffff",
              calendarBackground: "#ffffff",
              todayTextColor: "#2563eb",
              selectedDayBackgroundColor: "#2563eb",
              selectedDayTextColor: "#ffffff",
              arrowColor: "#2563eb",
              textMonthFontWeight: "700",
              textDayHeaderFontWeight: "600",
              monthTextColor: "#0f172a",
            }}
            style={styles.calendar}
          />
        </View>

        {/* Time Selection */}
        <View style={styles.sectionHeader}>
          <Ionicons name="time-outline" size={20} color="#2563eb" />
          <Text style={styles.sectionTitle}>Available Time Slots</Text>
        </View>
        <View style={styles.timeGrid}>
          {timeSlots.map((time) => {
            const isSelected = selectedTime === time;
            return (
              <TouchableOpacity
                key={time}
                onPress={() => setSelectedTime(time)}
                activeOpacity={0.7}
                style={[
                  styles.timeBtn,
                  isSelected && styles.selectedTime,
                ]}
              >
                <Ionicons
                  name="alarm-outline"
                  size={15}
                  color={isSelected ? "#ffffff" : "#64748b"}
                  style={{ marginRight: 4 }}
                />
                <Text
                  style={[
                    styles.timeText,
                    isSelected && styles.selectedTimeText,
                  ]}
                >
                  {time}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* Appointment Type */}
        <View style={styles.sectionHeader}>
          <Ionicons name="options-outline" size={20} color="#2563eb" />
          <Text style={styles.sectionTitle}>Appointment Mode</Text>
        </View>
        <View style={styles.typeContainer}>
          <TouchableOpacity
            onPress={() => setAppointmentType("In-Clinic")}
            activeOpacity={0.7}
            style={[
              styles.typeCard,
              appointmentType === "In-Clinic" && styles.selectedTypeCard,
            ]}
          >
            <View style={[styles.typeIconBg, appointmentType === "In-Clinic" && styles.selectedTypeIconBg]}>
              <Ionicons
                name="medical"
                size={20}
                color={appointmentType === "In-Clinic" ? "#ffffff" : "#2563eb"}
              />
            </View>
            <Text style={[styles.typeText, appointmentType === "In-Clinic" && styles.selectedTypeText]}>
              In-Clinic
            </Text>
            <Text style={[styles.typeSubtext, appointmentType === "In-Clinic" && styles.selectedTypeSubtext]}>
              Visit center in person
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => setAppointmentType("Remote")}
            activeOpacity={0.7}
            style={[
              styles.typeCard,
              appointmentType === "Remote" && styles.selectedTypeCard,
            ]}
          >
            <View style={[styles.typeIconBg, appointmentType === "Remote" && styles.selectedTypeIconBg]}>
              <Ionicons
                name="videocam"
                size={20}
                color={appointmentType === "Remote" ? "#ffffff" : "#2563eb"}
              />
            </View>
            <Text style={[styles.typeText, appointmentType === "Remote" && styles.selectedTypeText]}>
              Telehealth
            </Text>
            <Text style={[styles.typeSubtext, appointmentType === "Remote" && styles.selectedTypeSubtext]}>
              Online video consultation
            </Text>
          </TouchableOpacity>
        </View>

        {/* Reason */}
        <View style={styles.sectionHeader}>
          <Ionicons name="document-text-outline" size={20} color="#2563eb" />
          <Text style={styles.sectionTitle}>Reason for Visit</Text>
        </View>
        <TextInput
          style={styles.input}
          placeholder="Briefly explain your symptoms or purpose of visit..."
          placeholderTextColor="#94a3b8"
          multiline
          textAlignVertical="top"
          value={reason}
          onChangeText={setReason}
        />

        {/* Confirm Button */}
        <TouchableOpacity
          style={[styles.confirmBtn, isBooking && styles.confirmBtnDisabled]}
          activeOpacity={0.8}
          onPress={handleConfirmBooking}
          disabled={isBooking}
        >
          {isBooking ? (
            <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
              <ActivityIndicator size="small" color="#ffffff" />
              <Text style={styles.confirmText}>Booking Appointment...</Text>
            </View>
          ) : (
            <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
              <Text style={styles.confirmText}>Confirm Booking</Text>
              <Ionicons name="arrow-forward" size={18} color="#ffffff" />
            </View>
          )}
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#f8fafc",
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingTop: Platform.OS === "android" ? (StatusBar.currentHeight || 24) + 12 : 16,
    paddingBottom: 16,
    backgroundColor: "#ffffff",
    borderBottomWidth: 1,
    borderBottomColor: "#f1f5f9",
    shadowColor: "#0f172a",
    shadowOpacity: 0.03,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 3 },
    elevation: 2,
  },
  backBtn: {
    backgroundColor: "#f1f5f9",
    padding: 10,
    borderRadius: 14,
    marginRight: 14,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: "800",
    color: "#0f172a",
  },
  headerSubtitle: {
    fontSize: 13,
    color: "#64748b",
    marginTop: 2,
  },
  docCard: {
    flexDirection: "row",
    marginHorizontal: 20,
    marginTop: 10,
    marginBottom: 20,
    padding: 16,
    backgroundColor: "#ffffff",
    borderRadius: 20,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#e2e8f0",
    shadowColor: "#2563eb",
    shadowOpacity: 0.06,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 3,
  },
  avatarPlaceholder: {
    width: 68,
    height: 68,
    borderRadius: 20,
    backgroundColor: "#f1f5f9",
    marginRight: 14,
    justifyContent: "center",
    alignItems: "center",
  },
  avatarImage: {
    width: 68,
    height: 68,
    borderRadius: 20,
    marginRight: 14,
  },
  docName: {
    fontSize: 18,
    fontWeight: "700",
    color: "#0f172a",
  },
  docSpec: {
    fontSize: 14,
    color: "#2563eb",
    fontWeight: "600",
    marginTop: 2,
    marginBottom: 6,
  },
  docMetaRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  ratingBadge: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#fef3c7",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  ratingText: {
    fontSize: 12,
    marginLeft: 3,
    color: "#b45309",
    fontWeight: "700",
  },
  clinicText: {
    fontSize: 12,
    color: "#64748b",
    flex: 1,
  },
  errorBox: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#fef2f2",
    borderWidth: 1,
    borderColor: "#fecaca",
    marginHorizontal: 20,
    marginBottom: 16,
    padding: 12,
    borderRadius: 14,
    gap: 8,
  },
  errorText: {
    color: "#dc2626",
    fontSize: 13,
    fontWeight: "600",
    flex: 1,
  },
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginHorizontal: 20,
    marginTop: 14,
    marginBottom: 10,
    gap: 8,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: "#0f172a",
  },
  calendarContainer: {
    marginHorizontal: 20,
    marginBottom: 12,
    borderRadius: 20,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: "#e2e8f0",
    backgroundColor: "#ffffff",
    shadowColor: "#0f172a",
    shadowOpacity: 0.04,
    shadowRadius: 8,
    elevation: 2,
  },
  calendar: {
    borderRadius: 20,
    paddingBottom: 6,
  },
  timeGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    marginHorizontal: 16,
    marginBottom: 12,
  },
  timeBtn: {
    width: "30%",
    flexDirection: "row",
    paddingVertical: 12,
    borderRadius: 14,
    backgroundColor: "#ffffff",
    borderWidth: 1,
    borderColor: "#e2e8f0",
    alignItems: "center",
    justifyContent: "center",
    margin: "1.66%",
    shadowColor: "#0f172a",
    shadowOpacity: 0.02,
    shadowRadius: 4,
    elevation: 1,
  },
  selectedTime: {
    backgroundColor: "#2563eb",
    borderColor: "#2563eb",
    shadowColor: "#2563eb",
    shadowOpacity: 0.25,
    shadowRadius: 6,
    elevation: 3,
  },
  timeText: {
    fontSize: 13,
    fontWeight: "600",
    color: "#475569",
  },
  selectedTimeText: {
    color: "#ffffff",
    fontWeight: "700",
  },
  typeContainer: {
    flexDirection: "row",
    marginHorizontal: 20,
    gap: 12,
    marginBottom: 12,
  },
  typeCard: {
    flex: 1,
    padding: 14,
    borderRadius: 16,
    backgroundColor: "#ffffff",
    borderWidth: 1,
    borderColor: "#e2e8f0",
    alignItems: "flex-start",
  },
  selectedTypeCard: {
    backgroundColor: "#2563eb",
    borderColor: "#2563eb",
    shadowColor: "#2563eb",
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 3,
  },
  typeIconBg: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: "#eff6ff",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 8,
  },
  selectedTypeIconBg: {
    backgroundColor: "rgba(255, 255, 255, 0.2)",
  },
  typeText: {
    fontSize: 14,
    fontWeight: "700",
    color: "#0f172a",
  },
  selectedTypeText: {
    color: "#ffffff",
  },
  typeSubtext: {
    fontSize: 11,
    color: "#64748b",
    marginTop: 2,
  },
  selectedTypeSubtext: {
    color: "rgba(255, 255, 255, 0.8)",
  },
  input: {
    marginHorizontal: 20,
    backgroundColor: "#ffffff",
    minHeight: 100,
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: "#e2e8f0",
    fontSize: 14,
    color: "#0f172a",
    marginBottom: 20,
  },
  confirmBtn: {
    marginHorizontal: 20,
    marginTop: 6,
    backgroundColor: "#2563eb",
    paddingVertical: 16,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#2563eb",
    shadowOpacity: 0.3,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 4,
  },
  confirmBtnDisabled: {
    backgroundColor: "#93c5fd",
  },
  confirmText: {
    color: "#ffffff",
    fontWeight: "700",
    fontSize: 16,
  },
});

export default BookingAppointment;

