import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React, { useState } from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";

const OnboardingSC = () => {
  const [currentPage, setCurrentPage] = useState(0);
  const router = useRouter();

  // Screens ka data
  const onboardingData = [
    {
      title: "Find the Best Doctors",
      desc: "Discover top-rated medical professionals in your area.",
    },
    {
      title: "Easy Appointments",
      desc: "Book your appointments in just a few clicks.",
    },
    {
      title: "Secure Records",
      desc: "Your health records are safe and secure with us.",
    },
  ];

  const handleNext = () => {
    if (currentPage < onboardingData.length - 1) {
      setCurrentPage(currentPage + 1);
    } else {
      router.replace("/screens/PortalSelectionSC");
    }
  };

  const handleSkip = () => {
    router.replace("/screens/PortalSelectionSC");
  };

  return (
    <View style={styles.container}>
      <TouchableOpacity style={styles.skipButton} onPress={handleSkip}>
        <Text style={styles.skipText}>Skip</Text>
      </TouchableOpacity>

      <View style={styles.content}>
        <View style={styles.illustrationContainer}>
          <View style={styles.mainIconCircle}>
            <Ionicons name="medical" size={60} color="#0056b3" />
          </View>
        </View>

        <Text style={styles.title}>{onboardingData[currentPage].title}</Text>
        <Text style={styles.description}>
          {onboardingData[currentPage].desc}
        </Text>

        <View style={styles.dotsContainer}>
          {[0, 1, 2].map((index) => (
            <View
              key={index}
              style={[styles.dot, currentPage === index && styles.activeDot]}
            />
          ))}
        </View>

        <TouchableOpacity style={styles.nextButton} onPress={handleNext}>
          <Text style={styles.buttonText}>
            {currentPage === 2 ? "Get Started" : "Next"}
          </Text>
          <Ionicons
            name="arrow-forward"
            size={20}
            color="#fff"
            style={{ marginLeft: 10 }}
          />
        </TouchableOpacity>
      </View>
    </View>
  );
};

// Styles wahi purane rahenge, bas structure update ho gaya
const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#fff", padding: 20 },
  skipButton: { alignSelf: "flex-end", marginTop: 40 },
  skipText: { color: "#0056b3", fontSize: 16, fontWeight: "600" },
  content: { flex: 1, alignItems: "center", justifyContent: "center" },
  illustrationContainer: {
    width: 250,
    height: 250,
    backgroundColor: "#f8f9fa",
    borderRadius: 125,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 40,
  },
  mainIconCircle: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: "#e7f1ff",
    justifyContent: "center",
    alignItems: "center",
  },
  title: {
    fontSize: 28,
    fontWeight: "bold",
    color: "#0a1931",
    marginBottom: 15,
  },
  description: {
    fontSize: 16,
    color: "#6c757d",
    textAlign: "center",
    paddingHorizontal: 20,
    marginBottom: 40,
  },
  dotsContainer: { flexDirection: "row", marginBottom: 40 },
  dot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: "#dee2e6",
    marginHorizontal: 5,
  },
  activeDot: { width: 25, backgroundColor: "#0056b3" },
  nextButton: {
    backgroundColor: "#0056b3",
    flexDirection: "row",
    paddingVertical: 18,
    width: "100%",
    borderRadius: 15,
    justifyContent: "center",
    alignItems: "center",
  },
  buttonText: { color: "#fff", fontWeight: "bold", fontSize: 18 },
});

export default OnboardingSC;
