import React from "react";
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
} from "react-native";
import { useRouter } from "expo-router";
import { ScreenContainer } from "@/components/ScreenContainer";
import { useAuth } from "@/lib/auth";

export default function CustomerDashboardScreen() {
  const router = useRouter();
  const { user } = useAuth();

  function handleBack() {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace("/home");
    }
  }

  const displayName = user?.name?.trim() || "Customer";
  const initial = displayName.charAt(0).toUpperCase() || "C";

  return (
    <ScreenContainer backgroundColor="#f9fafb">
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.topRow}>
          <TouchableOpacity onPress={handleBack} style={styles.backBtn}>
            <Text style={styles.backText}>← Back</Text>
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Dashboard</Text>
          <TouchableOpacity
            onPress={() => router.push("/explore")}
            style={styles.topActionBtn}
          >
            <Text style={styles.topActionText}>Explore</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.heroCard}>
          <View style={styles.heroRow}>
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>{initial}</Text>
            </View>
            <View style={styles.heroInfo}>
              <Text style={styles.heroBadge}>1NEST CUSTOMER</Text>
              <Text style={styles.heroName}>{displayName}</Text>
              <Text style={styles.heroSub}>{user?.phone ?? "Verified Account"}</Text>
            </View>
          </View>

          <View style={styles.heroFooter}>
            <TouchableOpacity
              style={styles.heroPrimaryBtn}
              onPress={() => router.push("/explore")}
            >
              <Text style={styles.heroPrimaryBtnText}>+ Book a Service</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.heroSecondaryBtn}
              onPress={() => router.push("/payables")}
            >
              <Text style={styles.heroSecondaryBtnText}>Payables</Text>
            </TouchableOpacity>
          </View>
        </View>

        <Text style={styles.sectionTitle}>Quick Actions</Text>

        <TouchableOpacity
          style={styles.actionCard}
          onPress={() => router.push("/explore")}
        >
          <View style={styles.cardHeaderRow}>
            <Text style={styles.actionTitle}>Explore Services</Text>
            <Text style={styles.badgeIndigo}>Browse</Text>
          </View>
          <Text style={styles.actionDesc}>
            Search categories, check pricing, and submit a new service request.
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.actionCard}
          onPress={() => router.push("/requests")}
        >
          <View style={styles.cardHeaderRow}>
            <Text style={styles.actionTitle}>My Requests</Text>
            <Text style={styles.badgeIndigo}>Track</Text>
          </View>
          <Text style={styles.actionDesc}>
            View your submitted service requests, status updates, and request details.
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.actionCard}
          onPress={() => router.push("/payables")}
        >
          <View style={styles.cardHeaderRow}>
            <Text style={styles.actionTitle}>Pending Payables</Text>
            <Text style={styles.badgeAmber}>Due</Text>
          </View>
          <Text style={styles.actionDesc}>
            Review open requests or estimates and complete payment via Razorpay.
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.actionCard}
          onPress={() => router.push("/payments")}
        >
          <View style={styles.cardHeaderRow}>
            <Text style={styles.actionTitle}>Payment History & Receipts</Text>
            <Text style={styles.badgeGreen}>Records</Text>
          </View>
          <Text style={styles.actionDesc}>
            Inspect past transactions, payment status, and itemized receipts.
          </Text>
        </TouchableOpacity>
      </ScrollView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  content: {
    padding: 20,
    paddingBottom: 36,
  },
  topRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 16,
  },
  backBtn: {
    paddingVertical: 4,
    paddingRight: 8,
  },
  backText: {
    color: "#4f46e5",
    fontWeight: "600",
    fontSize: 14,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#111827",
  },
  topActionBtn: {
    backgroundColor: "#eef2ff",
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  topActionText: {
    color: "#4f46e5",
    fontWeight: "600",
    fontSize: 12,
  },
  heroCard: {
    backgroundColor: "#4f46e5",
    borderRadius: 20,
    padding: 18,
    marginBottom: 20,
  },
  heroRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: "#6366f1",
    borderWidth: 1,
    borderColor: "#a5b4fc",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 14,
  },
  avatarText: {
    color: "#ffffff",
    fontSize: 20,
    fontWeight: "bold",
  },
  heroInfo: {
    flex: 1,
  },
  heroBadge: {
    color: "#c7d2fe",
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 0.8,
  },
  heroName: {
    color: "#ffffff",
    fontSize: 20,
    fontWeight: "bold",
    marginTop: 2,
  },
  heroSub: {
    color: "#e0e7ff",
    fontSize: 13,
    marginTop: 2,
  },
  heroFooter: {
    flexDirection: "row",
    gap: 10,
    marginTop: 16,
  },
  heroPrimaryBtn: {
    flex: 1,
    backgroundColor: "#ffffff",
    paddingVertical: 11,
    borderRadius: 12,
    alignItems: "center",
  },
  heroPrimaryBtnText: {
    color: "#4f46e5",
    fontWeight: "700",
    fontSize: 13,
  },
  heroSecondaryBtn: {
    paddingHorizontal: 16,
    paddingVertical: 11,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#a5b4fc",
    justifyContent: "center",
    alignItems: "center",
  },
  heroSecondaryBtnText: {
    color: "#ffffff",
    fontWeight: "600",
    fontSize: 13,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: "700",
    color: "#111827",
    marginBottom: 10,
  },
  actionCard: {
    backgroundColor: "#ffffff",
    borderWidth: 1,
    borderColor: "#e5e7eb",
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
  },
  cardHeaderRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 8,
  },
  actionTitle: {
    fontSize: 15,
    fontWeight: "700",
    color: "#111827",
    flex: 1,
  },
  actionDesc: {
    fontSize: 13,
    color: "#6b7280",
    marginTop: 5,
    lineHeight: 18,
  },
  badgeIndigo: {
    fontSize: 11,
    fontWeight: "700",
    color: "#4f46e5",
    backgroundColor: "#eef2ff",
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 999,
  },
  badgeAmber: {
    fontSize: 11,
    fontWeight: "700",
    color: "#b45309",
    backgroundColor: "#fef3c7",
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 999,
  },
  badgeGreen: {
    fontSize: 11,
    fontWeight: "700",
    color: "#15803d",
    backgroundColor: "#dcfce7",
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 999,
  },
});