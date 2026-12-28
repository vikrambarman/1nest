import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  ScrollView,
  Share,
  Animated,
} from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { ScreenContainer } from "@/components/ScreenContainer";
import { Brand, Colors } from "@/constants/theme";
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

  const cardAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!loading && payment) {
      Animated.spring(cardAnim, {
        toValue: 1,
        useNativeDriver: true,
        speed: 18,
        bounciness: 6,
      }).start();
    }
  }, [loading, payment, cardAnim]);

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
      <ScreenContainer
        backgroundColor={Colors.light.background}
        headerTitle="Receipt"
        headerSubtitle="Digital Payment Voucher"
      >
        <View style={styles.center}>
          <ActivityIndicator size="large" color={Brand.secondary} />
          <Text style={styles.loadingText}>Loading receipt...</Text>
        </View>
      </ScreenContainer>
    );
  }

  if (errorMessage || !payment) {
    return (
      <ScreenContainer
        backgroundColor={Colors.light.background}
        headerTitle="Receipt"
        headerSubtitle="Digital Payment Voucher"
      >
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
    <ScreenContainer
      backgroundColor={Colors.light.background}
      headerTitle="Receipt"
      headerSubtitle={payment.paymentNumber}
    >
      <ScrollView
        contentContainerStyle={styles.container}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.topBar}>
          <TouchableOpacity onPress={handleBack} style={styles.backChip}>
            <Text style={styles.backChipText}>← All Payments</Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={handleShareReceipt}
            style={styles.shareChip}
          >
            <Text style={styles.shareChipText}>Share Receipt</Text>
          </TouchableOpacity>
        </View>

        <Animated.View
          style={{
            opacity: cardAnim,
            transform: [
              {
                translateY: cardAnim.interpolate({
                  inputRange: [0, 1],
                  outputRange: [14, 0],
                }),
              },
            ],
          }}
        >
          <View style={styles.bannerCard}>
            <Text style={styles.bannerLabel}>PAYMENT NUMBER</Text>
            <Text style={styles.bannerNumber}>{payment.paymentNumber}</Text>
            <Text style={styles.bannerAmount}>
              {formatAmount(payment.amount)}
            </Text>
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
                  <Text style={styles.value}>
                    {payment.invoice.invoiceNumber}
                  </Text>
                </View>
              </>
            ) : null}
          </View>
        </Animated.View>
      </ScrollView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    padding: 18,
    paddingBottom: 36,
  },
  center: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 24,
  },
  loadingText: {
    marginTop: 10,
    fontSize: 13,
    color: Colors.light.textSecondary,
  },
  topBar: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 14,
  },
  backChip: {
    backgroundColor: "#f1f5f9",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
  },
  backChipText: {
    color: "#334155",
    fontWeight: "700",
    fontSize: 12,
  },
  shareChip: {
    backgroundColor: Brand.secondarySoft,
    paddingHorizontal: 13,
    paddingVertical: 6,
    borderRadius: 999,
  },
  shareChipText: {
    color: Brand.secondary,
    fontWeight: "800",
    fontSize: 12,
  },
  bannerCard: {
    backgroundColor: Brand.ink,
    borderRadius: 20,
    padding: 18,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: "rgba(217, 119, 6, 0.35)",
  },
  bannerLabel: {
    color: "#FDE68A",
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 0.8,
  },
  bannerNumber: {
    color: "#CBD5E1",
    fontSize: 15,
    fontWeight: "700",
    marginTop: 6,
  },
  bannerAmount: {
    color: "#ffffff",
    fontSize: 28,
    fontWeight: "800",
    marginTop: 8,
  },
  card: {
    backgroundColor: Colors.light.surface,
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: Colors.light.border,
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
    backgroundColor: "#f1f5f9",
    marginVertical: 10,
  },
  label: {
    fontSize: 13,
    color: Colors.light.textSecondary,
    fontWeight: "600",
  },
  value: {
    fontSize: 14,
    fontWeight: "700",
    color: Colors.light.text,
    textAlign: "right",
    flexShrink: 1,
  },
  statusBadge: {
    backgroundColor: "#f1f5f9",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  successBadge: {
    backgroundColor: Brand.secondarySoft,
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
    color: Brand.secondary,
  },
  failedText: {
    color: "#dc2626",
  },
  notFoundTitle: {
    fontSize: 17,
    fontWeight: "800",
    color: Colors.light.text,
  },
  notFoundSub: {
    marginTop: 6,
    fontSize: 13,
    color: Colors.light.textSecondary,
    textAlign: "center",
    lineHeight: 18,
  },
  emptyActions: {
    flexDirection: "row",
    gap: 10,
    marginTop: 16,
  },
  retryBtn: {
    backgroundColor: Brand.primary,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 12,
  },
  retryBtnText: {
    color: "#ffffff",
    fontWeight: "700",
    fontSize: 14,
  },
  secondaryBtn: {
    backgroundColor: Colors.light.surface,
    borderWidth: 1,
    borderColor: Colors.light.border,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 12,
  },
  secondaryBtnText: {
    color: Colors.light.text,
    fontWeight: "700",
    fontSize: 14,
  },
});
