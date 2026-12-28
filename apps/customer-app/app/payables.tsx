import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  Alert,
  ActivityIndicator,
  RefreshControl,
  Animated,
} from "react-native";
import { useRouter } from "expo-router";
import { ScreenContainer } from "@/components/ScreenContainer";
import { Brand, Colors } from "@/constants/theme";
import { useAuth } from "@/lib/auth";
import {
  buildPayables,
  createCustomerPayment,
  fetchCustomerEstimates,
  fetchCustomerPayments,
  fetchCustomerRequests,
  verifyCustomerPayment,
  amountToPaise,
} from "@/lib/payments";
import { openRazorpayCheckout } from "@/lib/razorpay";
import type { PayableItem } from "@/lib/payment-types";

const API_BASE =
  process.env.EXPO_PUBLIC_API_URL ?? "http://localhost:4000";

async function requestCashForPayment(
  token: string,
  paymentNumber: string,
  note?: string
) {
  const res = await fetch(
    `${API_BASE}/api/v1/customer/payments/${encodeURIComponent(
      paymentNumber
    )}/request-cash`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ note }),
    }
  );
  const json = await res.json().catch(() => null);
  if (!res.ok || !json?.success) {
    throw new Error(json?.error?.message ?? "Cash request failed");
  }
  return json.data;
}

function AnimatedPayableCard({
  item,
  index,
  isItemPaying,
  isAnyPaying,
  onPay,
  onRequestCash,
}: {
  item: PayableItem;
  index: number;
  isItemPaying: boolean;
  isAnyPaying: boolean;
  onPay: (item: PayableItem) => void;
  onRequestCash: (item: PayableItem) => void;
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
      toValue: 0.975,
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

  const translateY = mountAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [14, 0],
  });

  return (
    <Animated.View
      style={[
        styles.card,
        {
          opacity: mountAnim,
          transform: [{ translateY }, { scale: pressScale }],
        },
      ]}
    >
      <View style={styles.cardTopRow}>
        <Text style={styles.itemTitle} numberOfLines={2}>
          {item.title}
        </Text>
        <View style={styles.dueBadge}>
          <Text style={styles.dueBadgeText}>DUE</Text>
        </View>
      </View>

      <Text style={styles.itemSubtitle}>{item.subtitle}</Text>

      <View style={styles.cardFooter}>
        <View>
          <Text style={styles.amountCaption}>Payable Amount</Text>
          <Text style={styles.amount}>
            ₹{Number(item.amount).toLocaleString("en-IN")}
          </Text>
        </View>

        <View style={styles.actionCol}>
          <TouchableOpacity
            style={[
              styles.payButton,
              isAnyPaying && !isItemPaying && styles.disabledButton,
            ]}
            activeOpacity={0.9}
            disabled={isAnyPaying}
            onPressIn={onPressIn}
            onPressOut={onPressOut}
            onPress={() => onPay(item)}
          >
            <Text style={styles.payButtonText}>
              {isItemPaying ? "Processing..." : "Pay Now →"}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.cashButton,
              isAnyPaying && !isItemPaying && styles.disabledButton,
            ]}
            disabled={isAnyPaying}
            onPress={() => onRequestCash(item)}
          >
            <Text style={styles.cashButtonText}>Request Cash</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Animated.View>
  );
}

export default function PayablesScreen() {
  const router = useRouter();
  const { user, token } = useAuth();

  const [payables, setPayables] = useState<PayableItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [payingKey, setPayingKey] = useState<string | null>(null);

  const loadPayables = useCallback(async () => {
    if (!token) {
      setLoading(false);
      setRefreshing(false);
      return;
    }

    try {
      const [requests, estimates, payments] = await Promise.all([
        fetchCustomerRequests(token),
        fetchCustomerEstimates(token),
        fetchCustomerPayments(token),
      ]);

      const items = buildPayables({
        requests,
        estimates,
        payments,
      });

      setPayables(items);
    } catch {
      setPayables([]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [token]);

  useEffect(() => {
    loadPayables();
  }, [loadPayables]);

  const totalDue = useMemo(
    () => payables.reduce((sum, p) => sum + (Number(p.amount) || 0), 0),
    [payables]
  );

  async function handlePay(item: PayableItem) {
    if (!token || !user || payingKey) return;

    const keyId = process.env.EXPO_PUBLIC_RAZORPAY_KEY_ID;

    if (!keyId) {
      Alert.alert("Error", "Payment key is not configured");
      return;
    }

    setPayingKey(item.key);

    try {
      const payment = await createCustomerPayment(token, {
        sourceType: item.sourceType,
        sourceId: item.sourceId,
      });

      if (!payment.gatewayOrderId) {
        throw new Error("Gateway order not found");
      }

      const razorpayResponse = await openRazorpayCheckout({
        keyId,
        amountPaise: amountToPaise(payment.amount),
        currency: payment.currency,
        orderId: payment.gatewayOrderId,
        description: `Payment ${payment.paymentNumber}`,
        customerName: user.name ?? user.phone,
        customerPhone: user.phone,
        customerEmail: user.email ?? undefined,
      });

      await verifyCustomerPayment(token, {
        paymentNumber: payment.paymentNumber,
        razorpayOrderId: razorpayResponse.razorpay_order_id,
        razorpayPaymentId: razorpayResponse.razorpay_payment_id,
        razorpaySignature: razorpayResponse.razorpay_signature,
      });

      Alert.alert("Success", "Payment completed successfully");

      await loadPayables();
      router.push("/payments");
    } catch (error) {
      Alert.alert(
        "Payment Failed",
        error instanceof Error ? error.message : "Payment failed"
      );
    } finally {
      setPayingKey(null);
    }
  }

  async function handleRequestCash(item: PayableItem) {
    if (!token || payingKey) return;
    setPayingKey(item.key);
    try {
      const payment = await createCustomerPayment(token, {
        sourceType: item.sourceType,
        sourceId: item.sourceId,
      });
      await requestCashForPayment(
        token,
        payment.paymentNumber,
        `Cash request from mobile app for ${item.title}`
      );
      Alert.alert(
        "Cash Requested",
        "Your cash/offline settlement request is pending admin verification."
      );
      await loadPayables();
      router.push("/payments");
    } catch (error) {
      Alert.alert(
        "Request Failed",
        error instanceof Error ? error.message : "Unable to request cash"
      );
    } finally {
      setPayingKey(null);
    }
  }

  return (
    <ScreenContainer backgroundColor={Colors.light.background}>
      <View style={styles.container}>
        <View style={styles.summaryCard}>
          <View>
            <Text style={styles.summaryLabel}>TOTAL PENDING DUES</Text>
            <Text style={styles.summaryAmount}>
              ₹{totalDue.toLocaleString("en-IN")}
            </Text>
          </View>
          <View style={styles.summaryRight}>
            <TouchableOpacity
              style={styles.historyPillBtn}
              onPress={() => router.push("/payments")}
            >
              <Text style={styles.historyPillText}>History →</Text>
            </TouchableOpacity>
            <Text style={styles.summaryCountText}>
              {payables.length} {payables.length === 1 ? "item" : "items"} due
            </Text>
          </View>
        </View>

        {loading ? (
          <ActivityIndicator
            size="large"
            color={Brand.secondary}
            style={{ marginTop: 28 }}
          />
        ) : payables.length === 0 ? (
          <View style={styles.emptyCard}>
            <Text style={styles.emptyTitle}>All caught up!</Text>
            <Text style={styles.emptySub}>
              You have no pending payables or open estimates right now.
            </Text>
          </View>
        ) : (
          <FlatList
            data={payables}
            keyExtractor={(item) => item.key}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{ paddingBottom: 28 }}
            refreshControl={
              <RefreshControl
                refreshing={refreshing}
                tintColor={Brand.secondary}
                onRefresh={() => {
                  setRefreshing(true);
                  loadPayables();
                }}
              />
            }
            renderItem={({ item, index }) => (
              <AnimatedPayableCard
                item={item}
                index={index}
                isItemPaying={payingKey === item.key}
                isAnyPaying={payingKey !== null}
                onPay={handlePay}
                onRequestCash={handleRequestCash}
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
    marginBottom: 8,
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
  historyPillBtn: {
    backgroundColor: Brand.primary,
    paddingHorizontal: 11,
    paddingVertical: 5,
    borderRadius: 999,
  },
  historyPillText: {
    color: "#ffffff",
    fontSize: 11,
    fontWeight: "800",
  },
  summaryCountText: {
    color: "#BBF7D0",
    fontSize: 12,
    fontWeight: "700",
  },
  card: {
    backgroundColor: Colors.light.surface,
    borderRadius: 18,
    padding: 16,
    marginTop: 12,
    borderWidth: 1,
    borderColor: Colors.light.border,
  },
  cardTopRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    gap: 8,
  },
  itemTitle: {
    flex: 1,
    fontSize: 16,
    fontWeight: "800",
    color: Colors.light.text,
  },
  dueBadge: {
    backgroundColor: Brand.primarySoft,
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 999,
  },
  dueBadgeText: {
    color: "#B45309",
    fontSize: 10,
    fontWeight: "800",
  },
  itemSubtitle: {
    marginTop: 5,
    fontSize: 13,
    color: Colors.light.textSecondary,
  },
  cardFooter: {
    marginTop: 14,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: "#f1f5f9",
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 12,
  },
  amountCaption: {
    fontSize: 10,
    fontWeight: "700",
    textTransform: "uppercase",
    letterSpacing: 0.5,
    color: "#9ca3af",
  },
  amount: {
    marginTop: 2,
    fontSize: 18,
    fontWeight: "800",
    color: Colors.light.text,
  },
  actionCol: {
    alignItems: "flex-end",
    gap: 6,
  },
  payButton: {
    backgroundColor: Brand.primary,
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  cashButton: {
    borderWidth: 1,
    borderColor: Brand.primary,
    backgroundColor: Brand.primarySoft,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  cashButtonText: {
    color: "#B45309",
    fontWeight: "800",
    fontSize: 11,
  },
  disabledButton: {
    opacity: 0.6,
  },
  payButtonText: {
    color: "#ffffff",
    fontWeight: "800",
    fontSize: 13,
  },
  emptyCard: {
    marginTop: 14,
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
