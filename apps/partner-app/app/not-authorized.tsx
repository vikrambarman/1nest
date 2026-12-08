import React from "react";
import { View, Text, TouchableOpacity, StyleSheet } from "react-native";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useAuth } from "@/lib/auth";

export default function NotAuthorizedScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { user, logout } = useAuth();

  async function handleSwitchAccount() {
    await logout();
    router.replace("/login");
  }

  return (
    <View
      style={[
        styles.container,
        {
          paddingTop: insets.top + 24,
          paddingBottom: insets.bottom + 24,
        },
      ]}
    >
      <View style={styles.card}>
        <Text style={styles.badge}>ACCESS RESTRICTED</Text>
        <Text style={styles.title}>Partner Account Required</Text>
        <Text style={styles.desc}>
          You are signed in as{" "}
          <Text style={styles.bold}>{user?.name ?? user?.phone ?? "User"}</Text>{" "}
          with role <Text style={styles.bold}>{user?.role ?? "UNKNOWN"}</Text>.
          Only accounts with the <Text style={styles.bold}>WORKER</Text> role
          can access the 1nest Partner App.
        </Text>

        <TouchableOpacity style={styles.primaryBtn} onPress={handleSwitchAccount}>
          <Text style={styles.primaryBtnText}>Sign Out & Switch Account</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: "center",
    paddingHorizontal: 20,
    backgroundColor: "#f9fafb",
  },
  card: {
    backgroundColor: "#ffffff",
    borderRadius: 18,
    padding: 20,
    borderWidth: 1,
    borderColor: "#e5e7eb",
  },
  badge: {
    alignSelf: "flex-start",
    backgroundColor: "#fee2e2",
    color: "#b91c1c",
    fontSize: 11,
    fontWeight: "700",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    marginBottom: 12,
  },
  title: { fontSize: 22, fontWeight: "bold", color: "#111827" },
  desc: {
    marginTop: 8,
    fontSize: 14,
    lineHeight: 21,
    color: "#4b5563",
  },
  bold: { fontWeight: "700", color: "#111827" },
  primaryBtn: {
    marginTop: 20,
    backgroundColor: "#0f766e",
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: "center",
  },
  primaryBtnText: { color: "#ffffff", fontWeight: "700", fontSize: 14 },
});