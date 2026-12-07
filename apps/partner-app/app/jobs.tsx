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

type WorkerJob = {
  id: string;
  jobNumber: string;
  status: string;
  scheduledAt: string | null;
  request: {
    reference: string;
    customerName: string;
    customerPhone: string;
    customerAddress: string | null;
    service: {
      name: string;
    };
  };
};

export default function JobsScreen() {
  const router = useRouter();
  const { user, token, logout } = useAuth();

  const [jobs, setJobs] = useState<WorkerJob[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadJobs = useCallback(async () => {
    if (!token) return;

    setLoading(true);
    setError("");

    try {
      const data = await apiRequest<WorkerJob[]>("/api/v1/worker/jobs", {
        token,
      });

      setJobs(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load jobs");
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    loadJobs();
  }, [loadJobs]);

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
        <Text style={styles.title}>My Jobs</Text>

        <View style={{ flexDirection: "row", gap: 16 }}>
          <TouchableOpacity onPress={() => router.push("/summary")}>
            <Text style={styles.logout}>Summary</Text>
          </TouchableOpacity>

          <TouchableOpacity onPress={handleLogout}>
            <Text style={styles.logout}>Logout</Text>
          </TouchableOpacity>
        </View>
      </View>

      <Text style={styles.subtitle}>
        Worker: {user.name ?? user.phone}
      </Text>

      {loading ? (
        <ActivityIndicator size="large" style={{ marginTop: 24 }} />
      ) : error ? (
        <Text style={styles.error}>{error}</Text>
      ) : jobs.length === 0 ? (
        <Text style={styles.empty}>No jobs assigned.</Text>
      ) : (
        <FlatList
          data={jobs}
          keyExtractor={(item) => item.id}
          contentContainerStyle={{ paddingBottom: 24 }}
          renderItem={({ item }) => (
            <TouchableOpacity
              style={styles.card}
              onPress={() => router.push(`/jobs/${item.id}`)}
            >
              <Text style={styles.jobNumber}>{item.jobNumber}</Text>
              <Text style={styles.service}>
                {item.request.service.name}
              </Text>
              <Text style={styles.customer}>
                {item.request.customerName}
              </Text>
              <Text style={styles.status}>{item.status}</Text>
            </TouchableOpacity>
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
  jobNumber: {
    color: "#0f766e",
    fontWeight: "600",
  },
  service: {
    fontSize: 16,
    fontWeight: "600",
    marginTop: 4,
  },
  customer: {
    marginTop: 4,
    color: "#4b5563",
  },
  status: {
    marginTop: 4,
    color: "#6b7280",
  },
  error: {
    marginTop: 16,
    color: "#dc2626",
  },
  empty: {
    marginTop: 16,
    color: "#6b7280",
  },
});