import { Ionicons } from "@expo/vector-icons";
import * as ImagePicker from "expo-image-picker";
import { useRouter } from "expo-router";
import { getAuth } from "firebase/auth";
import { doc, getDoc, setDoc } from "firebase/firestore";
import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Image,
  SafeAreaView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { KeyboardAwareScrollView } from "react-native-keyboard-controller";
import { db } from "../../../firebaseConfig";
import {
  syncDoctorImageInAppointments,
  uploadImageToCloudinary,
} from "../../../utils/imageUpload";

const defaultAvatar = "https://i.pravatar.cc/150?u=doctor";

const DoctorProfileScreen = () => {
  const router = useRouter();
  const auth = getAuth();
  const user = auth.currentUser;

  // Profile states
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [specialty, setSpecialty] = useState("");
  const [hospital, setHospital] = useState("");
  const [experience, setExperience] = useState("");
  const [bio, setBio] = useState("");
  const [qualifications, setQualifications] = useState("");
  const [address, setAddress] = useState("");
  const [patients, setPatients] = useState("");
  const [awards, setAwards] = useState("");
  const [availability, setAvailability] = useState("");
  const [image, setImage] = useState(defaultAvatar);

  const [isEditing, setIsEditing] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    const loadProfile = async () => {
      try {
        if (user?.uid) {
          let profileDoc = await getDoc(doc(db, "DoctorProfile", user.uid));
          let data = null;
          if (profileDoc.exists()) {
            data = profileDoc.data();
          } else {
            const doctorDoc = await getDoc(doc(db, "doctors", user.uid));
            if (doctorDoc.exists()) {
              data = doctorDoc.data();
            }
          }
          if (data) {
            setName(data.name || "");
            setEmail(data.email || "");
            setSpecialty(data.specialty || "");
            setHospital(data.hospital || "");
            setExperience(data.experience || "");
            setBio(data.bio || "");
            setQualifications(data.qualifications || "");
            setAddress(data.address || "");
            setPatients(data.patients || "");
            setAwards(data.awards || "");
            setAvailability(data.availability || "");
            setImage(data.image || defaultAvatar);
          }
        }
      } catch (error) {
        console.log("Profile load failed", error);
      } finally {
        setIsLoading(false);
      }
    };

    loadProfile();
  }, [user?.uid]);

  const handleImageChange = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== "granted") {
      alert("Gallery permission is needed to change your photo.");
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.85,
    });

    if (!result.canceled && result.assets?.[0]) {
      setImage(result.assets[0].uri);
    }
  };

  const handleSave = async () => {
    setIsSaving(true);
    try {
      if (user?.uid) {
        let imageUrl = image;
        const isNewLocalPhoto =
          image &&
          (image.startsWith("file://") ||
            image.startsWith("content://") ||
            image.startsWith("ph://"));

        if (isNewLocalPhoto) {
          imageUrl = await uploadImageToCloudinary(
            image,
            `profile-images/doctors/${user.uid}`,
          );
          setImage(imageUrl);
        }

        await setDoc(doc(db, "DoctorProfile", user.uid), {
          uid: user.uid,
          name,
          email,
          specialty,
          hospital,
          experience,
          bio,
          qualifications,
          address,
          patients,
          awards,
          availability,
          image: imageUrl,
          updatedAt: new Date().toISOString(),
        }, { merge: true });
        await syncDoctorImageInAppointments(user.uid, imageUrl);
        setIsEditing(false);
      }
    } catch (error: any) {
      alert(error.message);
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading) {
    return (
      <SafeAreaView style={styles.loaderContainer}>
        <ActivityIndicator size="large" color="#2c7bf5" />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAwareScrollView
        bottomOffset={24}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
      >
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => router.back()}
          >
            <Ionicons name="arrow-back" size={22} color="#0a1931" />
          </TouchableOpacity>
          <Text style={styles.title}>My Profile</Text>
        </View>

        {/* Profile Card */}
        <View style={styles.profileCard}>
          <Image source={{ uri: image }} style={styles.avatar} />
          {isEditing ? (
            <TouchableOpacity
              style={styles.changeImageBtn}
              onPress={handleImageChange}
            >
              <Text style={styles.changeImageText}>Change Photo</Text>
            </TouchableOpacity>
          ) : null}
          {isEditing ? (
            <TextInput
              value={name}
              onChangeText={setName}
              style={styles.input}
              placeholder="Full Name"
            />
          ) : (
            <Text style={styles.name}>{name}</Text>
          )}
          <Text style={styles.subText}>Doctor • Active Account</Text>
        </View>

        {/* Personal Details */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Personal Details</Text>
          {isEditing ? (
            <>
              <Text style={styles.label}>Name</Text>
              <TextInput
                value={name}
                onChangeText={setName}
                style={styles.input}
              />
              <Text style={styles.label}>Email</Text>
              <TextInput
                value={email}
                onChangeText={setEmail}
                style={styles.input}
              />
            </>
          ) : (
            <>
              <View style={styles.row}>
                <Text style={styles.label}>Name</Text>
                <Text style={styles.value}>{name}</Text>
              </View>
              <View style={styles.row}>
                <Text style={styles.label}>Email</Text>
                <Text style={styles.value}>{email}</Text>
              </View>
            </>
          )}
        </View>

        {/* Professional Details */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Professional Details</Text>
          {isEditing ? (
            <>
              <Text style={styles.label}>Specialty</Text>
              <TextInput
                value={specialty}
                onChangeText={setSpecialty}
                style={styles.input}
              />
              <Text style={styles.label}>Hospital/Clinic</Text>
              <TextInput
                value={hospital}
                onChangeText={setHospital}
                style={styles.input}
              />
              <Text style={styles.label}>Experience</Text>
              <TextInput
                value={experience}
                onChangeText={setExperience}
                style={styles.input}
              />
              <Text style={styles.label}>Qualifications</Text>
              <TextInput
                value={qualifications}
                onChangeText={setQualifications}
                style={styles.input}
              />
              <Text style={styles.label}>Clinic Address</Text>
              <TextInput
                value={address}
                onChangeText={setAddress}
                style={styles.input}
                placeholder="Clinic address"
              />
              <Text style={styles.label}>Patients</Text>
              <TextInput
                value={patients}
                onChangeText={setPatients}
                style={styles.input}
                placeholder="e.g. 2K+"
              />
              <Text style={styles.label}>Awards</Text>
              <TextInput
                value={awards}
                onChangeText={setAwards}
                style={styles.input}
                placeholder="e.g. 15+"
              />
              <Text style={styles.label}>Availability</Text>
              <TextInput
                value={availability}
                onChangeText={setAvailability}
                style={styles.input}
                placeholder="e.g. 98%"
              />
              <Text style={styles.label}>Professional Bio</Text>
              <TextInput
                value={bio}
                onChangeText={setBio}
                style={[styles.input, { height: 100 }]}
                multiline
                textAlignVertical="top"
              />
            </>
          ) : (
            <>
              <View style={styles.badgeRow}>
                <View style={styles.badge}>
                  <Text style={styles.badgeText}>{specialty}</Text>
                </View>
                <View style={styles.badge}>
                  <Text style={styles.badgeText}>{experience}</Text>
                </View>
              </View>
              <View style={styles.row}>
                <Text style={styles.label}>Hospital</Text>
                <Text style={styles.value}>{hospital}</Text>
              </View>
              <View style={styles.row}>
                <Text style={styles.label}>Qualifications</Text>
                <Text style={[styles.value, { textAlign: "right" }]}>
                  {qualifications}
                </Text>
              </View>
              <View style={styles.row}>
                <Text style={styles.label}>Clinic Address</Text>
                <Text style={styles.value}>{address}</Text>
              </View>
              <View style={styles.badgeRow}>
                <View style={styles.badge}>
                  <Text style={styles.badgeText}>{patients || "0"} Patients</Text>
                </View>
                <View style={styles.badge}>
                  <Text style={styles.badgeText}>{awards || "0"} Awards</Text>
                </View>
                <View style={styles.badge}>
                  <Text style={styles.badgeText}>{availability || "0%"} Availability</Text>
                </View>
              </View>
              <Text style={[styles.label, { marginTop: 10 }]}>Bio</Text>
              <Text style={styles.bioText}>{bio}</Text>
            </>
          )}
        </View>

        {/* Action Buttons */}
        <View style={styles.actionRow}>
          <TouchableOpacity
            style={[
              styles.editBtnBottom,
              isEditing && styles.editBtnBottomActive,
            ]}
            onPress={() => {
              if (isEditing) {
                setIsEditing(false);
              } else {
                setIsEditing(true);
              }
            }}
          >
            <Text
              style={[
                styles.editBtnBottomText,
                isEditing && styles.editBtnBottomTextActive,
              ]}
            >
              {isEditing ? "Cancel" : "Edit"}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.logoutBtnBottom}
            onPress={() => router.replace("/screens/PortalSelectionSC")}
          >
            <Ionicons name="log-out-outline" size={18} color="#fff" />
            <Text style={styles.logoutTextBottom}>Logout</Text>
          </TouchableOpacity>
        </View>

        {isEditing ? (
          <TouchableOpacity
            style={styles.saveBtn}
            onPress={handleSave}
            disabled={isSaving}
          >
            {isSaving ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={styles.saveBtnText}>Save Changes</Text>
            )}
          </TouchableOpacity>
        ) : null}
      </KeyboardAwareScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#f8fbff" },
  loaderContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#f8fbff",
  },
  content: { padding: 20, paddingBottom: 40 },
  header: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 10,
    marginBottom: 20,
  },
  backButton: { padding: 8, marginRight: 10 },
  title: { fontSize: 22, fontWeight: "800", color: "#0a1931", flex: 1 },
  profileCard: {
    backgroundColor: "#fff",
    borderRadius: 24,
    padding: 24,
    alignItems: "center",
    marginBottom: 20,
    elevation: 3,
    shadowColor: "#000",
    shadowOpacity: 0.08,
    shadowRadius: 10,
  },
  avatar: { width: 100, height: 100, borderRadius: 50, marginBottom: 12 },
  changeImageBtn: {
    backgroundColor: "#eef6ff",
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
    marginBottom: 12,
  },
  changeImageText: { color: "#2c7bf5", fontWeight: "700" },
  name: { fontSize: 22, fontWeight: "800", color: "#0a1931" },
  subText: { color: "#667085", marginTop: 4 },
  section: {
    backgroundColor: "#fff",
    borderRadius: 20,
    padding: 16,
    marginBottom: 16,
    shadowColor: "#000",
    shadowOpacity: 0.04,
    shadowRadius: 6,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: "#0a1931",
    marginBottom: 12,
  },
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 10,
  },
  label: { color: "#667085", fontWeight: "600" },
  value: { color: "#0a1931", fontWeight: "700", flex: 1, textAlign: "right" },
  badgeRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
    marginBottom: 12,
  },
  badge: {
    backgroundColor: "#eef6ff",
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
  },
  badgeText: { color: "#2c7bf5", fontWeight: "700" },
  bioText: { color: "#475467", lineHeight: 22, marginTop: 8 },
  input: {
    backgroundColor: "#f8fbff",
    borderWidth: 1,
    borderColor: "#dbeafe",
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 10,
    color: "#0a1931",
  },
  actionRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 10,
    marginTop: 4,
    marginBottom: 12,
  },
  editBtnBottom: {
    flex: 1,
    backgroundColor: "#eef6ff",
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: "center",
  },
  editBtnBottomActive: {
    backgroundColor: "#fee2e2",
  },
  editBtnBottomText: {
    color: "#2c7bf5",
    fontWeight: "700",
  },
  editBtnBottomTextActive: {
    color: "#b91c1c",
  },
  logoutBtnBottom: {
    flex: 1,
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#ef4444",
    paddingVertical: 12,
    borderRadius: 12,
  },
  logoutTextBottom: {
    color: "#fff",
    fontWeight: "700",
    marginLeft: 6,
  },
  saveBtn: {
    backgroundColor: "#2c7bf5",
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: "center",
    marginTop: 8,
  },
  saveBtnText: { color: "#fff", fontWeight: "700", fontSize: 16 },
});

export default DoctorProfileScreen;
