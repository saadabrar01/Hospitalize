import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { getAuth } from "firebase/auth";
import {
  collection,
  doc,
  onSnapshot,
  query,
  where,
  writeBatch,
} from "firebase/firestore";
import React, { useEffect, useState } from "react";
import {
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { db } from "../../../firebaseConfig";

interface Notification {
  id: string;
  title: string;
  message: string;
  status: "read" | "unread";
  createdAt: string;
  type: string;
  prescriptionId?: string;
}

const NotificationsScreen = () => {
  const router = useRouter();
  const auth = getAuth();
  const user = auth.currentUser;
  const [notifications, setNotifications] = useState<Notification[]>([]);

  useEffect(() => {
    if (!user?.uid) return;

    // Listen to notifications sorted by createdAt (we sort client-side to avoid needing composite indexes first)
    const q = query(
      collection(db, "notifications"),
      where("patientId", "==", user.uid)
    );

    const unsubscribe = onSnapshot(q, async (snapshot) => {
      const list: Notification[] = [];
      const unreadDocIds: string[] = [];

      snapshot.forEach((snap) => {
        const data = snap.data();
        const rawCreatedAt = data.createdAt;
        const createdAt =
          typeof rawCreatedAt === "string"
            ? rawCreatedAt
            : rawCreatedAt?.toDate?.().toISOString?.() ||
              new Date().toISOString();
        list.push({
          id: snap.id,
          title: data.title || "Notification",
          message: data.message || "",
          status: data.status || "unread",
          createdAt,
          type: data.type || "info",
          prescriptionId: data.prescriptionId || "",
        });
        if (data.status === "unread") {
          unreadDocIds.push(snap.id);
        }
      });

      // Sort by date descending
      list.sort(
        (a, b) =>
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );

      setNotifications(list);

      // Automatically mark all unread notifications as read
      if (unreadDocIds.length > 0) {
        try {
          const batch = writeBatch(db);
          unreadDocIds.forEach((docId) => {
            const ref = doc(db, "notifications", docId);
            batch.update(ref, { status: "read" });
          });
          await batch.commit();
        } catch (error) {
          console.log("Failed to mark notifications as read", error);
        }
      }
    });

    return () => unsubscribe();
  }, [user?.uid]);

  const getIconConfig = (type: string) => {
    switch (type) {
      case "Completed":
        return { name: "checkmark-circle", color: "#16a34a", bg: "#f0fdf4" };
      case "Cancelled":
        return { name: "close-circle", color: "#ef4444", bg: "#fff5f5" };
      case "prescription":
        return { name: "document-text", color: "#2563eb", bg: "#eff6ff" };
      default:
        return { name: "notifications", color: "#2563eb", bg: "#eff6ff" };
    }
  };

  const handleNotificationPress = (item: Notification) => {
    if (!item.prescriptionId) return;

    router.push({
      pathname: "/screens/patient/PrescriptionDetails",
      params: { prescriptionId: item.prescriptionId },
    });
  };

  const formatNotificationTime = (dateStr: string) => {
    try {
      const date = new Date(dateStr);
      return date.toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });
    } catch {
      return "Just now";
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={20} color="#2c7bf5" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Notifications</Text>
        <View style={styles.placeholder} />
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {notifications.length > 0 ? (
          notifications.map((item) => {
            const iconConfig = getIconConfig(item.type);
            return (
              <TouchableOpacity
                key={item.id}
                style={styles.notificationCard}
                activeOpacity={item.prescriptionId ? 0.75 : 1}
                onPress={() => handleNotificationPress(item)}
              >
                <View
                  style={[
                    styles.iconBox,
                    { backgroundColor: iconConfig.bg },
                  ]}
                >
                  <Ionicons
                    name={iconConfig.name as any}
                    size={20}
                    color={iconConfig.color}
                  />
                </View>
                <View style={styles.contentBox}>
                  <Text style={styles.cardTitle}>{item.title}</Text>
                  <Text style={styles.cardMessage}>{item.message}</Text>
                  <View style={styles.cardFooter}>
                    <Text style={styles.cardTime}>
                      {formatNotificationTime(item.createdAt)}
                    </Text>
                    {item.prescriptionId ? (
                      <Text style={styles.viewPrescriptionText}>View Prescription ›</Text>
                    ) : null}
                  </View>
                </View>
              </TouchableOpacity>
            );
          })
        ) : (
          <View style={styles.emptyState}>
            <View style={styles.emptyIconBox}>
              <Ionicons name="notifications-off-outline" size={48} color="#94a3b8" />
            </View>
            <Text style={styles.emptyTitle}>All caught up!</Text>
            <Text style={styles.emptySubtitle}>
              You don&apos;t have any new updates or doctor responses yet.
            </Text>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#f8fbff" },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingTop: 45,
    paddingBottom: 16,
    backgroundColor: "#f8fbff",
    borderBottomWidth: 1,
    borderColor: "#eef2f6",
  },
  backBtn: {
    backgroundColor: "#eef6ff",
    padding: 10,
    borderRadius: 14,
  },
  headerTitle: { fontSize: 18, fontWeight: "800", color: "#0a1931" },
  placeholder: { width: 40 },
  scrollContent: { paddingHorizontal: 20, paddingTop: 20, paddingBottom: 40 },

  // Notification Cards
  notificationCard: {
    flexDirection: "row",
    backgroundColor: "#fff",
    borderRadius: 20,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: "#eef2f6",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.03,
    shadowRadius: 8,
    elevation: 2,
  },
  iconBox: {
    width: 44,
    height: 44,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 14,
  },
  contentBox: { flex: 1 },
  cardTitle: { fontSize: 15, fontWeight: "700", color: "#0a1931", marginBottom: 4 },
  cardMessage: { fontSize: 13, color: "#475467", lineHeight: 18, marginBottom: 8 },
  cardTime: { fontSize: 11, color: "#94a3b8", fontWeight: "600" },
  cardFooter: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 4,
  },
  viewPrescriptionText: {
    fontSize: 12,
    fontWeight: "700",
    color: "#2563eb",
  },

  // Empty State
  emptyState: {
    alignItems: "center",
    justifyContent: "center",
    marginTop: 80,
    paddingHorizontal: 30,
  },
  emptyIconBox: {
    width: 90,
    height: 90,
    borderRadius: 30,
    backgroundColor: "#eef2ff",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 20,
  },
  emptyTitle: { fontSize: 18, fontWeight: "800", color: "#0a1931", marginBottom: 8 },
  emptySubtitle: {
    fontSize: 13,
    color: "#64748b",
    textAlign: "center",
    lineHeight: 20,
  },
});

export default NotificationsScreen;
