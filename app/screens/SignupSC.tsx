import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useLocalSearchParams, useRouter } from "expo-router";
import { createUserWithEmailAndPassword } from "firebase/auth";
import { doc, setDoc } from "firebase/firestore";
import React, { useState } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { auth, db } from "../../firebaseConfig";
import { saveTokenToFirestore } from "../../utils/notificationHelper";

const SignupSC = () => {
  const [isChecked, setIsChecked] = useState(false);
  const router = useRouter();
  const params = useLocalSearchParams();
  const selectedRole = params.role === "Doctor" ? "Doctor" : "Patient";

  // Form states
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  // Doctor-specific states
  const [specialty, setSpecialty] = useState("");
  const [hospital, setHospital] = useState("");
  const [experience, setExperience] = useState("");
  const [bio, setBio] = useState("");
  const [qualifications, setQualifications] = useState("");
  const [showSpecialtyDropdown, setShowSpecialtyDropdown] = useState(false);

  const specialties = [
    { id: "1", name: "Cardiologist", category: "Heart" },
    { id: "2", name: "Dermatologist", category: "Skin" },
    { id: "3", name: "Ophthalmologist", category: "Eye" },
    { id: "4", name: "General Physician", category: "General" },
  ];

  const handleSignup = async () => {
    if (!name || !email || !password || !confirmPassword) {
      alert("Please fill all fields");
      return;
    }

    if (selectedRole === "Doctor" && (!specialty || !hospital || !experience)) {
      alert("Please fill all doctor details");
      return;
    }

    if (password !== confirmPassword) {
      alert("Passwords do not match");
      return;
    }

    if (!isChecked) {
      alert("Please accept the Terms of Service and Privacy Policy");
      return;
    }

    try {
      // 1. Firebase Auth se user create karein
      const userCredential = await createUserWithEmailAndPassword(
        auth,
        email,
        password,
      );
      const user = userCredential.user;

      // 2. Role ke mutabiq sahi Firestore Collection select karein
      let userData: any = {
        uid: user.uid,
        name: name,
        email: email,
        role: selectedRole,
        createdAt: new Date().toISOString(),
      };

      // 3. Agar Doctor hai to doctor-specific fields add karein
      if (selectedRole === "Doctor") {
        const selectedSpecialty = specialties.find((s) => s.name === specialty);
        userData = {
          ...userData,
          specialty: specialty,
          category: selectedSpecialty?.category || "",
          hospital: hospital,
          experience: experience,
          bio: bio || "",
          qualifications: qualifications || "",
          rating: "5.0",
          patients: "0",
          awards: "0",
          availability: "100%",
          address: "",
          image: "https://i.pravatar.cc/150?u=" + email,
        };
      }

      // 4. Firestore mein user ka data save karein
      const collectionName =
        selectedRole === "Doctor" ? "doctors" : "patients";
      await setDoc(doc(db, collectionName, user.uid), userData);

      try {
        await saveTokenToFirestore(
          user.uid,
          selectedRole === "Doctor" ? "doctors" : "patients",
        );
      } catch (tokenError) {
        // The account was created successfully; token registration can retry on the next login.
        console.warn("Could not save FCM token during signup", tokenError);
      }

      router.replace(
        selectedRole === "Doctor"
          ? "/screens/doctor/DoctorHome"
          : "/screens/patient/UserDashboard",
      );
    } catch (error: any) {
      alert(error.message);
    }
  };

  const renderInput = (
    label: string,
    placeholder: string,
    icon: any,
    key: string,
    value: string,
    onChangeText: (text: string) => void,
    secure: boolean = false,
  ) => (
    <View style={styles.formGroup}>
      <Text style={styles.label}>{label}</Text>
      <View style={styles.inputContainer}>
        <Ionicons name={icon} size={20} color="#667085" style={styles.icon} />
        <TextInput
          placeholder={placeholder}
          style={styles.input}
          placeholderTextColor="#98a2b3"
          secureTextEntry={secure}
          value={value}
          onChangeText={onChangeText}
          autoCapitalize={key === "email" ? "none" : "sentences"}
          returnKeyType={key === "conf" ? "done" : "next"}
          blurOnSubmit={false}
        />
      </View>
    </View>
  );

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        style={{ flex: 1 }}
      >
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
        >
          <View style={styles.header}>
            <Ionicons name="medical" size={28} color="#2c7bf5" />
            <Text style={styles.brandName}> MedPulse</Text>
          </View>

          <Text style={styles.title}>Create Account</Text>
          <Text style={styles.subtitle}>
            Begin your journey to proactive wellness.
          </Text>
          <View style={styles.roleBadge}>
            <Text style={styles.roleBadgeText}>Portal: {selectedRole}</Text>
          </View>

          {renderInput(
            "Full Name",
            "John Doe",
            "person-outline",
            "name",
            name,
            setName,
          )}
          {renderInput(
            "Email Address",
            "john@example.com",
            "mail-outline",
            "email",
            email,
            setEmail,
          )}
          {renderInput(
            "Password",
            "••••••••",
            "lock-closed-outline",
            "pass",
            password,
            setPassword,
            true,
          )}
          {renderInput(
            "Confirm",
            "••••••••",
            "shield-checkmark-outline",
            "conf",
            confirmPassword,
            setConfirmPassword,
            true,
          )}

          {selectedRole === "Doctor" && (
            <>
              {/* Specialty Dropdown */}
              <View style={styles.formGroup}>
                <Text style={styles.label}>Medical Specialty</Text>
                <TouchableOpacity
                  style={[styles.inputContainer, styles.dropdown]}
                  onPress={() =>
                    setShowSpecialtyDropdown(!showSpecialtyDropdown)
                  }
                >
                  <Ionicons
                    name="briefcase-outline"
                    size={20}
                    color="#667085"
                    style={styles.icon}
                  />
                  <Text
                    style={[styles.input, !specialty && { color: "#a0a0a0" }]}
                  >
                    {specialty || "Select Specialty"}
                  </Text>
                  <Ionicons
                    name={showSpecialtyDropdown ? "chevron-up" : "chevron-down"}
                    size={20}
                    color="#667085"
                  />
                </TouchableOpacity>
                {showSpecialtyDropdown && (
                  <View style={styles.dropdownMenu}>
                    {specialties.map((spec) => (
                      <TouchableOpacity
                        key={spec.id}
                        style={styles.dropdownItem}
                        onPress={() => {
                          setSpecialty(spec.name);
                          setShowSpecialtyDropdown(false);
                        }}
                      >
                        <Text style={styles.dropdownItemText}>{spec.name}</Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                )}
              </View>

              {renderInput(
                "Hospital",
                "City Heart Center",
                "business-outline",
                "hospital",
                hospital,
                setHospital,
              )}
              {renderInput(
                "Experience",
                "e.g., 10+ years",
                "time-outline",
                "exp",
                experience,
                setExperience,
              )}
              {renderInput(
                "Qualifications",
                "e.g., MBBS, MD Cardiology",
                "school-outline",
                "qual",
                qualifications,
                setQualifications,
              )}
              <View style={styles.formGroup}>
                <Text style={styles.label}>Professional Bio</Text>
                <View style={[styles.inputContainer, { height: 120 }]}>
                  <TextInput
                    placeholder="Tell us about yourself..."
                    style={[styles.input, { textAlignVertical: "top" }]}
                    value={bio}
                    onChangeText={setBio}
                    multiline
                  />
                </View>
              </View>
            </>
          )}

          <TouchableOpacity
            style={styles.checkboxContainer}
            onPress={() => setIsChecked(!isChecked)}
          >
            <View style={[styles.checkbox, isChecked && styles.checked]}>
              {isChecked && (
                <Ionicons name="checkmark" size={16} color="#fff" />
              )}
            </View>
            <Text style={styles.agreementText}>
              I agree to the <Text style={styles.link}>Terms of Service</Text>{" "}
              and acknowledge the{" "}
              <Text style={styles.link}>Privacy Policy</Text>.
            </Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.signupButton} onPress={handleSignup}>
            <LinearGradient
              colors={["#2c7bf5", "#1a5dbf"]}
              style={styles.gradient}
            >
              <Text style={styles.buttonText}>
                Sign Up <Ionicons name="arrow-forward" size={16} />
              </Text>
            </LinearGradient>
          </TouchableOpacity>

          <Text style={styles.footerText}>
            Already have an account?{" "}
            <Text
              style={styles.link}
              onPress={() =>
                router.push({
                  pathname: "/screens/LoginSC",
                  params: { role: selectedRole },
                })
              }
            >
              Log In
            </Text>
          </Text>

          <View style={styles.badge}>
            <Ionicons name="shield-checkmark" size={24} color="#00e676" />
            <View>
              <Text style={styles.badgeTitle}>HIPAA Compliant</Text>
              <Text style={styles.badgeSub}>
                Industry-standard security protocol
              </Text>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#f8fbff" },
  scrollContent: { padding: 25, paddingBottom: 40 },
  header: { flexDirection: "row", alignItems: "center", marginBottom: 25 },
  brandName: { fontSize: 22, fontWeight: "800", color: "#0a1931" },
  title: { fontSize: 30, fontWeight: "900", color: "#0a1931", marginBottom: 5 },
  subtitle: { fontSize: 16, color: "#667085", marginBottom: 10 },
  roleBadge: {
    alignSelf: "flex-start",
    backgroundColor: "#eef6ff",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    marginBottom: 20,
  },
  roleBadgeText: { color: "#2c7bf5", fontWeight: "700" },
  formGroup: { marginBottom: 15 },
  label: { fontSize: 13, fontWeight: "600", color: "#344054", marginBottom: 8 },
  inputContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#fff",
    borderWidth: 1.5,
    borderColor: "#eaecf0",
    borderRadius: 16,
    paddingHorizontal: 15,
  },
  icon: { marginRight: 10 },
  input: { flex: 1, paddingVertical: 15, fontSize: 16, color: "#0a1931" },
  checkboxContainer: {
    flexDirection: "row",
    alignItems: "flex-start",
    marginVertical: 20,
  },
  checkbox: {
    width: 22,
    height: 22,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: "#d0d5dd",
    marginRight: 12,
    marginTop: 2,
  },
  checked: { backgroundColor: "#2c7bf5", borderColor: "#2c7bf5" },
  agreementText: { fontSize: 13, color: "#667085", flex: 1, lineHeight: 19 },
  link: { color: "#2c7bf5", fontWeight: "700" },
  signupButton: { borderRadius: 16, overflow: "hidden", marginBottom: 20 },
  gradient: { paddingVertical: 18, alignItems: "center" },
  buttonText: { color: "#fff", fontSize: 16, fontWeight: "700" },
  footerText: { textAlign: "center", color: "#667085", marginBottom: 30 },
  badge: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#f0fdf4",
    padding: 15,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "#dcfce7",
  },
  badgeTitle: { fontWeight: "800", color: "#166534", marginLeft: 10 },
  badgeSub: { fontSize: 12, color: "#166534", marginLeft: 10 },
  dropdown: { paddingRight: 10 },
  dropdownMenu: {
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: "#eaecf0",
    borderRadius: 12,
    marginTop: 5,
    overflow: "hidden",
  },
  dropdownItem: {
    paddingVertical: 12,
    paddingHorizontal: 15,
    borderBottomWidth: 1,
    borderBottomColor: "#f0f0f0",
  },
  dropdownItemText: {
    fontSize: 14,
    color: "#0a1931",
  },
});

export default SignupSC;
