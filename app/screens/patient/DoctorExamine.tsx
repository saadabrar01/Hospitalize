import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";
import React from "react";
import {
  Image,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

const DoctorExamine = () => {
  const router = useRouter();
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

  const doctor = {
    id: params.id?.toString() || "1",
    name: params.name?.toString() || "Dr. Sarah Johnson",
    specialty: params.specialty?.toString() || "Cardiologist",
    category: params.category?.toString() || "Heart",
    clinic: params.clinic?.toString() || "City Heart Center",
    rating: params.rating?.toString() || "4.9",
    time: params.time?.toString() || "Next: Mon, 10:00 AM",
    image:
      params.image?.toString() ||
      "https://images.unsplash.com/photo-1559839734-2b71ea197ec2?w=500",
    bio:
      params.bio?.toString() ||
      "Dr. Sarah Johnson is a board-certified cardiologist with over a decade of clinical experience in treating complex cardiovascular conditions.",
    experience: params.experience?.toString() || "10+ years",
    hospital: params.hospital?.toString() || "City General Hospital",
    address: params.address?.toString() || "North Medical District, NY",
    patients: params.patients?.toString() || "2K+",
    awards: params.awards?.toString() || "15+",
    availability: params.availability?.toString() || "98%",
  };

  return (
    <ScrollView style={styles.container}>
      {/* Header Image */}
      <Image source={{ uri: doctor.image }} style={styles.headerImage} />

      {/* Back Button */}
      <TouchableOpacity
        style={styles.backBtn}
        onPress={() => router.back()} // Fixed navigation
      >
        <Ionicons name="arrow-back" size={24} color="#000" />
      </TouchableOpacity>

      {/* Main Info */}
      <View style={styles.content}>
        <Text style={styles.docName}>{doctor.name}</Text>
        <Text style={styles.specialty}>{doctor.specialty}</Text>

        {/* Stats Row */}
        <View style={styles.statsContainer}>
          {/* Patients Card */}
          <View style={[styles.statBox, styles.statBoxBlue]}>
            <View style={styles.statIconCircle}>
              <Ionicons name="people" size={22} color="#2c7bf5" />
            </View>
            <Text style={styles.statVal}>{doctor.patients}</Text>
            <Text style={styles.statLabel}>Patients</Text>
          </View>

          {/* Availability Card */}
          <View style={[styles.statBox, styles.statBoxGreen]}>
            <View style={[styles.statIconCircle, styles.statIconCircleGreen]}>
              <MaterialCommunityIcons name="calendar-check" size={22} color="#10b981" />
            </View>
            <Text style={[styles.statVal, styles.statValGreen]}>{doctor.availability}</Text>
            <Text style={styles.statLabel}>Availability</Text>
          </View>
        </View>

        {/* Bio Section */}
        <Text style={styles.sectionTitle}>About Professional Bio</Text>
        <Text style={styles.bio}>{doctor.bio}</Text>

        {/* Hospital Section */}
        <Text style={styles.sectionTitle}>Working Hospital</Text>
        <View style={styles.hospitalCard}>
          <Text style={{ fontWeight: "600" }}>{doctor.hospital}</Text>
          <Text style={{ color: "#667085" }}>{doctor.address}</Text>
        </View>

        {/* Awards Section — only shown if value is not null/NULL/empty */}
        {doctor.awards &&
          doctor.awards.toLowerCase() !== "null" &&
          doctor.awards !== "0" && (
            <>
              <Text style={styles.sectionTitle}>Awards</Text>
              <View style={styles.hospitalCard}>
                <View style={styles.awardsRow}>
                  <Ionicons name="trophy" size={20} color="#f59e0b" />
                  <Text style={styles.awardsText}>{doctor.awards}</Text>
                </View>
              </View>
            </>
          )}

        {/* Footer Buttons */}
        <View style={styles.buttonContainer}>
          {/* <TouchableOpacity style={styles.msgBtn}>
            <Ionicons name="chatbubble-outline" size={20} color="#2c7bf5" />
          </TouchableOpacity> */}
          <TouchableOpacity
            onPress={() =>
              router.push({
                pathname: "/screens/patient/BookingAppointment",
                params: {
                  id: doctor.id,
                  name: doctor.name,
                  specialty: doctor.specialty,
                  category: doctor.category,
                  clinic: doctor.clinic,
                  rating: doctor.rating,
                  time: doctor.time,
                  image: doctor.image,
                  bio: doctor.bio,
                  experience: doctor.experience,
                  hospital: doctor.hospital,
                  address: doctor.address,
                  patients: doctor.patients,
                  awards: doctor.awards,
                  availability: doctor.availability,
                },
              })
            }
            style={styles.bookBtn}
          >
            <Text style={styles.bookText}>Book Appointment</Text>
          </TouchableOpacity>
        </View>
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#f8fbff" },
  headerImage: { width: "100%", height: 350 },
  backBtn: {
    position: "absolute",
    top: 45,
    left: 20,
    backgroundColor: "#fff",
    padding: 10,
    borderRadius: 20,
  },
  content: {
    padding: 20,
    marginTop: -30,
    backgroundColor: "#f8fbff",
    borderTopLeftRadius: 30,
    borderTopRightRadius: 30,
  },
  docName: { fontSize: 24, fontWeight: "800", color: "#0a1931" },
  specialty: { fontSize: 16, color: "#667085", marginBottom: 15 },
  statsContainer: {
    flexDirection: "row",
    gap: 14,
    marginBottom: 24,
  },
  statBox: {
    flex: 1,
    alignItems: "center",
    backgroundColor: "#eef4ff",
    paddingVertical: 22,
    paddingHorizontal: 10,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "#dbeafe",
    shadowColor: "#2c7bf5",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 10,
    elevation: 3,
  },
  statBoxBlue: {
    backgroundColor: "#eef4ff",
    borderColor: "#dbeafe",
  },
  statBoxGreen: {
    backgroundColor: "#ecfdf5",
    borderColor: "#d1fae5",
    shadowColor: "#10b981",
  },
  statIconCircle: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: "#dbeafe",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 10,
  },
  statIconCircleGreen: {
    backgroundColor: "#d1fae5",
  },
  statVal: {
    fontWeight: "800",
    fontSize: 22,
    color: "#2c7bf5",
    marginBottom: 2,
  },
  statValGreen: {
    color: "#10b981",
  },
  statLabel: { fontSize: 12, fontWeight: "600", color: "#667085" },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "700",
    marginBottom: 10,
    color: "#0a1931",
  },
  bio: { color: "#475467", lineHeight: 22, marginBottom: 20 },
  hospitalCard: {
    backgroundColor: "#fff",
    padding: 15,
    borderRadius: 12,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: "#eaecf0",
  },
  awardsRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  awardsText: {
    fontSize: 15,
    fontWeight: "700",
    color: "#0a1931",
  },
  buttonContainer: { flexDirection: "row", gap: 10, marginBottom: 40 },
  msgBtn: {
    padding: 15,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#2c7bf5",
  },
  bookBtn: {
    flex: 1,
    backgroundColor: "#2c7bf5",
    padding: 15,
    borderRadius: 12,
    alignItems: "center",
  },
  bookText: { color: "#fff", fontWeight: "700" },
});

export default DoctorExamine;
