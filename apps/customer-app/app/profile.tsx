import React, { useEffect, useRef } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Animated,
} from "react-native";
import { useRouter } from "expo-router";
import { ScreenContainer } from "@/components/ScreenContainer";
import { useAuth } from "@/lib/auth";

export default function CustomerProfileScreen() {
  const router = useRouter();
  const { user, logout } = useAuth();

  const heroAnim = useRef(new Animated.Value(0)).current;
  const bodyAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.stagger(90, [
      Animated.spring(heroAnim, {
        toValue: 1,
        useNativeDriver: true,
        speed: 18,
        bounciness: 6,
      }),
      Animated.spring(bodyAnim, {
        toValue: 1,
        useNativeDriver: true,
        speed: 18,
        bounciness: 6,
      }),
    ]).start();
  }, [heroAnim, bodyAnim]);

  async function handleLogout() {
    await logout();
    router.replace("/login");
  }

  const displayName = user?.name?.trim() || "Customer User";
  const phoneNumber = user?.phone?.trim() || "Not provided";
  const initial = displayName.charAt(0).toUpperCase() || "C";

  return (
    <ScreenContainer backgroundColor="#f8fafc">
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <Animated.View
          style={[
            styles.heroCard,
            {
              opacity: heroAnim,
              transform: [
                {
                  translateY: heroAnim.interpolate({
                    inputRange: [0, 1],
                    outputRange: [14, 0],
                  }),
                },
              ],
            },
          ]}
        >
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{initial}</Text>
          </View>
          <View style={styles.heroInfo}>
            <Text style={styles.heroBadge}>1NEST ACCOUNT</Text>
            <Text style={styles.heroName} numberOfLines={1}>
              {displayName}
            </Text>
            <Text style={styles.heroPhone}>{phoneNumber}</Text>
          </View>
        </Animated.View>

        <Animated.View
          style={{
            opacity: bodyAnim,
            transform: [
              {
                translateY: bodyAnim.interpolate({
                  inputRange: [0, 1],
                  outputRange: [16, 0],
                }),
              },
            ],
          }}
        >
          <Text style={styles.sectionTitle}>Account Details</Text>
          <View style={styles.card}>
            <View style={styles.detailRow}>
              <Text style={styles.label}>Full Name</Text>
              <Text style={styles.value}>{displayName}</Text>
            </View>

            <View style={styles.divider} />

            <View style={styles.detailRow}>
              <Text style={styles.label}>Mobile Number</Text>
              <Text style={styles.value}>{phoneNumber}</Text>
            </View>

            <View style={styles.divider} />

            <View style={styles.detailRow}>
              <Text style={styles.label}>Account Status</Text>
              <View style={styles.statusPill}>
                <Text style={styles.statusText}>Active</Text>
              </View>
            </View>
          </View>

          <Text style={styles.sectionTitle}>Quick Shortcuts</Text>
          <View style={styles.card}>
            <TouchableOpacity
              style={styles.linkRow}
              onPress={() => router.push("/dashboard")}
            >
              <Text style={styles.linkTitle}>Dashboard</Text>
              <Text style={styles.linkArrow}>→</Text>
            </TouchableOpacity>

            <View style={styles.divider} />

            <TouchableOpacity
              style={styles.linkRow}
              onPress={() => router.push("/payables")}
            >
              <Text style={styles.linkTitle}>Pending Payables</Text>
              <Text style={styles.linkArrow}>→</Text>
            </TouchableOpacity>

            <View style={styles.divider} />

            <TouchableOpacity
              style={styles.linkRow}
              onPress={() => router.push("/payments")}
            >
              <Text style={styles.linkTitle}>Payment History & Receipts</Text>
              <Text style={styles.linkArrow}>→</Text>
            </TouchableOpacity>
          </View>

          <TouchableOpacity
            style={styles.logoutBtn}
            activeOpacity={0.85}
            onPress={handleLogout}
          >
            <Text style={styles.logoutBtnText}>Logout from Account</Text>
          </TouchableOpacity>
        </Animated.View>
      </ScrollView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  content: {
    padding: 18,
    paddingBottom: 32,
  },
  heroCard: {
    backgroundColor: "#4f46e5",
    borderRadius: 22,
    padding: 18,
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 20,
    shadowColor: "#4f46e5",
    shadowOpacity: 0.22,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 6 },
    elevation: 4,
  },
  avatar: {
    width: 54,
    height: 54,
    borderRadius: 27,
    backgroundColor: "#3730a3",
    borderWidth: 1.5,
    borderColor: "#a5b4fc",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 14,
  },
  avatarText: {
    color: "#ffffff",
    fontSize: 22,
    fontWeight: "800",
  },
  heroInfo: {
    flex: 1,
  },
  heroBadge: {
    color: "#c7d2fe",
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 0.8,
  },
  heroName: {
    color: "#ffffff",
    fontSize: 20,
    fontWeight: "800",
    marginTop: 2,
  },
  heroPhone: {
    color: "#e0e7ff",
    fontSize: 13,
    marginTop: 3,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: "800",
    color: "#111827",
    marginBottom: 10,
  },
  card: {
    backgroundColor: "#ffffff",
    borderWidth: 1,
    borderColor: "#e5e7eb",
    borderRadius: 18,
    padding: 16,
    marginBottom: 18,
  },
  detailRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 12,
  },
  divider: {
    height: 1,
    backgroundColor: "#f3f4f6",
    marginVertical: 12,
  },
  label: {
    fontSize: 13,
    color: "#6b7280",
    fontWeight: "600",
  },
  value: {
    fontSize: 14,
    fontWeight: "700",
    color: "#111827",
    textAlign: "right",
    flexShrink: 1,
  },
  statusPill: {
    backgroundColor: "#dcfce7",
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 999,
  },
  statusText: {
    color: "#15803d",
    fontSize: 12,
    fontWeight: "700",
  },
  linkRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 3,
  },
  linkTitle: {
    fontSize: 14,
    fontWeight: "700",
    color: "#111827",
  },
  linkArrow: {
    fontSize: 15,
    fontWeight: "800",
    color: "#4f46e5",
  },
  logoutBtn: {
    backgroundColor: "#ffffff",
    borderWidth: 1,
    borderColor: "#fecaca",
    borderRadius: 16,
    paddingVertical: 14,
    alignItems: "center",
  },
  logoutBtnText: {
    color: "#dc2626",
    fontSize: 15,
    fontWeight: "800",
  },
});