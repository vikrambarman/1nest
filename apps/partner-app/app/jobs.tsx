import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  RefreshControl,
  TextInput,
  ScrollView,
} from "react-native";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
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

type FilterTab = "ALL" | "ACTIVE" | "COMPLETED" | "CANCELLED";

const FILTER_TABS: FilterTab[] = ["ALL", "ACTIVE", "COMPLETED", "CANCELLED"];

function extractJobsList(raw: unknown): WorkerJob[] {
  if (Array.isArray(raw)) return raw as WorkerJob[];
  if (raw && typeof raw === "object") {
    const obj = raw as Record<string, unknown>;
    if (Array.isArray(obj.jobs)) return obj.jobs as WorkerJob[];
    if (Array.isArray(obj.data)) return obj.data as WorkerJob[];
    if (obj.data && typeof obj.data === "object") {
      const inner = obj.data as Record<string, unknown>;
      if (Array.isArray(inner.jobs)) return inner.jobs as WorkerJob[];
      if (Array.isArray(inner.items)) return inner.items as WorkerJob[];
    }
  }
  return [];
}

function getStatusBadgeStyle(status: string) {
  switch (status) {
    case "COMPLETED":
      return { bg: "#dcfce7", text: "#15803d" };
    case "CANCELLED":
      return { bg: "#fee2e2", text: "#b91c1c" };
    case "IN_PROGRESS":
    case "ARRIVED":
      return { bg: "#fef3c7", text: "#b45309" };
    default:
      return { bg: "#ccfbf1", text: "#0f766e" };
  }
}

export default function JobsScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { user, token } = useAuth();

  const [jobs, setJobs] = useState<WorkerJob[]>([]);
  const [search, setSearch] = useState("");
  const [selectedFilter, setSelectedFilter] = useState<FilterTab>("ALL");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  const loadJobs = useCallback(async () => {
    if (!token) {
      setLoading(false);
      setRefreshing(false);
      return;
    }

    setError("");

    try {
      const data = await apiRequest<unknown>("/api/v1/worker/jobs", {
        token,
      });
      setJobs(extractJobsList(data));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load jobs");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [token]);

  useEffect(() => {
    loadJobs();
  }, [loadJobs]);

  const activeCount = useMemo(
    () =>
      jobs.filter((j) => j.status !== "COMPLETED" && j.status !== "CANCELLED")
        .length,
    [jobs]
  );

  const completedCount = useMemo(
    () => jobs.filter((j) => j.status === "COMPLETED").length,
    [jobs]
  );

  const filteredJobs = useMemo(() => {
    const q = search.trim().toLowerCase();

    return jobs.filter((item) => {
      if (selectedFilter === "ACTIVE") {
        if (item.status === "COMPLETED" || item.status === "CANCELLED") {
          return false;
        }
      } else if (selectedFilter === "COMPLETED") {
        if (item.status !== "COMPLETED") return false;
      } else if (selectedFilter === "CANCELLED") {
        if (item.status !== "CANCELLED") return false;
      }

      if (!q) return true;

      const haystack = [
        item.jobNumber,
        item.status,
        item.request?.reference,
        item.request?.customerName,
        item.request?.customerPhone,
        item.request?.customerAddress,
        item.request?.service?.name,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      return haystack.includes(q);
    });
  }, [jobs, search, selectedFilter]);

  if (!user) {
    return null;
  }

  return (
    <View
      style={[
        styles.container,
        {
          paddingTop: insets.top + 16,
          paddingBottom: insets.bottom + 12,
        },
      ]}
    >
      <View style={styles.header}>
        <View>
          <Text style={styles.title}>My Jobs</Text>
          <Text style={styles.subtitle}>
            {activeCount} active • {completedCount} completed
          </Text>
        </View>

        <View style={styles.headerLinks}>
          <TouchableOpacity onPress={() => router.push("/summary")}>
            <Text style={styles.navLink}>Summary</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={() => router.push("/profile")}>
            <Text style={styles.navLink}>Profile</Text>
          </TouchableOpacity>
        </View>
      </View>

      <TextInput
        style={styles.searchInput}
        value={search}
        onChangeText={setSearch}
        placeholder="Search by job #, customer, phone, or service..."
        placeholderTextColor="#9ca3af"
      />

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.filterScroll}
        contentContainerStyle={styles.filterRow}
      >
        {FILTER_TABS.map((tab) => {
          const active = selectedFilter === tab;
          return (
            <TouchableOpacity
              key={tab}
              style={[styles.filterChip, active && styles.filterChipActive]}
              onPress={() => setSelectedFilter(tab)}
            >
              <Text
                style={[styles.filterText, active && styles.filterTextActive]}
              >
                {tab}
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      {loading ? (
        <ActivityIndicator
          size="large"
          color="#0f766e"
          style={{ marginTop: 24 }}
        />
      ) : error ? (
        <View style={styles.card}>
          <Text style={styles.error}>{error}</Text>
          <TouchableOpacity
            style={styles.retryBtn}
            onPress={() => {
              setLoading(true);
              loadJobs();
            }}
          >
            <Text style={styles.retryBtnText}>Retry</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <FlatList
          data={filteredJobs}
          keyExtractor={(item) => item.id}
          contentContainerStyle={{ paddingBottom: 24 }}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              tintColor="#0f766e"
              onRefresh={() => {
                setRefreshing(true);
                loadJobs();
              }}
            />
          }
          ListEmptyComponent={
            <View style={styles.emptyCard}>
              <Text style={styles.emptyTitle}>No matching jobs</Text>
              <Text style={styles.emptyDesc}>
                Pull down to refresh or change your search/status filter.
              </Text>
            </View>
          }
          renderItem={({ item }) => {
            const badge = getStatusBadgeStyle(item.status);
            return (
              <TouchableOpacity
                style={styles.card}
                onPress={() => router.push(`/jobs/${item.id}`)}
              >
                <View style={styles.cardTop}>
                  <Text style={styles.jobNumber}>{item.jobNumber}</Text>
                  <Text
                    style={[
                      styles.statusBadge,
                      { backgroundColor: badge.bg, color: badge.text },
                    ]}
                  >
                    {item.status.replaceAll("_", " ")}
                  </Text>
                </View>

                <Text style={styles.service}>
                  {item.request?.service?.name ?? "Service Job"}
                </Text>

                <Text style={styles.customer}>
                  {item.request?.customerName} • {item.request?.customerPhone}
                </Text>

                {item.request?.customerAddress ? (
                  <Text style={styles.address} numberOfLines={2}>
                    {item.request.customerAddress}
                  </Text>
                ) : null}

                <View style={styles.cardFooter}>
                  <Text style={styles.refText}>
                    Ref: {item.request?.reference ?? "-"}
                  </Text>
                  <Text style={styles.openText}>Manage Job →</Text>
                </View>
              </TouchableOpacity>
            );
          }}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: 20,
    backgroundColor: "#f9fafb",
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  headerLinks: {
    flexDirection: "row",
    gap: 14,
  },
  title: {
    fontSize: 24,
    fontWeight: "bold",
    color: "#111827",
  },
  subtitle: {
    marginTop: 2,
    fontSize: 13,
    color: "#4b5563",
    fontWeight: "600",
  },
  navLink: {
    color: "#0f766e",
    fontWeight: "700",
    fontSize: 14,
  },
  searchInput: {
    marginTop: 14,
    backgroundColor: "#ffffff",
    borderWidth: 1,
    borderColor: "#d1d5db",
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 11,
    color: "#111827",
    fontSize: 14,
  },
  filterScroll: {
    marginTop: 10,
    marginBottom: 4,
    maxHeight: 42,
  },
  filterRow: {
    gap: 8,
    alignItems: "center",
    paddingRight: 8,
  },
  filterChip: {
    paddingHorizontal: 13,
    paddingVertical: 7,
    borderRadius: 999,
    backgroundColor: "#ffffff",
    borderWidth: 1,
    borderColor: "#d1d5db",
  },
  filterChipActive: {
    backgroundColor: "#0f766e",
    borderColor: "#0f766e",
  },
  filterText: {
    fontSize: 12,
    fontWeight: "700",
    color: "#374151",
  },
  filterTextActive: {
    color: "#ffffff",
  },
  card: {
    backgroundColor: "#ffffff",
    borderRadius: 16,
    padding: 16,
    marginTop: 12,
    borderWidth: 1,
    borderColor: "#e5e7eb",
  },
  cardTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 8,
  },
  jobNumber: {
    color: "#0f766e",
    fontWeight: "700",
    fontSize: 13,
  },
  statusBadge: {
    fontSize: 11,
    fontWeight: "700",
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 999,
  },
  service: {
    fontSize: 16,
    fontWeight: "700",
    color: "#111827",
    marginTop: 6,
  },
  customer: {
    marginTop: 4,
    color: "#4b5563",
    fontSize: 13,
  },
  address: {
    marginTop: 4,
    color: "#6b7280",
    fontSize: 13,
  },
  cardFooter: {
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: "#f3f4f6",
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  refText: {
    fontSize: 12,
    color: "#6b7280",
    fontWeight: "600",
  },
  openText: {
    fontSize: 13,
    color: "#0f766e",
    fontWeight: "700",
  },
  error: {
    color: "#dc2626",
    fontSize: 14,
  },
  retryBtn: {
    marginTop: 12,
    alignSelf: "flex-start",
    backgroundColor: "#0f766e",
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 10,
  },
  retryBtnText: {
    color: "#ffffff",
    fontWeight: "600",
    fontSize: 13,
  },
  emptyCard: {
    marginTop: 16,
    backgroundColor: "#ffffff",
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: "#e5e7eb",
  },
  emptyTitle: {
    fontSize: 14,
    fontWeight: "700",
    color: "#111827",
  },
  emptyDesc: {
    fontSize: 13,
    color: "#6b7280",
    marginTop: 4,
  },
});