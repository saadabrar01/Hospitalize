import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { getAuth } from "firebase/auth";
import { doc, getDoc, collection, getDocs, query, where, onSnapshot } from "firebase/firestore";
import React, { useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Image,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { db } from "../../../firebaseConfig";

const defaultAvatar = "https://i.pravatar.cc/150?u=alex";

const UserDashboard = () => {
  const router = useRouter();
  const auth = getAuth();
  const user = auth.currentUser;

  const [profileName, setProfileName] = useState("Patient");
  const [profileAvatar, setProfileAvatar] = useState(defaultAvatar);
  const [unreadCount, setUnreadCount] = useState(0);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string | null>("General");
  const [dbDoctors, setDbDoctors] = useState<any[]>([]);
  const [loadingDoctors, setLoadingDoctors] = useState(true);

  // Load patient profile
  useEffect(() => {
    if (!user?.uid) return;

    const unsubscribe = onSnapshot(
      doc(db, "PatientProfile", user.uid),
      async (profileDoc) => {
        try {
          if (profileDoc.exists()) {
            const data = profileDoc.data();
            setProfileName(data.name?.split(" ")[0] || "Patient");
            setProfileAvatar(data.avatar || defaultAvatar);
            return;
          }

          const signupDoc = await getDoc(doc(db, "patients", user.uid));
          if (signupDoc.exists()) {
            const data = signupDoc.data();
            setProfileName(data.name?.split(" ")[0] || "Patient");
          }
        } catch (error) {
          console.log("Failed to load profile", error);
        }
      },
    );

    return unsubscribe;
  }, [user?.uid]);

  // Real-time unread notifications count listener
  useEffect(() => {
    if (!user?.uid) return;
    const q = query(
      collection(db, "notifications"),
      where("patientId", "==", user.uid),
      where("status", "==", "unread")
    );
    const unsubscribe = onSnapshot(q, (snapshot) => {
      setUnreadCount(snapshot.size);
    });
    return () => unsubscribe();
  }, [user?.uid]);

  // Load real doctors from Firebase only — no dummy/hardcoded data
  useEffect(() => {
    setLoadingDoctors(true);
    const unsubscribe = onSnapshot(collection(db, "DoctorProfile"), async (profilesSnap) => {
      try {
        const doctorsSnap = await getDocs(collection(db, "doctors"));

        const profilesMap = new Map();
        profilesSnap.forEach(d => {
          profilesMap.set(d.id, d.data());
        });

        const list: any[] = [];
        doctorsSnap.forEach(d => {
          const docData = d.data();
          const profileData = profilesMap.get(d.id) || {};

          list.push({
            id: d.id,
            name: profileData.name || docData.name || "",
            specialty: profileData.specialty || docData.specialty || "",
            category: profileData.category || docData.category || "General",
            clinic: profileData.hospital || docData.hospital || "",
            rating: profileData.rating || docData.rating || "",
            time: "Available Today",
            image: profileData.image || docData.image || "",
            bio: profileData.bio || docData.bio || "",
            experience: profileData.experience || docData.experience || "",
            hospital: profileData.hospital || docData.hospital || "",
            address: profileData.address || docData.address || "",
            patients: profileData.patients || docData.patients || "0",
            awards: profileData.awards || docData.awards || "0",
            availability: profileData.availability || docData.availability || "",
          });
        });

        setDbDoctors(list);
      } catch (err) {
        console.log("Failed to fetch doctors", err);
      } finally {
        setLoadingDoctors(false);
      }
    });

    return unsubscribe;
  }, []);

  const categories = [
    { id: "General", name: "General", icon: "stethoscope" },
    { id: "Skin", name: "Skin", icon: "flask-outline" },
    { id: "Eye", name: "Eye", icon: "eye-outline" },
    { id: "Heart", name: "Heart", icon: "heart-pulse" },
  ];

  const handleDoctorPress = (doctor: any) => {
    router.push({
      pathname: "/screens/patient/DoctorExamine",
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
    });
  };

  const filteredDoctors = useMemo(() => {
    return dbDoctors.filter((doctor) => {
      const matchesSearch =
        `${doctor.name} ${doctor.specialty} ${doctor.clinic}`
          .toLowerCase()
          .includes(searchTerm.toLowerCase());
      const matchesCategory =
        !selectedCategory ||
        selectedCategory === "General" ||
        doctor.category === selectedCategory;
      return matchesSearch && matchesCategory;
    });
  }, [searchTerm, selectedCategory, dbDoctors]);

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 20 }}
      >
        {/* Header */}
        <View style={styles.header}>
          <View style={{ flex: 1 }}>
            <Text style={styles.headerTitle}>MedPulse</Text>
            <Text style={styles.welcomeText}>Hello, {profileName} 👋</Text>
          </View>
          <TouchableOpacity
            style={styles.notificationBtn}
            onPress={() => router.push("/screens/patient/NotificationsScreen")}
          >
            <Ionicons name="notifications-outline" size={22} color="#0a1931" />
            {unreadCount > 0 && <View style={styles.badgeDot} />}
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => router.push("/screens/patient/PatientProfileScreen")}
          >
            <Image source={{ uri: profileAvatar }} style={styles.avatar} />
          </TouchableOpacity>
        </View>

        {/* Search Bar */}
        <View style={styles.searchContainer}>
          <Ionicons name="search" size={20} color="#98a2b3" />
          <TextInput
            placeholder="Search doctors, specialties..."
            style={styles.searchInput}
            placeholderTextColor="#98a2b3"
            value={searchTerm}
            onChangeText={setSearchTerm}
          />
          <View style={styles.filterBtn}>
            <Ionicons name="options" size={18} color="#fff" />
          </View>
        </View>

        {/* Categories */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Explore Categories</Text>
        </View>
        <View style={styles.categoriesContainer}>
          {categories.map((cat) => {
            const isActive = selectedCategory === cat.id;
            return (
              <TouchableOpacity
                key={cat.id}
                style={styles.catItem}
                onPress={() => setSelectedCategory(cat.id)}
              >
                <View style={[styles.catIcon, isActive && styles.catIconActive]}>
                  <MaterialCommunityIcons
                    name={cat.icon as any}
                    size={26}
                    color={isActive ? "#fff" : "#2c7bf5"}
                  />
                </View>
                <Text style={[styles.catName, isActive && styles.catNameActive]}>
                  {cat.name}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* Recommended Doctors — Real Firebase data only */}
        <Text style={styles.sectionTitle}>Recommended Doctors</Text>

        {loadingDoctors ? (
          <View style={styles.emptyState}>
            <ActivityIndicator size="large" color="#2c7bf5" />
            <Text style={styles.emptyText}>Loading doctors...</Text>
          </View>
        ) : filteredDoctors.length === 0 ? (
          <View style={styles.emptyState}>
            <Ionicons name="search-outline" size={48} color="#c9d4e8" />
            <Text style={styles.emptyText}>No doctors found</Text>
            <Text style={styles.emptySubText}>
              {searchTerm
                ? "Try a different search term"
                : "No doctors registered yet"}
            </Text>
          </View>
        ) : (
          filteredDoctors.map((doc) => (
            <TouchableOpacity
              key={doc.id}
              style={styles.doctorCard}
              onPress={() => handleDoctorPress(doc)}
            >
              {doc.image ? (
                <Image source={{ uri: doc.image }} style={styles.docImage} />
              ) : (
                <View style={[styles.docImage, styles.docImagePlaceholder]}>
                  <Ionicons name="person" size={30} color="#98a2b3" />
                </View>
              )}
              <View style={styles.docInfo}>
                <Text style={styles.docName}>{doc.name}</Text>
                <Text style={styles.docSpec}>
                  {doc.specialty}{doc.clinic ? ` • ${doc.clinic}` : ""}
                </Text>
                <View style={styles.docFooter}>
                  <View style={styles.badge}>
                    <Text style={styles.badgeText}>{doc.time}</Text>
                  </View>
                </View>
              </View>
              {doc.rating ? (
                <View style={styles.ratingBox}>
                  <Ionicons name="star" size={12} color="#f59e0b" />
                  <Text style={styles.ratingText}> {doc.rating}</Text>
                </View>
              ) : null}
            </TouchableOpacity>
          ))
        )}
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#f8fbff", paddingHorizontal: 20 },
  header: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 50,
    marginBottom: 25,
  },
  headerTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: "#2c7bf5",
    letterSpacing: 1,
  },
  welcomeText: { fontSize: 26, fontWeight: "900", color: "#0a1931" },
  avatar: { width: 45, height: 45, borderRadius: 15, marginLeft: 15 },
  notificationBtn: {
    padding: 10,
    backgroundColor: "#fff",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#eaecf0",
    position: "relative",
  },
  badgeDot: {
    position: "absolute",
    top: 6,
    right: 6,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: "#ef4444",
  },
  searchContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#fff",
    padding: 5,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "#eaecf0",
    paddingLeft: 15,
    marginBottom: 30,
  },
  searchInput: {
    flex: 1,
    marginHorizontal: 10,
    fontSize: 15,
    paddingVertical: 12,
  },
  filterBtn: { backgroundColor: "#2c7bf5", padding: 12, borderRadius: 12 },
  sectionHeader: { marginBottom: 15 },
  sectionTitle: {
    fontSize: 19,
    fontWeight: "800",
    color: "#0a1931",
    marginBottom: 15,
  },
  categoriesContainer: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 35,
  },
  catItem: { alignItems: "center", flex: 1 },
  catIcon: {
    backgroundColor: "#fff",
    padding: 18,
    borderRadius: 20,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: "#eef6ff",
    elevation: 2,
  },
  catIconActive: { backgroundColor: "#2c7bf5" },
  catName: { fontSize: 12, fontWeight: "600", color: "#475467" },
  catNameActive: { color: "#2c7bf5", fontWeight: "700" },
  doctorCard: {
    flexDirection: "row",
    backgroundColor: "#fff",
    padding: 15,
    borderRadius: 20,
    marginBottom: 15,
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 3,
  },
  docImage: { width: 75, height: 75, borderRadius: 18 },
  docImagePlaceholder: {
    backgroundColor: "#f0f4ff",
    alignItems: "center",
    justifyContent: "center",
  },
  docInfo: { flex: 1, marginLeft: 15 },
  docName: { fontSize: 16, fontWeight: "800", color: "#0a1931" },
  docSpec: { fontSize: 13, color: "#667085", marginTop: 4 },
  docFooter: { flexDirection: "row", alignItems: "center", marginTop: 4 },
  badge: {
    backgroundColor: "#f0f4ff",
    alignSelf: "flex-start",
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
    marginTop: 8,
  },
  badgeText: { fontSize: 11, color: "#2c7bf5", fontWeight: "700" },
  ratingBox: {
    position: "absolute",
    right: 15,
    top: 15,
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#fff8e1",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  ratingText: { fontSize: 12, fontWeight: "700", color: "#b45309" },
  emptyState: {
    alignItems: "center",
    paddingVertical: 40,
    gap: 10,
  },
  emptyText: {
    fontSize: 16,
    fontWeight: "700",
    color: "#667085",
    marginTop: 8,
  },
  emptySubText: {
    fontSize: 13,
    color: "#98a2b3",
  },
});

export default UserDashboard;
