import { LinearGradient } from "expo-linear-gradient";
import { useRouter } from "expo-router";
import React, { useEffect, useRef } from "react";
import { Animated, StyleSheet, Text, View } from "react-native";

const SplashScreen = () => {
  const router = useRouter();
  const fadeAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    // Fade-in animation
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 1500,
      useNativeDriver: true,
    }).start();

    // 3 seconds baad OnboardingScreen par redirect
    const timer = setTimeout(() => {
      router.replace("/screens/OnboardingSC");
    }, 3000);

    return () => clearTimeout(timer);
  }, [fadeAnim, router]);

  return (
    <LinearGradient colors={["#2c7bf5", "#1a5dbf"]} style={styles.container}>
      <Animated.View style={[styles.content, { opacity: fadeAnim }]}>
        <View style={styles.iconContainer}>
          <Text style={styles.iconPlaceholder}>📈</Text>
        </View>

        <Text style={styles.title}>MedPulse</Text>

        <View style={styles.loader}>
          <View style={styles.loaderTrack} />
        </View>

        <Text style={styles.footer}>POWERED BY MEDPULSE TECH</Text>
      </Animated.View>
    </LinearGradient>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  content: {
    alignItems: "center",
  },
  iconContainer: {
    backgroundColor: "rgba(255,255,255,0.2)",
    padding: 25,
    borderRadius: 30,
    marginBottom: 20,
  },
  iconPlaceholder: {
    fontSize: 50,
  },
  title: {
    color: "#fff",
    fontSize: 40,
    fontWeight: "bold",
    letterSpacing: 2,
    marginBottom: 40,
  },
  loader: {
    width: 150,
    height: 4,
    backgroundColor: "rgba(255,255,255,0.1)",
    borderRadius: 2,
    overflow: "hidden",
  },
  loaderTrack: {
    width: "60%",
    height: "100%",
    backgroundColor: "#fff",
    borderRadius: 2,
  },
  footer: {
    color: "rgba(255,255,255,0.6)",
    marginTop: 30,
    fontSize: 12,
    letterSpacing: 1,
  },
});

export default SplashScreen;
