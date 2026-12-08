// apps/customer-app/app/index.tsx
import React from "react";
import { ActivityIndicator, View, Text, TouchableOpacity } from "react-native";
import { Redirect, useRouter } from "expo-router";
import { useAuth } from "@/lib/auth";

export default function IndexScreen() {
  const router = useRouter();
  const { user, loading, logout } = useAuth();

  if (loading) {
    return (
      <View
        style={{
          flex: 1,
          justifyContent: "center",
          alignItems: "center",
          backgroundColor: "#f8fafc",
        }}
      >
        <ActivityIndicator size="large" color="#0f766e" />
      </View>
    );
  }

  if (!user) {
    return <Redirect href="/login" />;
  }

  if (user.role && user.role !== "CUSTOMER") {
    return (
      <View
        style={{
          flex: 1,
          justifyContent: "center",
          alignItems: "center",
          padding: 24,
          backgroundColor: "#f8fafc",
        }}
      >
        <Text style={{ fontSize: 18, fontWeight: "700", color: "#0f172a" }}>
          Customer Account Required
        </Text>
        <Text
          style={{
            marginTop: 8,
            fontSize: 14,
            color: "#475569",
            textAlign: "center",
          }}
        >
          This app is for customer accounts (current role: {user.role}).
        </Text>
        <TouchableOpacity
          onPress={async () => {
            await logout();
            router.replace("/login");
          }}
          style={{
            marginTop: 18,
            backgroundColor: "#0f766e",
            paddingHorizontal: 20,
            paddingVertical: 12,
            borderRadius: 12,
          }}
        >
          <Text style={{ color: "#ffffff", fontWeight: "700" }}>
            Switch Account / Logout
          </Text>
        </TouchableOpacity>
      </View>
    );
  }

  return <Redirect href="/home" />;
}