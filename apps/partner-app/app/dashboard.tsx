import React, { useCallback, useEffect, useState } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  RefreshControl,
  ActivityIndicator,
} from "react-native";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useAuth } from "@/lib/auth";
import { apiRequest } from "@/lib/api";

type PartnerJobItem = {
  id: string;
  jobNumber: string;
  status: string;
  scheduledAt?: string | null;
  request?: {
    reference?: string;
    customerName?: string;
    customerAddress?: string | null;
    service?: {
      name?: string;
    } | null;
  } | null;
};

type TodaySummaryData = {
  totalCash?: string | number | null;
  totalUpi?: string | number | null;
  totalCollected?: string | number | null;
};

function getTodayDateString() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function extractJobs(raw: unknown): PartnerJobItem[] {
  if (Array.isArray(raw)) return raw as PartnerJobItem[];
  if (raw && typeof raw === "object") {
    const obj = raw as Record<string, unknown>;
    if (Array.isArray(obj.jobs)) return obj.jobs as PartnerJobItem[];
    if (Array.isArray(obj.data)) return obj.data as PartnerJobItem[];
    if (obj.data && typeof obj.data === "object") {
      const inner = obj.data as Record<string, unknown>;
      if (Array.isArray(inner.jobs)) return inner.jobs as PartnerJobItem[];
      if (Array.isArray(inner.items)) return inner.items as PartnerJobItem[];
    }
  }
  return [];
}

function unwrapSummary(raw: unknown): TodaySummaryData | null {
  if (!raw || typeof raw !== "object") return null;
  const obj = raw as Record<string, unknown>;
  if (obj.data && typeof obj.data === "object") {
    return obj.data as TodaySummaryData;
  }
  return obj as TodaySummaryData;
}

export default function PartnerDashboardScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { user, token, logout } = useAuth();

  const [jobs, setJobs] = useState<PartnerJobItem[]>([]);
  const [summary, setSummary] = useState<TodaySummaryData | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadDashboardData = useCallback(async () => {
    if (!token) {
      setLoading(false);
      setRefreshing(false);
      return;
    }

    const today = getTodayDateString();

    try {
      const [jobsRes, summaryRes] = await Promise.allSettled([
        apiRequest<unknown>("/api/v1/worker/jobs", { token }),
        apiRequest<unknown>(`/api/v1/worker/payments?date=${today}`, {
          token,
        }),
      ]);

      if (jobsRes.status === "fulfilled") {
        setJobs(extractJobs(jobsRes.value));
      } else {
        setJobs([]);
      }

      if (summaryRes.status === "fulfilled") {
        setSummary(unwrapSummary(summaryRes.value));
      } else {
        setSummary(null);
      }
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [token]);

  useEffect(() => {
    loadDashboardData();
  }, [loadDashboardData]);

  async function handleLogout() {
    await logout();
    router.replace("/login");
  }

  if (!user) {
    return null;
  }

  const activeJobs = jobs.filter(
    (j) => j.status !== "COMPLETED" && j.status !== "CANCELLED"
  );
  const completedCount = jobs.filter((j) => j.status === "COMPLETED").length;
  const priorityJob = activeJobs[0] ?? null;
  const totalCollected = summary?.totalCollected ?? 0;
  const totalCash = summary?.totalCash ?? 0;
  const totalUpi = summary?.totalUpi ?? 0;

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={{
        paddingTop: insets.top + 16,
        paddingBottom: insets.bottom + 32,
      }}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          tintColor="#0f766e"
          onRefresh={() => {
            setRefreshing(true);
            loadDashboardData();
          }}
        />
      }
    >
      {/* Top Partner Header */}
      <View style={styles.heroCard}>
        <View style={styles.heroTopRow}>
          <View style={styles.rolePill}>
            <Text style={styles.rolePillText}>1NEST FIELD PARTNER</Text>
          </View>

          <View style={styles.heroActions}>
            <TouchableOpacity onPress={() => router.push("/profile")}>
              <Text style={styles.profileLinkText}>Profile</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={handleLogout}>
              <Text style={styles.logoutText}>Logout</Text>
            </TouchableOpacity>
          </View>
        </View>

        <Text style={styles.welcomeTitle}>
          Namaste, {user.name ?? "Partner"}
        </Text>
        <Text style={styles.phoneSubtitle}>{user.phone}</Text>

        {loading ? (
          <ActivityIndicator
            size="small"
            color="#ffffff"
            style={{ marginTop: 14, alignSelf: "flex-start" }}
          />
        ) : (
          <View style={styles.heroMetricsRow}>
            <View style={styles.heroMetricBox}>
              <Text style={styles.heroMetricValue}>{activeJobs.length}</Text>
              <Text style={styles.heroMetricLabel}>Active Jobs</Text>
            </View>
            <View style={styles.heroMetricBox}>
              <Text style={styles.heroMetricValue}>{completedCount}</Text>
              <Text style={styles.heroMetricLabel}>Completed</Text>
            </View>
            <View style={styles.heroMetricBox}>
              <Text style={styles.heroMetricValue}>₹{String(totalCollected)}</Text>
              <Text style={styles.heroMetricLabel}>Today Collected</Text>
            </View>
          </View>
        )}
      </View>

      {/* Next Priority Job Card */}
      <View style={styles.sectionHeaderRow}>
        <Text style={styles.sectionTitle}>Next Priority Job</Text>
        <TouchableOpacity onPress={() => router.push("/jobs")}>
          <Text style={styles.linkAction}>All Jobs ({jobs.length}) →</Text>
        </TouchableOpacity>
      </View>

      {priorityJob ? (
        <TouchableOpacity
          style={styles.priorityCard}
          onPress={() => router.push(`/jobs/${priorityJob.id}`)}
        >
          <View style={styles.cardTopRow}>
            <Text style={styles.jobNum}>{priorityJob.jobNumber}</Text>
            <Text style={styles.statusChip}>
              {priorityJob.status.replaceAll("_", " ")}
            </Text>
          </View>
          <Text style={styles.priorityService}>
            {priorityJob.request?.service?.name ?? "Assigned Service"}
          </Text>
          {priorityJob.request?.customerName ? (
            <Text style={styles.priorityCustomer}>
              Customer: {priorityJob.request.customerName}
            </Text>
          ) : null}
          {priorityJob.request?.customerAddress ? (
            <Text style={styles.priorityAddress} numberOfLines={2}>
              {priorityJob.request.customerAddress}
            </Text>
          ) : null}
          <Text style={styles.openJobCta}>Open Job & Update Status →</Text>
        </TouchableOpacity>
      ) : (
        <View style={styles.emptyCard}>
          <Text style={styles.emptyTitle}>No active field job right now</Text>
          <Text style={styles.emptyDesc}>
            Pull down to refresh or tap My Jobs to check recent updates.
          </Text>
        </View>
      )}

      {/* Today's Collection Breakdown */}
      <View style={styles.sectionHeaderRow}>
        <Text style={styles.sectionTitle}>Today&apos;s Collection</Text>
        <TouchableOpacity onPress={() => router.push("/summary")}>
          <Text style={styles.linkAction}>Settlement →</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.collectionRow}>
        <View style={styles.miniStatCard}>
          <Text style={styles.miniLabel}>Cash Collected</Text>
          <Text style={styles.miniValue}>₹{String(totalCash)}</Text>
        </View>
        <View style={styles.miniStatCard}>
          <Text style={styles.miniLabel}>UPI Collected</Text>
          <Text style={styles.miniValue}>₹{String(totalUpi)}</Text>
        </View>
      </View>

      {/* Quick Actions */}
      <Text style={styles.sectionTitle}>Quick Actions</Text>

      <TouchableOpacity
        style={styles.menuCard}
        onPress={() => router.push("/jobs")}
      >
        <View style={styles.cardTopRow}>
          <Text style={styles.menuTitle}>My Jobs Queue</Text>
          <Text style={styles.badgeTeal}>Field Flow</Text>
        </View>
        <Text style={styles.menuDesc}>
          View assigned jobs, move status step-by-step, upload work photos, and
          collect payments.
        </Text>
      </TouchableOpacity>

      <TouchableOpacity
        style={styles.menuCard}
        onPress={() => router.push("/summary")}
      >
        <View style={styles.cardTopRow}>
          <Text style={styles.menuTitle}>Daily Summary & Settlement</Text>
          <Text style={styles.badgeTeal}>Accounts</Text>
        </View>
        <Text style={styles.menuDesc}>
          Review payment ledger for today and submit daily cash/UPI settlement.
        </Text>
      </TouchableOpacity>

      <TouchableOpacity
        style={styles.menuCard}
        onPress={() => router.push("/profile")}
      >
        <View style={styles.cardTopRow}>
          <Text style={styles.menuTitle}>Partner Profile & Account</Text>
          <Text style={styles.badgeTeal}>Profile</Text>
        </View>
        <Text style={styles.menuDesc}>
          View your partner ID, service zone, work stats, and manage sign-out.
        </Text>
      </TouchableOpacity>

      <TouchableOpacity
        style={styles.menuCard}
        onPress={() => router.push("/explore")}
      >
        <View style={styles.cardTopRow}>
          <Text style={styles.menuTitle}>Service Rates & SOP Guide</Text>
          <Text style={styles.badgeTeal}>Reference</Text>
        </View>
        <Text style={styles.menuDesc}>
          Search catalog services, check reference pricing, and follow field
          execution steps.
        </Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: 20,
    backgroundColor: "#f9fafb",
  },
  heroCard: {
    backgroundColor: "#0f766e",
    borderRadius: 20,
    padding: 18,
  },
  heroTopRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 8,
  },
  heroActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
  },
  rolePill: {
    backgroundColor: "rgba(255,255,255,0.18)",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  rolePillText: {
    color: "#ffffff",
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 0.4,
  },
  profileLinkText: {
    color: "#ffffff",
    fontWeight: "700",
    fontSize: 13,
  },
  logoutText: {
    color: "#fecaca",
    fontWeight: "700",
    fontSize: 13,
  },
  welcomeTitle: {
    color: "#ffffff",
    fontSize: 23,
    fontWeight: "bold",
    marginTop: 12,
  },
  phoneSubtitle: {
    color: "#ccfbf1",
    fontSize: 13,
    marginTop: 2,
  },
  heroMetricsRow: {
    flexDirection: "row",
    gap: 10,
    marginTop: 16,
  },
  heroMetricBox: {
    flex: 1,
    backgroundColor: "rgba(255,255,255,0.14)",
    borderRadius: 14,
    padding: 10,
  },
  heroMetricValue: {
    color: "#ffffff",
    fontSize: 17,
    fontWeight: "bold",
  },
  heroMetricLabel: {
    color: "#e6fffa",
    fontSize: 11,
    marginTop: 2,
  },
  sectionHeaderRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 20,
    marginBottom: 8,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: "#111827",
    marginTop: 18,
    marginBottom: 8,
  },
  linkAction: {
    color: "#0f766e",
    fontWeight: "700",
    fontSize: 13,
  },
  priorityCard: {
    backgroundColor: "#ffffff",
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: "#99f6e4",
  },
  cardTopRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 8,
  },
  jobNum: {
    color: "#0f766e",
    fontWeight: "700",
    fontSize: 13,
  },
  statusChip: {
    backgroundColor: "#fef3c7",
    color: "#b45309",
    fontSize: 11,
    fontWeight: "700",
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 999,
  },
  priorityService: {
    fontSize: 17,
    fontWeight: "700",
    color: "#111827",
    marginTop: 6,
  },
  priorityCustomer: {
    fontSize: 13,
    color: "#374151",
    marginTop: 4,
  },
  priorityAddress: {
    fontSize: 13,
    color: "#6b7280",
    marginTop: 3,
  },
  openJobCta: {
    marginTop: 12,
    color: "#0f766e",
    fontWeight: "700",
    fontSize: 13,
  },
  emptyCard: {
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
  collectionRow: {
    flexDirection: "row",
    gap: 12,
  },
  miniStatCard: {
    flex: 1,
    backgroundColor: "#ffffff",
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: "#e5e7eb",
  },
  miniLabel: {
    fontSize: 12,
    color: "#6b7280",
    fontWeight: "600",
  },
  miniValue: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#111827",
    marginTop: 4,
  },
  menuCard: {
    backgroundColor: "#ffffff",
    borderRadius: 16,
    padding: 16,
    marginTop: 10,
    borderWidth: 1,
    borderColor: "#e5e7eb",
  },
  menuTitle: {
    fontSize: 15,
    fontWeight: "700",
    color: "#111827",
    flex: 1,
  },
  badgeTeal: {
    fontSize: 11,
    fontWeight: "700",
    color: "#0f766e",
    backgroundColor: "#ccfbf1",
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 999,
  },
  menuDesc: {
    fontSize: 13,
    color: "#6b7280",
    marginTop: 5,
  },
});