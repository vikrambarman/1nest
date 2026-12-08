import React, { useCallback, useEffect, useState } from "react";
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  Alert,
  ActivityIndicator,
} from "react-native";
import { useRouter } from "expo-router";
import { ScreenContainer } from "@/components/ScreenContainer";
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

export default function PayablesScreen() {
  const router = useRouter();
  const { user, token } = useAuth();

  const [payables, setPayables] = useState<PayableItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [payingKey, setPayingKey] = useState<string | null>(null);

  const loadPayables = useCallback(async () => {
    if (!token) return;

    setLoading(true);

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
    }
  }, [token]);

  useEffect(() => {
    loadPayables();
  }, [loadPayables]);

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

  return (
    <ScreenContainer backgroundColor="#f9fafb">
      <View style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()}>
            <Text style={styles.back}>← Back</Text>
          </TouchableOpacity>

          <TouchableOpacity onPress={() => router.push("/payments")}>
            <Text style={styles.back}>Payments</Text>
          </TouchableOpacity>
        </View>

        <Text style={styles.title}>Payables</Text>

        {loading ? (
          <ActivityIndicator
            size="large"
            color="#4f46e5"
            style={{ marginTop: 24 }}
          />
        ) : payables.length === 0 ? (
          <Text style={styles.empty}>No pending payments.</Text>
        ) : (
          <FlatList
            data={payables}
            keyExtractor={(item) => item.key}
            contentContainerStyle={{ paddingBottom: 24 }}
            renderItem={({ item }) => {
              const isItemPaying = payingKey === item.key;
              const isAnyPaying = payingKey !== null;

              return (
                <View style={styles.card}>
                  <Text style={styles.itemTitle}>{item.title}</Text>
                  <Text style={styles.itemSubtitle}>{item.subtitle}</Text>
                  <Text style={styles.amount}>₹{item.amount}</Text>

                  <TouchableOpacity
                    style={[
                      styles.payButton,
                      isAnyPaying && !isItemPaying && styles.disabledButton,
                    ]}
                    disabled={isAnyPaying}
                    onPress={() => handlePay(item)}
                  >
                    <Text style={styles.payButtonText}>
                      {isItemPaying ? "Processing..." : "Pay Now"}
                    </Text>
                  </TouchableOpacity>
                </View>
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
    marginBottom: 12,
  },
  back: {
    color: "#4f46e5",
    fontWeight: "600",
  },
  title: {
    fontSize: 24,
    fontWeight: "bold",
    color: "#111827",
  },
  card: {
    backgroundColor: "#ffffff",
    borderRadius: 16,
    padding: 16,
    marginTop: 12,
    borderWidth: 1,
    borderColor: "#e5e7eb",
  },
  itemTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: "#111827",
  },
  itemSubtitle: {
    marginTop: 4,
    color: "#6b7280",
  },
  amount: {
    marginTop: 8,
    fontSize: 18,
    fontWeight: "bold",
    color: "#111827",
  },
  payButton: {
    marginTop: 12,
    backgroundColor: "#4f46e5",
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: "center",
  },
  disabledButton: {
    opacity: 0.6,
  },
  payButtonText: {
    color: "#ffffff",
    fontWeight: "600",
  },
  empty: {
    marginTop: 16,
    color: "#6b7280",
  },
});