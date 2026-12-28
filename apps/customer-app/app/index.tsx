import React, { useEffect, useRef } from "react";
import {
  ActivityIndicator,
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Animated,
  Image,
} from "react-native";
import { Redirect, useRouter } from "expo-router";
import { useAuth } from "@/lib/auth";
import { Brand, Colors } from "@/constants/theme";

export default function IndexScreen() {
  const router = useRouter();
  const { user, loading, logout } = useAuth();

  const pulseAnim = useRef(new Animated.Value(0.96)).current;
  const cardAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.spring(pulseAnim, {
          toValue: 1.04,
          useNativeDriver: true,
          speed: 14,
          bounciness: 6,
        }),
        Animated.spring(pulseAnim, {
          toValue: 0.96,
          useNativeDriver: true,
          speed: 14,
          bounciness: 6,
        }),
      ])
    ).start();
  }, [pulseAnim]);

  useEffect(() => {
    if (!loading && user && user.role && user.role !== "CUSTOMER") {
      Animated.spring(cardAnim, {
        toValue: 1,
        useNativeDriver: true,
        speed: 18,
        bounciness: 6,
      }).start();
    }
  }, [loading, user, cardAnim]);

  if (loading) {
    return (
      <View style={styles.splashContainer}>
        <Animated.View
          style={[styles.splashLogo, { transform: [{ scale: pulseAnim }] }]}
        >
          <Image
            source={require("@/assets/images/icon.png")}
            style={styles.splashLogoImage}
            resizeMode="contain"
          />
        </Animated.View>
        <Text style={styles.splashTitle}>{Brand.name}</Text>
        <Text style={styles.splashSub}>Ambikapur Local Services</Text>
        <ActivityIndicator
          size="small"
          color={Brand.secondary}
          style={{ marginTop: 18 }}
        />
      </View>
    );
  }

  if (!user) {
    return <Redirect href="/login" />;
  }

  if (user.role && user.role !== "CUSTOMER") {
    return (
      <View style={styles.roleContainer}>
        <Animated.View
          style={[
            styles.roleCard,
            {
              opacity: cardAnim,
              transform: [
                {
                  translateY: cardAnim.interpolate({
                    inputRange: [0, 1],
                    outputRange: [16, 0],
                  }),
                },
              ],
            },
          ]}
        >
          <View style={styles.roleBadge}>
            <Text style={styles.roleBadgeText}>ROLE MISMATCH</Text>
          </View>
          <Text style={styles.roleTitle}>Customer Account Required</Text>
          <Text style={styles.roleDesc}>
            This app is for customer accounts (current role: {user.role}).
          </Text>
          <TouchableOpacity
            activeOpacity={0.9}
            onPress={async () => {
              await logout();
              router.replace("/login");
            }}
            style={styles.roleBtn}
          >
            <Text style={styles.roleBtnText}>Switch Account / Logout</Text>
          </TouchableOpacity>
        </Animated.View>
      </View>
    );
  }

  return <Redirect href="/home" />;
}

const styles = StyleSheet.create({
  splashContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: Colors.light.background,
    padding: 24,
  },
  splashLogo: {
    width: 80,
    height: 80,
    borderRadius: 24,
    backgroundColor: Colors.light.surface,
    borderWidth: 1.5,
    borderColor: "rgba(217, 119, 6, 0.45)",
    justifyContent: "center",
    alignItems: "center",
    overflow: "hidden",
    elevation: 4,
  },
  splashLogoImage: {
    width: 68,
    height: 68,
  },
  splashTitle: {
    marginTop: 14,
    fontSize: 22,
    fontWeight: "800",
    color: Colors.light.text,
  },
  splashSub: {
    marginTop: 3,
    fontSize: 13,
    fontWeight: "600",
    color: Colors.light.textSecondary,
  },
  roleContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 24,
    backgroundColor: Colors.light.background,
  },
  roleCard: {
    width: "100%",
    backgroundColor: Colors.light.surface,
    borderRadius: 22,
    padding: 22,
    borderWidth: 1,
    borderColor: Colors.light.border,
    alignItems: "center",
  },
  roleBadge: {
    backgroundColor: Brand.primarySoft,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    marginBottom: 10,
  },
  roleBadgeText: {
    color: "#b45309",
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 0.6,
  },
  roleTitle: {
    fontSize: 18,
    fontWeight: "800",
    color: Colors.light.text,
    textAlign: "center",
  },
  roleDesc: {
    marginTop: 8,
    fontSize: 14,
    color: Colors.light.textSecondary,
    textAlign: "center",
    lineHeight: 20,
  },
  roleBtn: {
    marginTop: 20,
    backgroundColor: Brand.ink,
    paddingHorizontal: 22,
    paddingVertical: 13,
    borderRadius: 14,
    width: "100%",
    alignItems: "center",
  },
  roleBtnText: {
    color: "#ffffff",
    fontWeight: "800",
    fontSize: 14,
  },
});
