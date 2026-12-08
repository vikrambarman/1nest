import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  RefreshControl,
} from "react-native";
import { useRouter } from "expo-router";
import { ScreenContainer } from "@/components/ScreenContainer";
import { useAuth } from "@/lib/auth";
import { apiRequest } from "@/lib/api";

type PaymentSummaryItem = {
  id: string;
  paymentNumber?: string;
  amount: string | number;
  status: string;
};

function formatAmount(amount: unknown): string {
  const numeric = Number(amount);
  if (!Number.isFinite(numeric)) return String(amount ?? "0");
  return `₹${numeric.toLocaleString("en-IN")}`;
}

export default function CustomerHomeScreen() {
  const router = useRouter();
  const { user, token, logout } = useAuth();

  const [payments, setPayments] = useState<PaymentSummaryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadOverview = useCallback(async () => {
    if (!token) {
      setLoading(false);
      setRefreshing(false);
      return;
    }
    try {
      const res = await apiRequest<
        PaymentSummaryItem[] | { payments?: PaymentSummaryItem[] }
      >("/api/v1/customer/payments", { token }).catch(() => []);
      const list = Array.isArray(res) ? res : res?.payments ?? [];
      setPayments(list);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [token]);

  useEffect(() => {
    loadOverview();
  }, [loadOverview]);

  async function handleLogout() {
    await logout();
    router.replace("/login");
  }

  const displayName = user?.name?.trim() || user?.phone || "Welcome";
  const initial = displayName.charAt(0).toUpperCase() || "C";

  const stats = useMemo(() => {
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

  return (
    <ScreenContainer backgroundColor="#f9fafb">
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            tintColor="#4f46e5"
            onRefresh={() => {
              setRefreshing(true);
              loadOverview();
            }}
          />
        }
      >
        <View style={styles.header}>
          <TouchableOpacity
            style={styles.profileTrigger}
            activeOpacity={0.8}
            onPress={() => router.push("/profile")}
          >
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>{initial}</Text>
            </View>
            <View style={styles.headerTextWrap}>
              <Text style={styles.eyebrow}>1NEST CUSTOMER</Text>
              <Text style={styles.title} numberOfLines={1}>
                {displayName}
              </Text>
            </View>
          </TouchableOpacity>

          <TouchableOpacity style={styles.logoutBtn} onPress={handleLogout}>
            <Text style={styles.logoutText}>Logout</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.heroCard}>
          <View style={styles.heroTopRow}>
            <View>
              <Text style={styles.heroLabel}>Payments & Invoices</Text>
              <Text style={styles.heroValue}>
                {loading ? "..." : `${payments.length} Records`}
              </Text>
            </View>
            <View style={styles.heroStatPill}>
              <Text style={styles.heroStatLabel}>PAID</Text>
              <Text style={styles.heroStatValue}>
                {loading ? "..." : formatAmount(stats.totalPaid)}
              </Text>
            </View>
          </View>

          <Text style={styles.heroSub}>
            Explore services, check payables, complete payments, and view receipts.
          </Text>

          <View style={styles.heroActions}>
            <TouchableOpacity
              style={styles.heroBtn}
              onPress={() => router.push("/explore")}
            >
              <Text style={styles.heroBtnText}>Explore Services</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.heroGhostBtn}
              onPress={() => router.push("/payables")}
            >
              <Text style={styles.heroGhostBtnText}>View Payables</Text>
            </TouchableOpacity>
          </View>
        </View>

        <Text style={styles.sectionTitle}>Quick Navigation</Text>
        <View style={styles.grid}>
          <TouchableOpacity
            style={styles.tile}
            activeOpacity={0.85}
            onPress={() => router.push("/dashboard")}
          >
            <View style={styles.tileDotIndigo} />
            <Text style={styles.tileTitle}>Dashboard</Text>
            <Text style={styles.tileSub}>Activity & status overview</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.tile}
            activeOpacity={0.85}
            onPress={() => router.push("/payables")}
          >
            <View style={styles.tileDotAmber} />
            <Text style={styles.tileTitle}>Payables</Text>
            <Text style={styles.tileSub}>Pending dues & checkout</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.tile}
            activeOpacity={0.85}
            onPress={() => router.push("/payments")}
          >
            <View style={styles.tileDotGreen} />
            <Text style={styles.tileTitle}>Payments</Text>
            <Text style={styles.tileSub}>All payment transactions</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.tile}
            activeOpacity={0.85}
            onPress={() => router.push("/explore")}
          >
            <View style={styles.tileDotPurple} />
            <Text style={styles.tileTitle}>Explore</Text>
            <Text style={styles.tileSub}>Browse available services</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.sectionRow}>
          <Text style={styles.sectionTitle}>Recent Payments</Text>
          <TouchableOpacity onPress={() => router.push("/payments")}>
            <Text style={styles.linkText}>See all →</Text>
          </TouchableOpacity>
        </View>

        {loading ? (
          <ActivityIndicator color="#4f46e5" style={{ marginTop: 12 }} />
        ) : payments.length === 0 ? (
          <View style={styles.emptyCard}>
            <Text style={styles.emptyTitle}>No recent payments yet</Text>
            <Text style={styles.emptyText}>
              Once you pay an invoice or estimate, your recent receipts will show here.
            </Text>
          </View>
        ) : (
          payments.slice(0, 4).map((p) => {
            const isSuccess = p.status === "SUCCESS";
            const isFailed = p.status === "FAILED";

            return (
              <TouchableOpacity
                key={p.id}
                style={styles.rowCard}
                activeOpacity={0.85}
                onPress={() => router.push(`/receipt/${p.id}`)}
              >
                <View style={styles.rowLeft}>
                  <Text style={styles.rowTitle}>
                    {p.paymentNumber ?? `Payment #${p.id.slice(-6)}`}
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
                        styles.rowSub,
                        isSuccess && styles.successText,
                        isFailed && styles.failedText,
                      ]}
                    >
                      {p.status}
                    </Text>
                  </View>
                </View>

                <View style={styles.rowRight}>
                  <Text style={styles.rowAmount}>{formatAmount(p.amount)}</Text>
                  <Text style={styles.receiptHint}>Receipt →</Text>
                </View>
              </TouchableOpacity>
            );
          })
        )}
      </ScrollView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  content: { padding: 20, paddingBottom: 34 },
  header: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 16,
  },
  profileTrigger: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    paddingRight: 10,
  },
  avatar: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: "#eef2ff",
    borderWidth: 1,
    borderColor: "#c7d2fe",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 12,
  },
  avatarText: {
    fontSize: 16,
    fontWeight: "bold",
    color: "#4f46e5",
  },
  headerTextWrap: {
    flex: 1,
    paddingRight: 10,
  },
  eyebrow: {
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 0.8,
    color: "#4f46e5",
  },
  title: { fontSize: 22, fontWeight: "bold", color: "#111827", marginTop: 1 },
  logoutBtn: {
    backgroundColor: "#ffffff",
    borderWidth: 1,
    borderColor: "#e5e7eb",
    paddingHorizontal: 13,
    paddingVertical: 8,
    borderRadius: 12,
  },
  logoutText: { color: "#dc2626", fontWeight: "600", fontSize: 13 },
  heroCard: {
    backgroundColor: "#4f46e5",
    borderRadius: 20,
    padding: 18,
    marginBottom: 20,
  },
  heroTopRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    gap: 12,
  },
  heroLabel: { color: "#e0e7ff", fontSize: 12, fontWeight: "600" },
  heroValue: { color: "#ffffff", fontSize: 28, fontWeight: "bold", marginTop: 4 },
  heroStatPill: {
    backgroundColor: "#4338ca",
    borderWidth: 1,
    borderColor: "#818cf8",
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 14,
    alignItems: "flex-end",
  },
  heroStatLabel: {
    color: "#c7d2fe",
    fontSize: 10,
    fontWeight: "700",
    letterSpacing: 0.6,
  },
  heroStatValue: {
    color: "#ffffff",
    fontSize: 15,
    fontWeight: "bold",
    marginTop: 2,
  },
  heroSub: { color: "#eef2ff", fontSize: 13, marginTop: 10, lineHeight: 18 },
  heroActions: {
    flexDirection: "row",
    gap: 10,
    marginTop: 14,
  },
  heroBtn: {
    backgroundColor: "#ffffff",
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 12,
  },
  heroBtnText: { color: "#4f46e5", fontWeight: "700", fontSize: 13 },
  heroGhostBtn: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#a5b4fc",
  },
  heroGhostBtnText: { color: "#ffffff", fontWeight: "600", fontSize: 13 },
  sectionTitle: { fontSize: 15, fontWeight: "700", color: "#111827" },
  sectionRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 18,
    marginBottom: 10,
  },
  linkText: { fontSize: 13, fontWeight: "600", color: "#4f46e5" },
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 12,
    marginTop: 10,
  },
  tile: {
    width: "48%",
    backgroundColor: "#ffffff",
    borderWidth: 1,
    borderColor: "#e5e7eb",
    borderRadius: 16,
    padding: 14,
  },
  tileDotIndigo: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: "#4f46e5",
    marginBottom: 8,
  },
  tileDotAmber: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: "#d97706",
    marginBottom: 8,
  },
  tileDotGreen: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: "#16a34a",
    marginBottom: 8,
  },
  tileDotPurple: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: "#7c3aed",
    marginBottom: 8,
  },
  tileTitle: { fontSize: 15, fontWeight: "700", color: "#111827" },
  tileSub: { fontSize: 12, color: "#6b7280", marginTop: 4 },
  rowCard: {
    backgroundColor: "#ffffff",
    borderWidth: 1,
    borderColor: "#e5e7eb",
    borderRadius: 16,
    padding: 14,
    marginBottom: 10,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  rowLeft: {
    gap: 6,
  },
  rowRight: {
    alignItems: "flex-end",
  },
  rowTitle: { fontSize: 14, fontWeight: "600", color: "#111827" },
  statusBadge: {
    alignSelf: "flex-start",
    backgroundColor: "#f3f4f6",
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 999,
  },
  successBadge: {
    backgroundColor: "#dcfce7",
  },
  failedBadge: {
    backgroundColor: "#fee2e2",
  },
  rowSub: { fontSize: 11, color: "#6b7280", fontWeight: "600" },
  successText: { color: "#15803d" },
  failedText: { color: "#dc2626" },
  rowAmount: { fontSize: 15, fontWeight: "bold", color: "#111827" },
  receiptHint: { fontSize: 11, fontWeight: "600", color: "#4f46e5", marginTop: 3 },
  emptyCard: {
    backgroundColor: "#ffffff",
    borderWidth: 1,
    borderColor: "#e5e7eb",
    borderRadius: 16,
    padding: 16,
  },
  emptyTitle: { fontSize: 14, fontWeight: "700", color: "#111827" },
  emptyText: { fontSize: 13, color: "#6b7280", marginTop: 4 },
});