import { Ionicons } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";
import React, { useState } from "react";
import {
  Image,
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
import { doc, getDoc } from "firebase/firestore";
import { db } from "../../../firebaseConfig";
import {
  defaultPatientAvatar,
  isRemoteImageUri,
} from "../../../utils/imageUpload";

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
      alert("Please select a date");
      return;
    }
    if (!user) {
      alert("Please login to book an appointment");
      return;
    }
    setIsBooking(true);
    try {
      let patientName = "Anonymous Patient";
      let patientImage = defaultPatientAvatar(user.uid);

      if (user?.uid) {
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
      }

      const apiUrl = process.env.EXPO_PUBLIC_API_URL?.replace(/\/$/, "");
      if (!apiUrl) {
        throw new Error(
          "EXPO_PUBLIC_API_URL is missing. Add your computer's LAN IP to .env and restart Expo.",
        );
      }

      const appointmentData = {
        doctorId: doctor.id,
        doctorName: doctor.name,
        doctorSpecialty: doctor.specialty,
        doctorImage: doctor.image,
        patientId: user.uid,
        patientName: patientName,
        patientImage: patientImage,
        date: selected,
        time: selectedTime,
        reason: reason,
        type: appointmentType,
        status: "Pending",
      };

      const idToken = await user.getIdToken();
      const response = await fetch(`${apiUrl}/book-appointment`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${idToken}`,
        },
        body: JSON.stringify(appointmentData),
      });
      const result = await response.json().catch(() => null);
      if (!response.ok) {
        throw new Error(result?.detail || "Could not book the appointment.");
      }

      alert("Appointment Booked Successfully!");
      router.replace("/screens/patient/UserDashboard");
    } catch (error: any) {
      alert("Booking failed: " + error.message);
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
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 40 }}
      >
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity
            onPress={() => router.back()}
            style={styles.backBtn}
          >
            <Ionicons name="chevron-back" size={24} color="#0a1931" />
          </TouchableOpacity>
          <View style={{ flex: 1 }}>
            <Text style={styles.headerTitle}>Book Appointment</Text>
            <Text style={styles.headerSubtitle}>Choose a date and time</Text>
          </View>
        </View>

        {/* Doctor Info Card */}
        <View style={styles.docCard}>
          {doctor.image ? (
            <Image source={{ uri: doctor.image }} style={styles.avatarImage} />
          ) : (
            <View style={styles.avatarPlaceholder} />
          )}
          <View style={{ flex: 1 }}>
            <Text style={styles.docName}>{doctor.name}</Text>
            <Text style={styles.docSpec}>{doctor.specialty}</Text>
            <View style={styles.ratingBadge}>
              <Ionicons name="star" size={12} color="#f59e0b" />
              <Text style={styles.ratingText}>
                {doctor.rating} • {doctor.clinic}
              </Text>
            </View>
          </View>
        </View>

        {/* Date Selection */}
        <Text style={styles.sectionTitle}>Select Date</Text>
        <Calendar
          onDayPress={(day: any) => setSelected(day.dateString)}
          markedDates={{
            [selected]: {
              selected: true,
              disableTouchEvent: true,
              selectedColor: "#2c7bf5",
            },
          }}
          theme={{
            todayTextColor: "#2c7bf5",
            selectedDayBackgroundColor: "#2c7bf5",
            selectedDayTextColor: "#ffffff",
            arrowColor: "#2c7bf5",
            textMonthFontWeight: "bold",
          }}
          style={styles.calendar}
        />

        {/* Time Selection */}
        <Text style={styles.sectionTitle}>Available Time Slots</Text>
        <View style={styles.timeGrid}>
          {timeSlots.map((time) => (
            <TouchableOpacity
              key={time}
              onPress={() => setSelectedTime(time)}
              style={[
                styles.timeBtn,
                selectedTime === time && styles.selectedTime,
              ]}
            >
              <Text
                style={[
                  styles.timeText,
                  selectedTime === time && styles.selectedTimeText,
                ]}
              >
                {time}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Appointment Type */}
        <Text style={styles.sectionTitle}>Appointment Type</Text>
        <View style={{ flexDirection: "row", marginHorizontal: 20, gap: 12, marginBottom: 15 }}>
          <TouchableOpacity
            onPress={() => setAppointmentType("In-Clinic")}
            style={{
              flex: 1,
              paddingVertical: 12,
              borderRadius: 12,
              backgroundColor: appointmentType === "In-Clinic" ? "#2c7bf5" : "#fff",
              borderWidth: 1,
              borderColor: "#e6edf7",
              alignItems: "center",
            }}
          >
            <Text style={{ fontWeight: "600", color: appointmentType === "In-Clinic" ? "#fff" : "#475467" }}>
              In-Clinic
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => setAppointmentType("Remote")}
            style={{
              flex: 1,
              paddingVertical: 12,
              borderRadius: 12,
              backgroundColor: appointmentType === "Remote" ? "#2c7bf5" : "#fff",
              borderWidth: 1,
              borderColor: "#e6edf7",
              alignItems: "center",
            }}
          >
            <Text style={{ fontWeight: "600", color: appointmentType === "Remote" ? "#fff" : "#475467" }}>
              Remote (Telehealth)
            </Text>
          </TouchableOpacity>
        </View>

        {/* Reason */}
        <Text style={styles.sectionTitle}>Reason for Visit</Text>
        <TextInput
          style={styles.input}
          placeholder="Briefly explain your symptoms..."
          placeholderTextColor="#a0a0a0"
          multiline
          textAlignVertical="top"
          value={reason}
          onChangeText={setReason}
        />

        {/* Confirm Button */}
        <TouchableOpacity 
          style={styles.confirmBtn} 
          activeOpacity={0.8} 
          onPress={handleConfirmBooking}
          disabled={isBooking}
        >
          <Text style={styles.confirmText}>
            {isBooking ? "Confirming..." : "Confirm Booking"}
          </Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#f4f8ff" },
  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 10,
  },
  backBtn: {
    backgroundColor: "#fff",
    padding: 8,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#e5ecf7",
    marginRight: 12,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: "800",
    color: "#0a1931",
  },
  headerSubtitle: {
    fontSize: 13,
    color: "#667085",
    marginTop: 2,
  },
  docCard: {
    flexDirection: "row",
    marginHorizontal: 20,
    marginBottom: 25,
    padding: 16,
    backgroundColor: "#fff",
    borderRadius: 20,
    alignItems: "center",
    shadowColor: "#2c7bf5",
    shadowOpacity: 0.08,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 3,
  },
  avatarPlaceholder: {
    width: 65,
    height: 65,
    borderRadius: 20,
    backgroundColor: "#eef2f6",
    marginRight: 15,
  },
  avatarImage: {
    width: 65,
    height: 65,
    borderRadius: 20,
    marginRight: 15,
  },
  docName: { fontSize: 18, fontWeight: "bold", color: "#0a1931" },
  docSpec: { color: "#667085", marginTop: 4, marginBottom: 6 },
  ratingBadge: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#fffbeb",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    alignSelf: "flex-start",
  },
  ratingText: {
    fontSize: 12,
    marginLeft: 4,
    color: "#92400e",
    fontWeight: "600",
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: "700",
    marginHorizontal: 20,
    marginBottom: 12,
    marginTop: 6,
    color: "#1a1c1e",
  },
  calendar: {
    marginHorizontal: 20,
    borderRadius: 20,
    paddingBottom: 10,
    borderWidth: 1,
    borderColor: "#e8eef8",
    backgroundColor: "#fff",
  },
  timeGrid: { flexDirection: "row", flexWrap: "wrap", marginHorizontal: 16 },
  timeBtn: {
    width: "29%",
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: "#e6edf7",
    alignItems: "center",
    margin: 6,
  },
  selectedTime: { backgroundColor: "#2c7bf5", borderColor: "#2c7bf5" },
  timeText: { fontWeight: "600", color: "#475467" },
  selectedTimeText: { color: "#fff" },
  input: {
    marginHorizontal: 20,
    backgroundColor: "#fff",
    height: 110,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: "#e6edf7",
    marginTop: 5,
  },
  confirmBtn: {
    margin: 20,
    backgroundColor: "#2c7bf5",
    paddingVertical: 18,
    borderRadius: 16,
    alignItems: "center",
    shadowColor: "#2c7bf5",
    shadowOpacity: 0.25,
    shadowRadius: 10,
    elevation: 5,
  },
  confirmText: { color: "#fff", fontWeight: "bold", fontSize: 16 },
});

export default BookingAppointment;
