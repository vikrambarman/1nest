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
import { fetchCustomerPayments } from "@/lib/payments";
import type { CustomerPaymentItem } from "@/lib/payment-types";

export default function PaymentsScreen() {
  const router = useRouter();
  const { token } = useAuth();

  const [payments, setPayments] = useState<CustomerPaymentItem[]>([]);
  const [loading, setLoading] = useState(true);

  const loadPayments = useCallback(async () => {
    if (!token) return;

    setLoading(true);

    try {
      const data = await fetchCustomerPayments(token);
      setPayments(data);
    } catch {
      setPayments([]);
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    loadPayments();
  }, [loadPayments]);

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}>
          <Text style={styles.back}>← Back</Text>
        </TouchableOpacity>

        <TouchableOpacity onPress={() => router.push("/payables")}>
          <Text style={styles.back}>Payables</Text>
        </TouchableOpacity>
      </View>

      <Text style={styles.title}>My Payments</Text>

      {loading ? (
        <ActivityIndicator size="large" style={{ marginTop: 24 }} />
      ) : payments.length === 0 ? (
        <Text style={styles.empty}>No payments found.</Text>
      ) : (
        <FlatList
          data={payments}
          keyExtractor={(item) => item.id}
          contentContainerStyle={{ paddingBottom: 24 }}
          renderItem={({ item }) => (
            <TouchableOpacity
              style={styles.card}
              onPress={() => router.push(`/receipt/${item.id}`)}
            >
              <View style={styles.row}>
                <Text style={styles.paymentNumber}>
                  {item.paymentNumber}
                </Text>

                <Text
                  style={[
                    styles.status,
                    item.status === "SUCCESS" && styles.successStatus,
                    item.status === "FAILED" && styles.failedStatus,
                  ]}
                >
                  {item.status}
                </Text>
              </View>

              <Text style={styles.service}>
                {item.request?.service.name ??
                  item.estimate?.estimateNumber ??
                  "Payment"}
              </Text>

              <Text style={styles.amount}>₹{item.amount}</Text>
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
    marginBottom: 12,
  },
  back: {
    color: "#4f46e5",
  },
  title: {
    fontSize: 24,
    fontWeight: "bold",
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
  },
  paymentNumber: {
    color: "#4f46e5",
    fontWeight: "600",
  },
  status: {
    color: "#6b7280",
  },
  successStatus: {
    color: "#16a34a",
    fontWeight: "600",
  },
  failedStatus: {
    color: "#dc2626",
    fontWeight: "600",
  },
  service: {
    marginTop: 6,
  },
  amount: {
    marginTop: 6,
    fontWeight: "bold",
  },
  empty: {
    marginTop: 16,
    color: "#6b7280",
  },
});