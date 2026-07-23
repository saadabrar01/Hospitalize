import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React, { useRef, useState } from "react";
import {
  Image,
  PanResponder,
  Platform,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

const doctorImg = require("../../assets/images/doctor.png");
const appointmentImg = require("../../assets/images/appointement.png");
const recordsImg = require("../../assets/images/records.png");

const OnboardingSC = () => {
  const [currentPage, setCurrentPage] = useState(0);
  const router = useRouter();

  // Ref to always track latest currentPage without closure stale state in PanResponder
  const currentPageRef = useRef(currentPage);
  currentPageRef.current = currentPage;

  // Screens data with images
  const onboardingData = [
    {
      title: "Find the Best Doctors",
      desc: "Healing hands, compassionate hearts, and exceptional care you can trust",
      image: doctorImg,
    },
    {
      title: "Easy Appointments",
      desc: "Book your appointments instantly and experience hassle-free healthcare access",
      image: appointmentImg,
    },
    {
      title: "Secure Records",
      desc: "Your medical records and personal data are kept secure with advanced privacy protection",
      image: recordsImg,
    },
  ];

  // Safe index bounds protection
  const safeIndex = Math.min(
    Math.max(currentPage, 0),
    onboardingData.length - 1,
  );
  const currentItem = onboardingData[safeIndex] || onboardingData[0];

  const handleNext = () => {
    const activePage = currentPageRef.current;
    if (activePage < onboardingData.length - 1) {
      setCurrentPage(activePage + 1);
    } else {
      router.replace("/screens/PortalSelectionSC");
    }
  };

  const handleSkip = () => {
    router.replace("/screens/PortalSelectionSC");
  };

  // ── PanResponder for Swipe Hand Gestures ──
  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => false,
      onMoveShouldSetPanResponder: (_, gestureState) => {
        return (
          Math.abs(gestureState.dx) > 20 &&
          Math.abs(gestureState.dx) > Math.abs(gestureState.dy)
        );
      },
      onPanResponderRelease: (_, gestureState) => {
        const activePage = currentPageRef.current;
        if (gestureState.dx < -40) {
          // Swiped Left (Hand gesture) -> Next page
          if (activePage < onboardingData.length - 1) {
            setCurrentPage(activePage + 1);
          } else {
            router.replace("/screens/PortalSelectionSC");
          }
        } else if (gestureState.dx > 40) {
          // Swiped Right (Hand gesture) -> Previous page
          if (activePage > 0) {
            setCurrentPage(activePage - 1);
          }
        }
      },
    }),
  ).current;

  return (
    <View style={styles.container} {...panResponder.panHandlers}>
      <StatusBar barStyle="dark-content" backgroundColor="#ffffff" />

      {/* Top Header with Skip Button */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.skipButton} onPress={handleSkip}>
          <Text style={styles.skipText}>Skip</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.content}>
        {/* Illustration Image */}
        <View style={styles.illustrationContainer}>
          <Image
            source={currentItem.image}
            style={styles.illustrationImage}
            resizeMode="contain"
          />
        </View>

        <Text style={styles.title}>{currentItem.title}</Text>
        <Text style={styles.description}>{currentItem.desc}</Text>

        {/* Indicator Dots */}
        <View style={styles.dotsContainer}>
          {onboardingData.map((_, index) => (
            <TouchableOpacity
              key={index}
              onPress={() => setCurrentPage(index)}
              style={[styles.dot, safeIndex === index && styles.activeDot]}
            />
          ))}
        </View>

        {/* Bottom Navigation Button */}
        <View style={styles.bottomRow}>
          <TouchableOpacity
            style={styles.nextButton}
            onPress={handleNext}
            activeOpacity={0.85}
          >
            <Text style={styles.buttonText}>
              {safeIndex === onboardingData.length - 1 ? "Get Started" : "Next"}
            </Text>
            <Ionicons
              name="arrow-forward"
              size={20}
              color="#fff"
              style={{ marginLeft: 8 }}
            />
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#ffffff",
    paddingHorizontal: 20,
    paddingTop:
      Platform.OS === "android" ? (StatusBar.currentHeight || 24) + 10 : 20,
    paddingBottom: 20,
  },
  header: {
    flexDirection: "row",
    justifyContent: "flex-end",
    alignItems: "center",
    paddingVertical: 10,
    minHeight: 44,
  },
  skipButton: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 20,
    backgroundColor: "#f0f4f8",
  },
  skipText: {
    color: "#0056b3",
    fontSize: 14,
    fontWeight: "600",
  },
  content: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  illustrationContainer: {
    width: 240,
    height: 240,
    backgroundColor: "#f8f9fa",
    borderRadius: 120,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 35,
  },
  illustrationImage: {
    width: 220,
    height: 220,
  },
  title: {
    fontSize: 26,
    fontWeight: "bold",
    color: "#0a1931",
    marginBottom: 12,
    textAlign: "center",
  },
  description: {
    fontSize: 15,
    color: "#6c757d",
    textAlign: "center",
    paddingHorizontal: 20,
    marginBottom: 30,
    lineHeight: 22,
  },
  dotsContainer: {
    flexDirection: "row",
    marginBottom: 35,
    alignItems: "center",
  },
  dot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: "#dee2e6",
    marginHorizontal: 5,
  },
  activeDot: {
    width: 25,
    backgroundColor: "#0056b3",
  },
  bottomRow: {
    flexDirection: "row",
    width: "100%",
    alignItems: "center",
  },
  nextButton: {
    backgroundColor: "#0056b3",
    flexDirection: "row",
    height: 52,
    borderRadius: 16,
    justifyContent: "center",
    alignItems: "center",
    width: "100%",
    shadowColor: "#0056b3",
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 3,
  },
  buttonText: {
    color: "#fff",
    fontWeight: "bold",
    fontSize: 17,
  },
});

export default OnboardingSC;
