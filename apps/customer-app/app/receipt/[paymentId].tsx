import React, { useCallback, useEffect, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  ScrollView,
  Share,
} from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { ScreenContainer } from "@/components/ScreenContainer";
import { useAuth } from "@/lib/auth";
import { fetchCustomerPayments } from "@/lib/payments";
import type { CustomerPaymentItem } from "@/lib/payment-types";

function formatPaidDate(paidAt?: string | null): string | null {
  if (!paidAt) return null;
  const parsed = new Date(paidAt);
  if (Number.isNaN(parsed.getTime())) return String(paidAt);
  return parsed.toLocaleString("en-IN");
}

function formatAmount(amount: unknown): string {
  const numeric = Number(amount);
  if (!Number.isFinite(numeric)) return String(amount ?? "0");
  return `₹${numeric.toLocaleString("en-IN")}`;
}

export default function ReceiptScreen() {
  const params = useLocalSearchParams<{ paymentId?: string | string[] }>();
  const paymentId = Array.isArray(params.paymentId)
    ? params.paymentId[0]
    : params.paymentId;

  const router = useRouter();
  const { token } = useAuth();

  const [payment, setPayment] = useState<CustomerPaymentItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const loadPayment = useCallback(async () => {
    if (!paymentId) {
      setPayment(null);
      setErrorMessage(null);
      setLoading(false);
      return;
    }

    if (!token) {
      setPayment(null);
      setErrorMessage("Please sign in again to view this receipt.");
      setLoading(false);
      return;
    }

    setLoading(true);
    setErrorMessage(null);

    try {
      const payments = await fetchCustomerPayments(token);
      const found = payments.find((item) => item.id === paymentId) ?? null;
      setPayment(found);
    } catch {
      setPayment(null);
      setErrorMessage("Unable to load receipt right now. Please try again.");
    } finally {
      setLoading(false);
    }
  }, [paymentId, token]);

  useEffect(() => {
    loadPayment();
  }, [loadPayment]);

  function handleBack() {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace("/payments");
    }
  }

  async function handleShareReceipt() {
    if (!payment) return;

    const serviceLabel =
      payment.request?.service.name ??
      payment.estimate?.estimateNumber ??
      "Payment";
    const formattedDate = formatPaidDate(payment.paidAt);

    const lines = [
      "1nest Payment Receipt",
      `Receipt / Payment No: ${payment.paymentNumber}`,
      `Service: ${serviceLabel}`,
      `Purpose: ${payment.purpose}`,
      `Method: ${payment.method}`,
      `Status: ${payment.status}`,
      `Amount: ${formatAmount(payment.amount)}`,
      formattedDate ? `Paid At: ${formattedDate}` : null,
      payment.invoice?.invoiceNumber
        ? `Invoice No: ${payment.invoice.invoiceNumber}`
        : null,
    ].filter(Boolean);

    try {
      await Share.share({
        message: lines.join("\n"),
      });
    } catch {
      // Ignore share sheet cancellation or platform share error
    }
  }

  if (loading) {
    return (
      <ScreenContainer backgroundColor="#f9fafb">
        <View style={styles.center}>
          <ActivityIndicator size="large" color="#4f46e5" />
          <Text style={styles.loadingText}>Loading receipt...</Text>
        </View>
      </ScreenContainer>
    );
  }

  if (errorMessage || !payment) {
    return (
      <ScreenContainer backgroundColor="#f9fafb">
        <View style={styles.center}>
          <Text style={styles.notFoundTitle}>
            {errorMessage ? "Could not load receipt" : "Receipt not found"}
          </Text>
          <Text style={styles.notFoundSub}>
            {errorMessage ??
              "This payment receipt may be unavailable or no longer exists."}
          </Text>

          <View style={styles.emptyActions}>
            {errorMessage ? (
              <TouchableOpacity style={styles.retryBtn} onPress={loadPayment}>
                <Text style={styles.retryBtnText}>Retry</Text>
              </TouchableOpacity>
            ) : null}

            <TouchableOpacity
              style={errorMessage ? styles.secondaryBtn : styles.retryBtn}
              onPress={handleBack}
            >
              <Text
                style={
                  errorMessage ? styles.secondaryBtnText : styles.retryBtnText
                }
              >
                ← Go Back
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </ScreenContainer>
    );
  }

  const isSuccess = payment.status === "SUCCESS";
  const isFailed = payment.status === "FAILED";
  const serviceName =
    payment.request?.service.name ??
    payment.estimate?.estimateNumber ??
    "Payment";
  const paidAtText = formatPaidDate(payment.paidAt);

  return (
    <ScreenContainer backgroundColor="#f9fafb">
      <ScrollView contentContainerStyle={styles.container}>
        <View style={styles.topBar}>
          <TouchableOpacity onPress={handleBack} style={styles.backBtn}>
            <Text style={styles.back}>← Back</Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={handleShareReceipt}
            style={styles.shareChip}
          >
            <Text style={styles.shareChipText}>Share</Text>
          </TouchableOpacity>
        </View>

        <Text style={styles.title}>Receipt</Text>

        <View style={styles.bannerCard}>
          <Text style={styles.bannerLabel}>PAYMENT NUMBER</Text>
          <Text style={styles.bannerNumber}>{payment.paymentNumber}</Text>
          <Text style={styles.bannerAmount}>{formatAmount(payment.amount)}</Text>
        </View>

        <View style={styles.card}>
          <View style={styles.detailRow}>
            <Text style={styles.label}>Service</Text>
            <Text style={styles.value}>{serviceName}</Text>
          </View>

          <View style={styles.divider} />

          <View style={styles.detailRow}>
            <Text style={styles.label}>Purpose</Text>
            <Text style={styles.value}>{payment.purpose}</Text>
          </View>

          <View style={styles.divider} />

          <View style={styles.detailRow}>
            <Text style={styles.label}>Method</Text>
            <Text style={styles.value}>{payment.method}</Text>
          </View>

          <View style={styles.divider} />

          <View style={styles.detailRow}>
            <Text style={styles.label}>Status</Text>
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
                  isSuccess && styles.successText,
                  isFailed && styles.failedText,
                ]}
              >
                {payment.status}
              </Text>
            </View>
          </View>

          {paidAtText ? (
            <>
              <View style={styles.divider} />
              <View style={styles.detailRow}>
                <Text style={styles.label}>Paid At</Text>
                <Text style={styles.value}>{paidAtText}</Text>
              </View>
            </>
          ) : null}

          {payment.invoice?.invoiceNumber ? (
            <>
              <View style={styles.divider} />
              <View style={styles.detailRow}>
                <Text style={styles.label}>Invoice No</Text>
                <Text style={styles.value}>{payment.invoice.invoiceNumber}</Text>
              </View>
            </>
          ) : null}
        </View>
      </ScrollView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    padding: 20,
    paddingBottom: 36,
    backgroundColor: "#f9fafb",
  },
  center: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 24,
    backgroundColor: "#f9fafb",
  },
  loadingText: {
    marginTop: 10,
    fontSize: 13,
    color: "#6b7280",
  },
  topBar: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
  },
  backBtn: {
    paddingVertical: 4,
    paddingRight: 8,
  },
  back: {
    color: "#4f46e5",
    fontWeight: "600",
    fontSize: 14,
  },
  shareChip: {
    backgroundColor: "#eef2ff",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
  },
  shareChipText: {
    color: "#4f46e5",
    fontWeight: "700",
    fontSize: 12,
  },
  title: {
    fontSize: 24,
    fontWeight: "bold",
    color: "#111827",
    marginBottom: 14,
  },
  bannerCard: {
    backgroundColor: "#4f46e5",
    borderRadius: 18,
    padding: 18,
    marginBottom: 14,
  },
  bannerLabel: {
    color: "#c7d2fe",
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 0.8,
  },
  bannerNumber: {
    color: "#ffffff",
    fontSize: 15,
    fontWeight: "600",
    marginTop: 6,
  },
  bannerAmount: {
    color: "#ffffff",
    fontSize: 26,
    fontWeight: "bold",
    marginTop: 8,
  },
  card: {
    backgroundColor: "#ffffff",
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: "#e5e7eb",
  },
  detailRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 12,
    paddingVertical: 4,
  },
  divider: {
    height: 1,
    backgroundColor: "#f3f4f6",
    marginVertical: 10,
  },
  label: {
    fontSize: 13,
    color: "#6b7280",
    fontWeight: "500",
  },
  value: {
    fontSize: 14,
    fontWeight: "600",
    color: "#111827",
    textAlign: "right",
    flexShrink: 1,
  },
  statusBadge: {
    backgroundColor: "#f3f4f6",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  successBadge: {
    backgroundColor: "#dcfce7",
  },
  failedBadge: {
    backgroundColor: "#fee2e2",
  },
  statusText: {
    fontSize: 12,
    fontWeight: "700",
    color: "#4b5563",
  },
  successText: {
    color: "#15803d",
  },
  failedText: {
    color: "#dc2626",
  },
  notFoundTitle: {
    fontSize: 17,
    fontWeight: "700",
    color: "#111827",
  },
  notFoundSub: {
    marginTop: 6,
    fontSize: 13,
    color: "#6b7280",
    textAlign: "center",
    lineHeight: 18,
  },
  emptyActions: {
    flexDirection: "row",
    gap: 10,
    marginTop: 16,
  },
  retryBtn: {
    backgroundColor: "#4f46e5",
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 12,
  },
  retryBtnText: {
    color: "#ffffff",
    fontWeight: "600",
    fontSize: 14,
  },
  secondaryBtn: {
    backgroundColor: "#ffffff",
    borderWidth: 1,
    borderColor: "#d1d5db",
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 12,
  },
  secondaryBtnText: {
    color: "#111827",
    fontWeight: "600",
    fontSize: 14,
  },
});