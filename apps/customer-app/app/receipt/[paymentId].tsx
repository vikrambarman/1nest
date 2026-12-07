import React, { useCallback, useEffect, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
} from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useAuth } from "@/lib/auth";
import { fetchCustomerPayments } from "@/lib/payments";
import type { CustomerPaymentItem } from "@/lib/payment-types";

export default function ReceiptScreen() {
  const { paymentId } = useLocalSearchParams<{ paymentId: string }>();
  const router = useRouter();
  const { token } = useAuth();

  const [payment, setPayment] = useState<CustomerPaymentItem | null>(null);
  const [loading, setLoading] = useState(true);

  const loadPayment = useCallback(async () => {
    if (!token || !paymentId) return;

    setLoading(true);

    try {
      const payments = await fetchCustomerPayments(token);
      const found = payments.find((item) => item.id === paymentId);

      setPayment(found ?? null);
    } catch {
      setPayment(null);
    } finally {
      setLoading(false);
    }
  }, [paymentId, token]);

  useEffect(() => {
    loadPayment();
  }, [loadPayment]);

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" />
      </View>
    );
  }

  if (!payment) {
    return (
      <View style={styles.center}>
        <Text>Receipt not found</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <TouchableOpacity onPress={() => router.back()}>
        <Text style={styles.back}>← Back</Text>
      </TouchableOpacity>

      <Text style={styles.title}>Receipt</Text>

      <View style={styles.card}>
        <Text style={styles.label}>Payment No</Text>
        <Text>{payment.paymentNumber}</Text>

        <Text style={styles.label}>Service</Text>
        <Text>
          {payment.request?.service.name ??
            payment.estimate?.estimateNumber ??
            "Payment"}
        </Text>

        <Text style={styles.label}>Purpose</Text>
        <Text>{payment.purpose}</Text>

        <Text style={styles.label}>Method</Text>
        <Text>{payment.method}</Text>

        <Text style={styles.label}>Status</Text>
        <Text>{payment.status}</Text>

        {payment.paidAt ? (
          <>
            <Text style={styles.label}>Paid At</Text>
            <Text>{new Date(payment.paidAt).toLocaleString()}</Text>
          </>
        ) : null}

        <Text style={styles.label}>Amount</Text>
        <Text style={styles.amount}>₹{payment.amount}</Text>

        {payment.invoice ? (
          <>
            <Text style={styles.label}>Invoice No</Text>
            <Text>{payment.invoice.invoiceNumber}</Text>
          </>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 20,
    backgroundColor: "#f9fafb",
  },
  center: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  back: {
    color: "#4f46e5",
    marginBottom: 12,
  },
  title: {
    fontSize: 24,
    fontWeight: "bold",
    marginBottom: 16,
  },
  card: {
    backgroundColor: "#ffffff",
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: "#e5e7eb",
  },
  label: {
    marginTop: 12,
    fontSize: 12,
    color: "#6b7280",
  },
  amount: {
    fontSize: 20,
    fontWeight: "bold",
  },
});