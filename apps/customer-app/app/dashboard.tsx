import React, { useCallback, useEffect, useState } from "react";
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
} from "react-native";
import { useRouter } from "expo-router";
import { useAuth } from "@/lib/auth";
import { apiRequest } from "@/lib/api";

type CustomerRequest = {
  id: string;
  reference: string;
  status: string;
  createdAt: string;
  service: {
    name: string;
    slug: string;
  };
};

export default function DashboardScreen() {
  const router = useRouter();
  const { user, token, logout } = useAuth();

  const [requests, setRequests] = useState<CustomerRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadRequests = useCallback(async () => {
    if (!token) {
      return;
    }

    setLoading(true);
    setError("");

    try {
      const data = await apiRequest<CustomerRequest[]>(
        "/api/v1/customer/requests",
        { token }
      );

      setRequests(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load requests");
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    loadRequests();
  }, [loadRequests]);

  async function handleLogout() {
    await logout();
    router.replace("/login");
  }

  if (!user) {
    return null;
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View style={styles.actions}>
          <TouchableOpacity
            style={styles.actionCard}
            onPress={() => router.push("/payables")}
          >
            <Text style={styles.actionText}>Payables</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.actionCard}
            onPress={() => router.push("/payments")}
          >
            <Text style={styles.actionText}>Payments</Text>
          </TouchableOpacity>
        </View>
        <Text style={styles.title}>My Requests</Text>

        <TouchableOpacity onPress={handleLogout}>
          <Text style={styles.logout}>Logout</Text>
        </TouchableOpacity>
      </View>

      <Text style={styles.subtitle}>
        Welcome, {user.name ?? user.phone}
      </Text>

      {loading ? (
        <ActivityIndicator size="large" style={{ marginTop: 24 }} />
      ) : error ? (
        <Text style={styles.error}>{error}</Text>
      ) : requests.length === 0 ? (
        <Text style={styles.empty}>No requests found.</Text>
      ) : (
        <FlatList
          data={requests}
          keyExtractor={(item) => item.id}
          contentContainerStyle={{ paddingBottom: 24 }}
          renderItem={({ item }) => (
            <View style={styles.card}>
              <Text style={styles.reference}>{item.reference}</Text>
              <Text style={styles.service}>{item.service.name}</Text>
              <Text style={styles.status}>{item.status}</Text>
              <Text style={styles.date}>
                {new Date(item.createdAt).toLocaleString()}
              </Text>
            </View>
          )}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 20,
    backgroundColor: "#f9fafb",
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  title: {
    fontSize: 24,
    fontWeight: "bold",
  },
  subtitle: {
    marginTop: 4,
    color: "#4b5563",
  },
  logout: {
    color: "#dc2626",
    fontWeight: "600",
  },
  card: {
    backgroundColor: "#ffffff",
    borderRadius: 16,
    padding: 16,
    marginTop: 12,
    borderWidth: 1,
    borderColor: "#e5e7eb",
  },
  reference: {
    color: "#4f46e5",
    fontWeight: "600",
  },
  service: {
    fontSize: 16,
    fontWeight: "600",
    marginTop: 4,
  },
  status: {
    marginTop: 4,
    color: "#6b7280",
  },
  date: {
    marginTop: 4,
    fontSize: 12,
    color: "#9ca3af",
  },
  error: {
    marginTop: 16,
    color: "#dc2626",
  },
  empty: {
    marginTop: 16,
    color: "#6b7280",
  },
  actions: {
  flexDirection: "row",
  gap: 12,
  marginTop: 16,
},
actionCard: {
  flex: 1,
  backgroundColor: "#4f46e5",
  borderRadius: 12,
  paddingVertical: 14,
  alignItems: "center",
},
actionText: {
  color: "#ffffff",
  fontWeight: "600",
},
});