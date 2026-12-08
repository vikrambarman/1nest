import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  Alert,
  RefreshControl,
  ActivityIndicator,
  ScrollView,
} from "react-native";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useAuth } from "@/lib/auth";
import { apiRequest } from "@/lib/api";

type CollectionPayment = {
  id: string;
  paymentNumber: string;
  amount: string | number;
  method: string;
  paidAt: string | null;
  request: {
    reference: string;
    service: {
      name: string;
    };
  } | null;
  job: {
    jobNumber: string;
  } | null;
};

type CollectionSummary = {
  payments: CollectionPayment[];
  totalCash: string | number | null;
  totalUpi: string | number | null;
  totalCollected: string | number | null;
  settled?: boolean;
};

type MethodFilter = "ALL" | "CASH" | "UPI";

const METHOD_FILTERS: MethodFilter[] = ["ALL", "CASH", "UPI"];

function getToday() {
  const date = new Date();
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

function unwrapSummary(raw: unknown): CollectionSummary | null {
  if (!raw || typeof raw !== "object") return null;
  const obj = raw as Record<string, unknown>;
  const target =
    obj.data && typeof obj.data === "object"
      ? (obj.data as Record<string, unknown>)
      : obj;

  return {
    payments: Array.isArray(target.payments)
      ? (target.payments as CollectionPayment[])
      : [],
    totalCash: (target.totalCash as string | number | null) ?? 0,
    totalUpi: (target.totalUpi as string | number | null) ?? 0,
    totalCollected: (target.totalCollected as string | number | null) ?? 0,
    settled: Boolean(target.settled),
  };
}

export default function SummaryScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { token } = useAuth();

  const [date] = useState(getToday());
  const [summary, setSummary] = useState<CollectionSummary | null>(null);
  const [methodFilter, setMethodFilter] = useState<MethodFilter>("ALL");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const loadSummary = useCallback(async () => {
    if (!token) {
      setLoading(false);
      setRefreshing(false);
      return;
    }

    setError("");

    try {
      const data = await apiRequest<unknown>(
        `/api/v1/worker/payments?date=${date}`,
        { token }
      );
      setSummary(unwrapSummary(data));
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to load daily summary"
      );
      setSummary(null);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [date, token]);

  useEffect(() => {
    loadSummary();
  }, [loadSummary]);

  const filteredPayments = useMemo(() => {
    const list = summary?.payments ?? [];
    if (methodFilter === "ALL") return list;
    return list.filter(
      (item) => (item.method ?? "").toUpperCase() === methodFilter
    );
  }, [summary, methodFilter]);

  function confirmAndSubmitSettlement() {
    if (!token || submitting) return;

    Alert.alert(
      "Submit Daily Settlement",
      `Submit collection settlement for ${date} (Total: ₹${
        summary?.totalCollected ?? 0
      })?`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Submit",
          onPress: async () => {
            setSubmitting(true);
            try {
              await apiRequest("/api/v1/worker/settlements/submit", {
                method: "POST",
                token,
                body: { date },
              });
              await loadSummary();
              Alert.alert("Success", "Daily settlement submitted");
            } catch (err) {
              Alert.alert(
                "Error",
                err instanceof Error
                  ? err.message
                  : "Unable to submit settlement"
              );
            } finally {
              setSubmitting(false);
            }
          },
        },
      ]
    );
  }

  return (
    <View
      style={[
        styles.container,
        {
          paddingTop: insets.top + 16,
          paddingBottom: insets.bottom + 16,
        },
      ]}
    >
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() =>
            router.canGoBack() ? router.back() : router.replace("/dashboard")
          }
        >
          <Text style={styles.back}>← Back</Text>
        </TouchableOpacity>

        <View style={styles.headerLinks}>
          <TouchableOpacity onPress={() => router.push("/jobs")}>
            <Text style={styles.back}>Jobs</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={() => router.push("/profile")}>
            <Text style={styles.back}>Profile</Text>
          </TouchableOpacity>
        </View>
      </View>

      <View style={styles.titleRow}>
        <View>
          <Text style={styles.title}>Daily Summary</Text>
          <Text style={styles.date}>Date: {date}</Text>
        </View>
        {summary?.settled ? (
          <Text style={styles.settledBadge}>SETTLED</Text>
        ) : null}
      </View>

      {/* Collection Totals Card */}
      <View style={styles.summaryCard}>
        <View style={styles.breakdownRow}>
          <View style={styles.breakdownBox}>
            <Text style={styles.breakdownLabel}>Cash</Text>
            <Text style={styles.breakdownValue}>
              ₹{summary?.totalCash ?? 0}
            </Text>
          </View>
          <View style={styles.breakdownBox}>
            <Text style={styles.breakdownLabel}>UPI</Text>
            <Text style={styles.breakdownValue}>
              ₹{summary?.totalUpi ?? 0}
            </Text>
          </View>
        </View>

        <View style={styles.totalRow}>
          <Text style={styles.totalLabel}>Total Collected</Text>
          <Text style={styles.totalAmount}>
            ₹{summary?.totalCollected ?? 0}
          </Text>
        </View>
      </View>

      <TouchableOpacity
        style={[styles.submit, submitting && styles.disabled]}
        onPress={confirmAndSubmitSettlement}
        disabled={submitting}
      >
        <Text style={styles.submitText}>
          {submitting ? "Submitting..." : "Submit Daily Settlement"}
        </Text>
      </TouchableOpacity>

      {/* Payment Method Filter */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.filterScroll}
        contentContainerStyle={styles.filterRow}
      >
        {METHOD_FILTERS.map((tab) => {
          const active = methodFilter === tab;
          return (
            <TouchableOpacity
              key={tab}
              style={[styles.filterChip, active && styles.filterChipActive]}
              onPress={() => setMethodFilter(tab)}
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
              loadSummary();
            }}
          >
            <Text style={styles.retryBtnText}>Retry</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <FlatList
          data={filteredPayments}
          keyExtractor={(item) => item.id}
          contentContainerStyle={{ paddingBottom: 24 }}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              tintColor="#0f766e"
              onRefresh={() => {
                setRefreshing(true);
                loadSummary();
              }}
            />
          }
          ListEmptyComponent={
            <View style={styles.card}>
              <Text style={styles.emptyTitle}>No collections recorded</Text>
              <Text style={styles.emptyDesc}>
                Collected payments for {date} will appear here.
              </Text>
            </View>
          }
          renderItem={({ item }) => (
            <View style={styles.card}>
              <View style={styles.itemTop}>
                <Text style={styles.paymentNumber}>{item.paymentNumber}</Text>
                <Text style={styles.methodPill}>{item.method}</Text>
              </View>

              <Text style={styles.itemMeta}>
                {item.job?.jobNumber ?? item.request?.reference ?? "Payment"}
              </Text>

              <Text style={styles.itemMeta}>
                {item.request?.service?.name ?? "Service"}
              </Text>

              <Text style={styles.amount}>₹{item.amount}</Text>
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
    paddingHorizontal: 20,
    backgroundColor: "#f9fafb",
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
  },
  headerLinks: {
    flexDirection: "row",
    gap: 16,
  },
  back: {
    color: "#0f766e",
    fontWeight: "600",
    fontSize: 14,
  },
  titleRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
  },
  title: {
    fontSize: 24,
    fontWeight: "bold",
    color: "#111827",
  },
  date: {
    color: "#6b7280",
    marginTop: 2,
    fontSize: 13,
  },
  settledBadge: {
    backgroundColor: "#dcfce7",
    color: "#15803d",
    fontSize: 11,
    fontWeight: "700",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  summaryCard: {
    backgroundColor: "#ffffff",
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: "#e5e7eb",
  },
  breakdownRow: {
    flexDirection: "row",
    gap: 12,
  },
  breakdownBox: {
    flex: 1,
    backgroundColor: "#f9fafb",
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: "#f3f4f6",
  },
  breakdownLabel: {
    fontSize: 12,
    color: "#6b7280",
    fontWeight: "600",
  },
  breakdownValue: {
    fontSize: 17,
    fontWeight: "bold",
    color: "#111827",
    marginTop: 4,
  },
  totalRow: {
    marginTop: 14,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: "#f3f4f6",
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  totalLabel: {
    fontSize: 14,
    fontWeight: "700",
    color: "#374151",
  },
  totalAmount: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#0f766e",
  },
  submit: {
    backgroundColor: "#0f766e",
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: "center",
    marginTop: 14,
  },
  disabled: {
    opacity: 0.6,
  },
  submitText: {
    color: "#ffffff",
    fontWeight: "700",
    fontSize: 14,
  },
  filterScroll: {
    marginTop: 14,
    marginBottom: 4,
    maxHeight: 40,
  },
  filterRow: {
    gap: 8,
    alignItems: "center",
  },
  filterChip: {
    paddingHorizontal: 13,
    paddingVertical: 6,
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
  itemTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  paymentNumber: {
    fontWeight: "700",
    color: "#0f766e",
    fontSize: 13,
  },
  methodPill: {
    backgroundColor: "#f0fdfa",
    color: "#0f766e",
    fontSize: 11,
    fontWeight: "700",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
  },
  itemMeta: {
    color: "#374151",
    marginTop: 4,
    fontSize: 13,
  },
  amount: {
    marginTop: 8,
    fontWeight: "bold",
    color: "#111827",
    fontSize: 16,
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