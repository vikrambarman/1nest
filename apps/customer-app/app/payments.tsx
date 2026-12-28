import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  RefreshControl,
  Animated,
} from "react-native";
import { useRouter } from "expo-router";
import { ScreenContainer } from "@/components/ScreenContainer";
import { Brand, Colors } from "@/constants/theme";
import { useAuth } from "@/lib/auth";
import { fetchCustomerPayments } from "@/lib/payments";
import type { CustomerPaymentItem } from "@/lib/payment-types";

type StatusFilter = "ALL" | "SUCCESS" | "PENDING" | "INITIATED" | "FAILED";

const FILTERS: StatusFilter[] = [
  "ALL",
  "SUCCESS",
  "PENDING",
  "INITIATED",
  "FAILED",
];

function AnimatedPaymentCard({
  item,
  index,
  onPress,
}: {
  item: CustomerPaymentItem;
  index: number;
  onPress: () => void;
}) {
  const mountAnim = useRef(new Animated.Value(0)).current;
  const pressScale = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    Animated.timing(mountAnim, {
      toValue: 1,
      duration: 320,
      delay: Math.min(index * 55, 320),
      useNativeDriver: true,
    }).start();
  }, [index, mountAnim]);

  function onPressIn() {
    Animated.spring(pressScale, {
      toValue: 0.974,
      useNativeDriver: true,
      speed: 36,
      bounciness: 4,
    }).start();
  }

  function onPressOut() {
    Animated.spring(pressScale, {
      toValue: 1,
      useNativeDriver: true,
      speed: 28,
      bounciness: 6,
    }).start();
  }

  const isSuccess = item.status === "SUCCESS";
  const isFailed = item.status === "FAILED";
  const isPendingCash = item.method === "CASH" && item.status === "PENDING";
  const invoiceNumber =
    (item as CustomerPaymentItem & { invoice?: { invoiceNumber?: string } | null })
      .invoice?.invoiceNumber ?? null;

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
        style={styles.card}
        activeOpacity={0.94}
        onPressIn={onPressIn}
        onPressOut={onPressOut}
        onPress={onPress}
      >
        <View style={styles.row}>
          <Text style={styles.paymentNumber}>{item.paymentNumber}</Text>

          <View
            style={[
              styles.statusBadge,
              isSuccess && styles.successBadge,
              isPendingCash && styles.cashBadge,
              isFailed && styles.failedBadge,
            ]}
          >
            <Text
              style={[
                styles.statusText,
                isSuccess && styles.successStatus,
                isPendingCash && styles.cashStatus,
                isFailed && styles.failedStatus,
              ]}
            >
              {isPendingCash ? "CASH PENDING" : item.status}
            </Text>
          </View>
        </View>

        <Text style={styles.service}>
          {item.request?.service.name ??
            item.estimate?.estimateNumber ??
            "Payment"}
        </Text>

        <Text style={styles.metaLine}>
          {item.method}
          {invoiceNumber ? ` · Receipt: ${invoiceNumber}` : ""}
        </Text>

        <View style={styles.cardFooter}>
          <Text style={styles.amount}>₹{item.amount}</Text>
          <Text style={styles.receiptLink}>
            {isSuccess ? "View Receipt →" : "Open Details →"}
          </Text>
        </View>
      </TouchableOpacity>
    </Animated.View>
  );
}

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
    <ScreenContainer backgroundColor={Colors.light.background}>
      <View style={styles.container}>
        <View style={styles.summaryCard}>
          <View>
            <Text style={styles.summaryLabel}>TOTAL PAID</Text>
            <Text style={styles.summaryAmount}>
              ₹{summary.totalPaid.toLocaleString("en-IN")}
            </Text>
          </View>
          <View style={styles.summaryRight}>
            <TouchableOpacity
              style={styles.payablesPillBtn}
              onPress={() => router.push("/payables")}
            >
              <Text style={styles.payablesPillText}>Pending Dues →</Text>
            </TouchableOpacity>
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
            color={Brand.secondary}
            style={{ marginTop: 28 }}
          />
        ) : filteredPayments.length === 0 ? (
          <View style={styles.emptyCard}>
            <Text style={styles.emptyTitle}>No payments found</Text>
            <Text style={styles.emptySub}>
              {selectedFilter === "ALL"
                ? "Completed, pending cash, or initiated payments will appear here."
                : `No payments in ${selectedFilter} status.`}
            </Text>
          </View>
        ) : (
          <FlatList
            data={filteredPayments}
            keyExtractor={(item) => item.id}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{ paddingBottom: 28 }}
            refreshControl={
              <RefreshControl
                refreshing={refreshing}
                tintColor={Brand.secondary}
                onRefresh={() => {
                  setRefreshing(true);
                  loadPayments();
                }}
              />
            }
            renderItem={({ item, index }) => (
              <AnimatedPaymentCard
                item={item}
                index={index}
                onPress={() => router.push(`/receipt/${item.id}`)}
              />
            )}
          />
        )}
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: 18,
    paddingTop: 14,
  },
  summaryCard: {
    backgroundColor: Brand.ink,
    borderRadius: 20,
    padding: 16,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 14,
    borderWidth: 1,
    borderColor: "rgba(217, 119, 6, 0.35)",
  },
  summaryLabel: {
    color: "#FDE68A",
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 0.8,
  },
  summaryAmount: {
    color: "#ffffff",
    fontSize: 25,
    fontWeight: "800",
    marginTop: 3,
  },
  summaryRight: {
    alignItems: "flex-end",
    gap: 6,
  },
  payablesPillBtn: {
    backgroundColor: Brand.primary,
    paddingHorizontal: 11,
    paddingVertical: 5,
    borderRadius: 999,
  },
  payablesPillText: {
    color: "#ffffff",
    fontSize: 11,
    fontWeight: "800",
  },
  summaryCountValue: {
    color: "#BBF7D0",
    fontSize: 12,
    fontWeight: "700",
  },
  filterRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginBottom: 8,
  },
  filterChip: {
    backgroundColor: Colors.light.surface,
    borderWidth: 1,
    borderColor: Colors.light.border,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
  },
  filterChipActive: {
    backgroundColor: Brand.secondary,
    borderColor: Brand.secondary,
  },
  filterChipText: {
    color: "#374151",
    fontSize: 12,
    fontWeight: "700",
  },
  filterChipTextActive: {
    color: "#ffffff",
  },
  card: {
    backgroundColor: Colors.light.surface,
    borderRadius: 18,
    padding: 16,
    marginTop: 12,
    borderWidth: 1,
    borderColor: Colors.light.border,
  },
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 8,
  },
  paymentNumber: {
    color: Brand.secondary,
    fontWeight: "800",
    fontSize: 14,
  },
  statusBadge: {
    backgroundColor: "#f1f5f9",
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 999,
  },
  successBadge: {
    backgroundColor: Brand.secondarySoft,
  },
  cashBadge: {
    backgroundColor: Brand.primarySoft,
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
    color: Brand.secondary,
  },
  cashStatus: {
    color: "#B45309",
  },
  failedStatus: {
    color: "#dc2626",
  },
  service: {
    marginTop: 8,
    fontSize: 15,
    fontWeight: "700",
    color: Colors.light.text,
  },
  metaLine: {
    marginTop: 4,
    fontSize: 12,
    color: Colors.light.textSecondary,
    fontWeight: "600",
  },
  cardFooter: {
    marginTop: 11,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: "#f1f5f9",
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  amount: {
    fontSize: 17,
    fontWeight: "800",
    color: Colors.light.text,
  },
  receiptLink: {
    fontSize: 12,
    fontWeight: "800",
    color: Brand.secondary,
  },
  emptyCard: {
    marginTop: 16,
    backgroundColor: Colors.light.surface,
    borderRadius: 18,
    padding: 18,
    borderWidth: 1,
    borderColor: Colors.light.border,
  },
  emptyTitle: {
    fontSize: 15,
    fontWeight: "700",
    color: Colors.light.text,
  },
  emptySub: {
    marginTop: 4,
    fontSize: 13,
    color: Colors.light.textSecondary,
  },
});
