import React, { useEffect, useRef } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Animated,
} from "react-native";
import { useRouter } from "expo-router";
import { ScreenContainer } from "@/components/ScreenContainer";
import { useAuth } from "@/lib/auth";

function AnimatedActionCard({
  index,
  title,
  badgeLabel,
  badgeStyle,
  badgeTextStyle,
  description,
  onPress,
}: {
  index: number;
  title: string;
  badgeLabel: string;
  badgeStyle: object;
  badgeTextStyle: object;
  description: string;
  onPress: () => void;
}) {
  const mountAnim = useRef(new Animated.Value(0)).current;
  const pressScale = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    Animated.timing(mountAnim, {
      toValue: 1,
      duration: 320,
      delay: Math.min(index * 65, 300),
      useNativeDriver: true,
    }).start();
  }, [index, mountAnim]);

  function handlePressIn() {
    Animated.spring(pressScale, {
      toValue: 0.972,
      useNativeDriver: true,
      speed: 36,
      bounciness: 4,
    }).start();
  }

  function handlePressOut() {
    Animated.spring(pressScale, {
      toValue: 1,
      useNativeDriver: true,
      speed: 28,
      bounciness: 6,
    }).start();
  }

  const translateY = mountAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [14, 0],
  });

  return (
    <Animated.View
      style={{
        opacity: mountAnim,
        transform: [{ translateY }, { scale: pressScale }],
      }}
    >
      <TouchableOpacity
        activeOpacity={0.94}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        onPress={onPress}
        style={styles.actionCard}
      >
        <View style={styles.cardHeaderRow}>
          <Text style={styles.actionTitle}>{title}</Text>
          <View style={badgeStyle}>
            <Text style={badgeTextStyle}>{badgeLabel}</Text>
          </View>
        </View>
        <Text style={styles.actionDesc}>{description}</Text>
        <Text style={styles.cardLinkHint}>Open section →</Text>
      </TouchableOpacity>
    </Animated.View>
  );
}

export default function CustomerDashboardScreen() {
  const router = useRouter();
  const { user } = useAuth();

  const heroAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.spring(heroAnim, {
      toValue: 1,
      useNativeDriver: true,
      speed: 18,
      bounciness: 6,
    }).start();
  }, [heroAnim]);

  const displayName = user?.name?.trim() || "Customer";
  const initial = displayName.charAt(0).toUpperCase() || "C";

  const heroTranslateY = heroAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [14, 0],
  });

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
              transform: [{ translateY: heroTranslateY }],
            },
          ]}
        >
          <View style={styles.heroRow}>
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>{initial}</Text>
            </View>
            <View style={styles.heroInfo}>
              <Text style={styles.heroBadge}>1NEST CUSTOMER HUB</Text>
              <Text style={styles.heroName} numberOfLines={1}>
                {displayName}
              </Text>
              <Text style={styles.heroSub}>
                {user?.phone ?? "Verified Account"}
              </Text>
            </View>
          </View>

          <View style={styles.heroFooter}>
            <TouchableOpacity
              style={styles.heroPrimaryBtn}
              activeOpacity={0.9}
              onPress={() => router.push("/explore")}
            >
              <Text style={styles.heroPrimaryBtnText}>+ Book a Service</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.heroSecondaryBtn}
              activeOpacity={0.85}
              onPress={() => router.push("/payables")}
            >
              <Text style={styles.heroSecondaryBtnText}>Payables</Text>
            </TouchableOpacity>
          </View>
        </Animated.View>

        <Text style={styles.sectionTitle}>Quick Actions</Text>

        <AnimatedActionCard
          index={0}
          title="Explore Services"
          badgeLabel="Browse"
          badgeStyle={styles.badgeIndigo}
          badgeTextStyle={styles.badgeIndigoText}
          description="Search categories, check pricing, and submit a new service request."
          onPress={() => router.push("/explore")}
        />

        <AnimatedActionCard
          index={1}
          title="My Requests"
          badgeLabel="Track"
          badgeStyle={styles.badgeIndigo}
          badgeTextStyle={styles.badgeIndigoText}
          description="View your submitted service requests, status updates, and request details."
          onPress={() => router.push("/requests")}
        />

        <AnimatedActionCard
          index={2}
          title="Pending Payables"
          badgeLabel="Due"
          badgeStyle={styles.badgeAmber}
          badgeTextStyle={styles.badgeAmberText}
          description="Review open requests or estimates and complete payment via Razorpay."
          onPress={() => router.push("/payables")}
        />

        <AnimatedActionCard
          index={3}
          title="Payment History & Receipts"
          badgeLabel="Records"
          badgeStyle={styles.badgeGreen}
          badgeTextStyle={styles.badgeGreenText}
          description="Inspect past transactions, payment status, and itemized receipts."
          onPress={() => router.push("/payments")}
        />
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
    marginBottom: 20,
    shadowColor: "#4f46e5",
    shadowOpacity: 0.22,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 6 },
    elevation: 4,
  },
  heroRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  avatar: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: "#3730a3",
    borderWidth: 1.5,
    borderColor: "#a5b4fc",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 14,
  },
  avatarText: {
    color: "#ffffff",
    fontSize: 20,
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
    fontWeight: "800",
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
    fontWeight: "700",
    fontSize: 13,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: "800",
    color: "#111827",
    marginBottom: 12,
  },
  actionCard: {
    backgroundColor: "#ffffff",
    borderWidth: 1,
    borderColor: "#e5e7eb",
    borderRadius: 18,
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
    fontWeight: "800",
    color: "#111827",
    flex: 1,
  },
  actionDesc: {
    fontSize: 13,
    color: "#6b7280",
    marginTop: 5,
    lineHeight: 18,
  },
  cardLinkHint: {
    fontSize: 12,
    fontWeight: "700",
    color: "#4f46e5",
    marginTop: 10,
  },
  badgeIndigo: {
    backgroundColor: "#eef2ff",
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 999,
  },
  badgeIndigoText: {
    fontSize: 11,
    fontWeight: "700",
    color: "#4f46e5",
  },
  badgeAmber: {
    backgroundColor: "#fef3c7",
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 999,
  },
  badgeAmberText: {
    fontSize: 11,
    fontWeight: "700",
    color: "#b45309",
  },
  badgeGreen: {
    backgroundColor: "#dcfce7",
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 999,
  },
  badgeGreenText: {
    fontSize: 11,
    fontWeight: "700",
    color: "#15803d",
  },
});