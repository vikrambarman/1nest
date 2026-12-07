import React, { useCallback, useEffect, useState } from "react";
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  Alert,
} from "react-native";
import { useRouter } from "expo-router";
import { useAuth } from "@/lib/auth";
import { apiRequest } from "@/lib/api";

type CollectionPayment = {
  id: string;
  paymentNumber: string;
  amount: string;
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
  totalCash: string;
  totalUpi: string;
  totalCollected: string;
};

function getToday() {
  const date = new Date();
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

export default function SummaryScreen() {
  const router = useRouter();
  const { token } = useAuth();

  const [date] = useState(getToday());
  const [summary, setSummary] = useState<CollectionSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const loadSummary = useCallback(async () => {
    if (!token) return;

    setLoading(true);

    try {
      const data = await apiRequest<CollectionSummary>(
        `/api/v1/worker/payments?date=${date}`,
        { token }
      );

      setSummary(data);
    } catch {
      setSummary(null);
    } finally {
      setLoading(false);
    }
  }, [date, token]);

  useEffect(() => {
    loadSummary();
  }, [loadSummary]);

  async function submitSettlement() {
    if (!token) return;

    setSubmitting(true);

    try {
      await apiRequest("/api/v1/worker/settlements/submit", {
        method: "POST",
        token,
        body: { date },
      });

      Alert.alert("Success", "Daily settlement submitted");
    } catch (error) {
      Alert.alert(
        "Error",
        error instanceof Error
          ? error.message
          : "Unable to submit settlement"
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}>
          <Text style={styles.back}>← Back</Text>
        </TouchableOpacity>

        <TouchableOpacity onPress={() => router.push("/jobs")}>
          <Text style={styles.back}>Jobs</Text>
        </TouchableOpacity>
      </View>

      <Text style={styles.title}>Daily Summary</Text>
      <Text style={styles.date}>{date}</Text>

      {summary ? (
        <View style={styles.card}>
          <Text style={styles.summaryText}>
            Cash: ₹{summary.totalCash}
          </Text>

          <Text style={styles.summaryText}>
            UPI: ₹{summary.totalUpi}
          </Text>

          <Text style={styles.totalText}>
            Total: ₹{summary.totalCollected}
          </Text>
        </View>
      ) : null}

      <TouchableOpacity
        style={styles.submit}
        onPress={submitSettlement}
        disabled={submitting}
      >
        <Text style={styles.submitText}>
          {submitting ? "Submitting..." : "Submit Daily Settlement"}
        </Text>
      </TouchableOpacity>

      {loading ? (
        <Text style={styles.loading}>Loading...</Text>
      ) : (
        <FlatList
          data={summary?.payments ?? []}
          keyExtractor={(item) => item.id}
          contentContainerStyle={{ paddingBottom: 24 }}
          renderItem={({ item }) => (
            <View style={styles.card}>
              <Text style={styles.paymentNumber}>
                {item.paymentNumber}
              </Text>

              <Text>
                {item.job?.jobNumber ?? item.request?.reference ?? "Payment"}
              </Text>

              <Text>{item.request?.service.name ?? "Service"}</Text>

              <Text style={styles.amount}>
                ₹{item.amount} — {item.method}
              </Text>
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
    padding: 20,
    backgroundColor: "#f9fafb",
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 12,
  },
  back: {
    color: "#0f766e",
  },
  title: {
    fontSize: 24,
    fontWeight: "bold",
  },
  date: {
    color: "#6b7280",
    marginTop: 4,
    marginBottom: 12,
  },
  card: {
    backgroundColor: "#ffffff",
    borderRadius: 16,
    padding: 16,
    marginTop: 12,
    borderWidth: 1,
    borderColor: "#e5e7eb",
  },
  summaryText: {
    fontSize: 16,
  },
  totalText: {
    fontSize: 18,
    fontWeight: "bold",
    marginTop: 8,
  },
  submit: {
    backgroundColor: "#0f766e",
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: "center",
    marginTop: 16,
  },
  submitText: {
    color: "#ffffff",
    fontWeight: "600",
  },
  loading: {
    marginTop: 16,
    color: "#6b7280",
  },
  paymentNumber: {
    fontWeight: "600",
    color: "#0f766e",
  },
  amount: {
    marginTop: 4,
    fontWeight: "600",
  },
});