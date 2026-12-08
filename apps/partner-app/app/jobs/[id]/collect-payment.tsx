import React, { useState } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Alert,
  ScrollView,
} from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useAuth } from "@/lib/auth";
import { apiRequest } from "@/lib/api";

export default function CollectPaymentScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { token } = useAuth();

  const [amount, setAmount] = useState("");
  const [method, setMethod] = useState<"CASH" | "UPI">("CASH");
  const [note, setNote] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit() {
    if (!token || !id) return;

    const parsedAmount = Number(amount);

    if (!parsedAmount || parsedAmount <= 0) {
      Alert.alert("Error", "Enter valid amount");
      return;
    }

    setLoading(true);

    try {
      await apiRequest(`/api/v1/worker/jobs/${id}/payments`, {
        method: "POST",
        token,
        body: {
          amount: parsedAmount,
          method,
          note: note.trim() || undefined,
        },
      });

      Alert.alert("Success", "Payment collection recorded");
      router.back();
    } catch (error) {
      Alert.alert(
        "Error",
        error instanceof Error ? error.message : "Unable to record payment"
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={{
        paddingTop: insets.top + 16,
        paddingBottom: insets.bottom + 32,
      }}
    >
      <TouchableOpacity onPress={() => router.back()}>
        <Text style={styles.back}>← Back</Text>
      </TouchableOpacity>

      <Text style={styles.title}>Collect Payment</Text>

      <Text style={styles.label}>Amount</Text>
      <TextInput
        style={styles.input}
        keyboardType="numeric"
        value={amount}
        onChangeText={setAmount}
        placeholder="0"
        placeholderTextColor="#9ca3af"
      />

      <Text style={styles.label}>Method</Text>

      <View style={styles.methodRow}>
        <TouchableOpacity
          style={[
            styles.methodButton,
            method === "CASH" && styles.methodActive,
          ]}
          onPress={() => setMethod("CASH")}
        >
          <Text
            style={[
              styles.methodText,
              method === "CASH" && styles.methodTextActive,
            ]}
          >
            Cash
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.methodButton,
            method === "UPI" && styles.methodActive,
          ]}
          onPress={() => setMethod("UPI")}
        >
          <Text
            style={[
              styles.methodText,
              method === "UPI" && styles.methodTextActive,
            ]}
          >
            UPI
          </Text>
        </TouchableOpacity>
      </View>

      <Text style={styles.label}>Note</Text>
      <TextInput
        style={styles.input}
        value={note}
        onChangeText={setNote}
        placeholder="Optional note"
        placeholderTextColor="#9ca3af"
      />

      <TouchableOpacity
        style={[styles.submit, loading && styles.disabled]}
        onPress={handleSubmit}
        disabled={loading}
      >
        <Text style={styles.submitText}>
          {loading ? "Saving..." : "Save Collection"}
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
  back: {
    color: "#0f766e",
    fontWeight: "600",
    marginBottom: 12,
  },
  title: {
    fontSize: 24,
    fontWeight: "bold",
    color: "#111827",
    marginBottom: 16,
  },
  label: {
    marginBottom: 6,
    fontWeight: "600",
    color: "#111827",
  },
  input: {
    borderWidth: 1,
    borderColor: "#d1d5db",
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    marginBottom: 16,
    backgroundColor: "#ffffff",
    color: "#111827",
  },
  methodRow: {
    flexDirection: "row",
    gap: 12,
    marginBottom: 16,
  },
  methodButton: {
    flex: 1,
    borderWidth: 1,
    borderColor: "#d1d5db",
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: "center",
    backgroundColor: "#ffffff",
  },
  methodActive: {
    backgroundColor: "#0f766e",
    borderColor: "#0f766e",
  },
  methodText: {
    color: "#111827",
    fontWeight: "600",
  },
  methodTextActive: {
    color: "#ffffff",
  },
  submit: {
    backgroundColor: "#0f766e",
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: "center",
    marginTop: 8,
  },
  disabled: {
    opacity: 0.6,
  },
  submitText: {
    color: "#ffffff",
    fontWeight: "600",
  },
});