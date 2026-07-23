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
  syncPatientImageInAppointments,
  uploadImageToCloudinary,
} from "../../../utils/imageUpload";

const defaultAvatar = "https://i.pravatar.cc/150?u=alex";

const PatientProfileScreen = () => {
  const router = useRouter();
  const auth = getAuth();
  const user = auth.currentUser;

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [bloodGroup, setBloodGroup] = useState("");
  const [allergies, setAllergies] = useState("");
  const [avatar, setAvatar] = useState(defaultAvatar);
  const [isEditing, setIsEditing] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    const loadProfile = async () => {
      if (!user?.uid) {
        setIsLoading(false);
        return;
      }
      try {
        // 1. Try loading from PatientProfile
        const profileDoc = await getDoc(doc(db, "PatientProfile", user.uid));
        if (profileDoc.exists()) {
          const data = profileDoc.data();
          setName(data.name || "");
          setEmail(data.email || "");
          setPhone(data.phone || "");
          setAddress(data.address || "");
          setBloodGroup(data.bloodGroup || "");
          setAllergies(data.allergies || "");
          setAvatar(data.avatar || defaultAvatar);
        } else {
          // 2. Fallback to signup collection 'patients'
          const signupDoc = await getDoc(doc(db, "patients", user.uid));
          if (signupDoc.exists()) {
            const data = signupDoc.data();
            setName(data.name || "");
            setEmail(data.email || "");
          }
          setPhone("");
          setAddress("");
          setBloodGroup("");
          setAllergies("");
          setAvatar(defaultAvatar);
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
      setAvatar(result.assets[0].uri);
    }
  };

  const handleSave = async () => {
    if (!user?.uid) {
      alert("User not logged in");
      return;
    }
    setIsSaving(true);
    try {
      let avatarUrl = avatar;
      const isNewLocalPhoto =
        avatar &&
        (avatar.startsWith("file://") ||
          avatar.startsWith("content://") ||
          avatar.startsWith("ph://"));

      if (isNewLocalPhoto) {
        avatarUrl = await uploadImageToCloudinary(
          avatar,
          `profile-images/patients/${user.uid}`,
        );
        setAvatar(avatarUrl);
      }

      await setDoc(doc(db, "PatientProfile", user.uid), {
        uid: user.uid,
        name,
        email,
        phone,
        address,
        bloodGroup,
        allergies,
        avatar: avatarUrl,
        updatedAt: new Date().toISOString(),
      }, { merge: true });

      await syncPatientImageInAppointments(user.uid, avatarUrl);

      setIsEditing(false);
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
        <View style={styles.header}>
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => router.back()}
          >
            <Ionicons name="arrow-back" size={22} color="#0a1931" />
          </TouchableOpacity>
          <Text style={styles.title}>My Profile</Text>
        </View>

        <View style={styles.profileCard}>
          <Image source={{ uri: avatar }} style={styles.avatar} />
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
          <Text style={styles.subText}>Patient • Active Account</Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Personal Details</Text>
          {isEditing ? (
            <>
              <Text style={styles.label}>Email</Text>
              <TextInput
                value={email}
                onChangeText={setEmail}
                style={styles.input}
              />
              <Text style={styles.label}>Phone</Text>
              <TextInput
                value={phone}
                onChangeText={setPhone}
                style={styles.input}
              />
              <Text style={styles.label}>Address</Text>
              <TextInput
                value={address}
                onChangeText={setAddress}
                style={styles.input}
              />
            </>
          ) : (
            <>
              <View style={styles.row}>
                <Text style={styles.label}>Email</Text>
                <Text style={styles.value}>{email}</Text>
              </View>
              <View style={styles.row}>
                <Text style={styles.label}>Phone</Text>
                <Text style={styles.value}>{phone}</Text>
              </View>
              <View style={styles.row}>
                <Text style={styles.label}>Address</Text>
                <Text style={styles.value}>{address}</Text>
              </View>
            </>
          )}
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Health Summary</Text>
          {isEditing ? (
            <>
              <Text style={styles.label}>Blood Group</Text>
              <TextInput
                value={bloodGroup}
                onChangeText={setBloodGroup}
                style={styles.input}
              />
              <Text style={styles.label}>Allergies</Text>
              <TextInput
                value={allergies}
                onChangeText={setAllergies}
                style={styles.input}
              />
            </>
          ) : (
            <View style={styles.badgeRow}>
              <View style={styles.badge}>
                <Text style={styles.badgeText}>Blood Group: {bloodGroup}</Text>
              </View>
              <View style={styles.badge}>
                <Text style={styles.badgeText}>Allergies: {allergies}</Text>
              </View>
            </View>
          )}
        </View>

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
    justifyContent: "space-between",
    marginTop: 10,
    marginBottom: 20,
  },
  backButton: { padding: 8, marginRight: 10 },
  title: { fontSize: 22, fontWeight: "800", color: "#0a1931", flex: 1 },
  editBtn: {
    backgroundColor: "#eef6ff",
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
  },
  editBtnActive: { backgroundColor: "#fee2e2" },
  editBtnText: { color: "#2c7bf5", fontWeight: "700" },
  editBtnTextActive: { color: "#b91c1c" },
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
  badgeRow: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  badge: {
    backgroundColor: "#eef6ff",
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
  },
  badgeText: { color: "#2c7bf5", fontWeight: "700" },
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
  saveBtn: {
    backgroundColor: "#2c7bf5",
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: "center",
    marginTop: 8,
  },
  saveBtnText: { color: "#fff", fontWeight: "700", fontSize: 16 },
});

export default PatientProfileScreen;
