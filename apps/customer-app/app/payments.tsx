import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  RefreshControl,
} from "react-native";
import { useRouter } from "expo-router";
import { ScreenContainer } from "@/components/ScreenContainer";
import { useAuth } from "@/lib/auth";
import { fetchCustomerPayments } from "@/lib/payments";
import type { CustomerPaymentItem } from "@/lib/payment-types";

type StatusFilter = "ALL" | "SUCCESS" | "INITIATED" | "FAILED";

const FILTERS: StatusFilter[] = ["ALL", "SUCCESS", "INITIATED", "FAILED"];

export default function PaymentsScreen() {
  const router = useRouter();
  const { token } = useAuth();

  const [payments, setPayments] = useState<CustomerPaymentItem[]>([]);
  const [selectedFilter, setSelectedFilter] = useState<StatusFilter>("ALL");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadPayments = useCallback(async () => {
    if (!token) {
      setLoading(false);
      return;
    }

    setLoading(true);

    try {
      const data = await fetchCustomerPayments(token);
      setPayments(data);
    } catch {
      setPayments([]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [token]);

  useEffect(() => {
    loadPayments();
  }, [loadPayments]);

  function handleBack() {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace("/dashboard");
    }
  }

  const summary = useMemo(() => {
    const successful = payments.filter((p) => p.status === "SUCCESS");
    const totalPaid = successful.reduce(
      (sum, p) => sum + (Number(p.amount) || 0),
      0
    );
    return {
      totalCount: payments.length,
      successCount: successful.length,
      totalPaid,
    };
  }, [payments]);

  const filteredPayments = useMemo(() => {
    if (selectedFilter === "ALL") return payments;
    return payments.filter((p) => p.status === selectedFilter);
  }, [payments, selectedFilter]);

  return (
    <ScreenContainer backgroundColor="#f9fafb">
      <View style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity onPress={handleBack} style={styles.headerBtn}>
            <Text style={styles.back}>← Back</Text>
          </TouchableOpacity>

          <Text style={styles.headerTitle}>My Payments</Text>

          <TouchableOpacity
            onPress={() => router.push("/payables")}
            style={styles.payablesChip}
          >
            <Text style={styles.payablesChipText}>Payables</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.summaryCard}>
          <View>
            <Text style={styles.summaryLabel}>TOTAL PAID</Text>
            <Text style={styles.summaryAmount}>
              ₹{summary.totalPaid.toLocaleString("en-IN")}
            </Text>
          </View>
          <View style={styles.summaryRight}>
            <Text style={styles.summaryCountLabel}>Transactions</Text>
            <Text style={styles.summaryCountValue}>
              {summary.successCount} / {summary.totalCount} paid
            </Text>
          </View>
        </View>

        <View style={styles.filterRow}>
          {FILTERS.map((filter) => {
            const active = selectedFilter === filter;
            return (
              <TouchableOpacity
                key={filter}
                style={[styles.filterChip, active && styles.filterChipActive]}
                onPress={() => setSelectedFilter(filter)}
              >
                <Text
                  style={[
                    styles.filterChipText,
                    active && styles.filterChipTextActive,
                  ]}
                >
                  {filter === "ALL" ? "All" : filter}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {loading ? (
          <ActivityIndicator
            size="large"
            color="#4f46e5"
            style={{ marginTop: 28 }}
          />
        ) : filteredPayments.length === 0 ? (
          <View style={styles.emptyCard}>
            <Text style={styles.emptyTitle}>No payments found</Text>
            <Text style={styles.emptySub}>
              {selectedFilter === "ALL"
                ? "Completed or initiated payments will appear here."
                : `No payments in ${selectedFilter} status.`}
            </Text>
          </View>
        ) : (
          <FlatList
            data={filteredPayments}
            keyExtractor={(item) => item.id}
            contentContainerStyle={{ paddingBottom: 28 }}
            refreshControl={
              <RefreshControl
                refreshing={refreshing}
                tintColor="#4f46e5"
                onRefresh={() => {
                  setRefreshing(true);
                  loadPayments();
                }}
              />
            }
            renderItem={({ item }) => {
              const isSuccess = item.status === "SUCCESS";
              const isFailed = item.status === "FAILED";

              return (
                <TouchableOpacity
                  style={styles.card}
                  activeOpacity={0.85}
                  onPress={() => router.push(`/receipt/${item.id}`)}
                >
                  <View style={styles.row}>
                    <Text style={styles.paymentNumber}>
                      {item.paymentNumber}
                    </Text>

                    <View
                      style={[
                        styles.statusBadge,
                        isSuccess && styles.successBadge,
                        isFailed && styles.failedBadge,
                      ]}
                    >
                      <Text
                        style={[
                          styles.statusText,
                          isSuccess && styles.successStatus,
                          isFailed && styles.failedStatus,
                        ]}
                      >
                        {item.status}
                      </Text>
                    </View>
                  </View>

                  <Text style={styles.service}>
                    {item.request?.service.name ??
                      item.estimate?.estimateNumber ??
                      "Payment"}
                  </Text>

                  <View style={styles.cardFooter}>
                    <Text style={styles.amount}>₹{item.amount}</Text>
                    <Text style={styles.receiptLink}>View Receipt →</Text>
                  </View>
                </TouchableOpacity>
              );
            }}
          />
        )}
      </View>
    </ScreenContainer>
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
    marginBottom: 14,
  },
  headerBtn: {
    paddingVertical: 4,
    paddingRight: 8,
  },
  back: {
    color: "#4f46e5",
    fontWeight: "600",
    fontSize: 14,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#111827",
  },
  payablesChip: {
    backgroundColor: "#eef2ff",
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  payablesChipText: {
    color: "#4f46e5",
    fontWeight: "600",
    fontSize: 12,
  },
  summaryCard: {
    backgroundColor: "#4f46e5",
    borderRadius: 18,
    padding: 16,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 14,
  },
  summaryLabel: {
    color: "#c7d2fe",
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 0.8,
  },
  summaryAmount: {
    color: "#ffffff",
    fontSize: 24,
    fontWeight: "bold",
    marginTop: 4,
  },
  summaryRight: {
    alignItems: "flex-end",
  },
  summaryCountLabel: {
    color: "#e0e7ff",
    fontSize: 12,
  },
  summaryCountValue: {
    color: "#ffffff",
    fontSize: 14,
    fontWeight: "700",
    marginTop: 3,
  },
  filterRow: {
    flexDirection: "row",
    gap: 8,
    marginBottom: 8,
  },
  filterChip: {
    backgroundColor: "#ffffff",
    borderWidth: 1,
    borderColor: "#e5e7eb",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
  },
  filterChipActive: {
    backgroundColor: "#4f46e5",
    borderColor: "#4f46e5",
  },
  filterChipText: {
    color: "#374151",
    fontSize: 12,
    fontWeight: "600",
  },
  filterChipTextActive: {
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
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 8,
  },
  paymentNumber: {
    color: "#4f46e5",
    fontWeight: "700",
    fontSize: 14,
  },
  statusBadge: {
    backgroundColor: "#f3f4f6",
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 999,
  },
  successBadge: {
    backgroundColor: "#dcfce7",
  },
  failedBadge: {
    backgroundColor: "#fee2e2",
  },
  statusText: {
    color: "#4b5563",
    fontSize: 11,
    fontWeight: "700",
  },
  successStatus: {
    color: "#15803d",
  },
  failedStatus: {
    color: "#dc2626",
  },
  service: {
    marginTop: 8,
    fontSize: 15,
    fontWeight: "600",
    color: "#111827",
  },
  cardFooter: {
    marginTop: 10,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  amount: {
    fontSize: 17,
    fontWeight: "bold",
    color: "#111827",
  },
  receiptLink: {
    fontSize: 12,
    fontWeight: "600",
    color: "#4f46e5",
  },
  emptyCard: {
    marginTop: 16,
    backgroundColor: "#ffffff",
    borderRadius: 16,
    padding: 18,
    borderWidth: 1,
    borderColor: "#e5e7eb",
  },
  emptyTitle: {
    fontSize: 15,
    fontWeight: "700",
    color: "#111827",
  },
  emptySub: {
    marginTop: 4,
    fontSize: 13,
    color: "#6b7280",
  },
});