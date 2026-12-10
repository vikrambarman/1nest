import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  RefreshControl,
  Animated,
} from "react-native";
import { useRouter } from "expo-router";
import { ScreenContainer } from "@/components/ScreenContainer";
import { useAuth } from "@/lib/auth";
import { apiRequest } from "@/lib/api";
import {
  fetchCategories,
  fetchServices,
  getCategoryVisualMeta,
  getTrendingServices,
  type ServiceCategoryItem,
  type ServiceCatalogItem,
} from "@/lib/services";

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

function PressableScale({
  children,
  onPress,
  style,
}: {
  children: React.ReactNode;
  onPress: () => void;
  style?: object;
}) {
  const scale = useRef(new Animated.Value(1)).current;

  function onPressIn() {
    Animated.spring(scale, {
      toValue: 0.968,
      useNativeDriver: true,
      speed: 36,
      bounciness: 4,
    }).start();
  }

  function onPressOut() {
    Animated.spring(scale, {
      toValue: 1,
      useNativeDriver: true,
      speed: 28,
      bounciness: 6,
    }).start();
  }

  return (
    <Animated.View style={[{ transform: [{ scale }] }, style]}>
      <TouchableOpacity
        activeOpacity={0.92}
        onPressIn={onPressIn}
        onPressOut={onPressOut}
        onPress={onPress}
      >
        {children}
      </TouchableOpacity>
    </Animated.View>
  );
}

export default function CustomerHomeScreen() {
  const router = useRouter();
  const { user, token } = useAuth();

  const [payments, setPayments] = useState<PaymentSummaryItem[]>([]);
  const [categories, setCategories] = useState<ServiceCategoryItem[]>([]);
  const [services, setServices] = useState<ServiceCatalogItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const heroAnim = useRef(new Animated.Value(0)).current;
  const catAnim = useRef(new Animated.Value(0)).current;
  const trendAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.stagger(85, [
      Animated.spring(heroAnim, {
        toValue: 1,
        useNativeDriver: true,
        speed: 18,
        bounciness: 6,
      }),
      Animated.spring(catAnim, {
        toValue: 1,
        useNativeDriver: true,
        speed: 18,
        bounciness: 6,
      }),
      Animated.spring(trendAnim, {
        toValue: 1,
        useNativeDriver: true,
        speed: 18,
        bounciness: 6,
      }),
    ]).start();
  }, [heroAnim, catAnim, trendAnim]);

  const loadOverview = useCallback(async () => {
    try {
      const [paymentRes, catList, srvList] = await Promise.all([
        token
          ? apiRequest<
              PaymentSummaryItem[] | { payments?: PaymentSummaryItem[] }
            >("/api/v1/customer/payments", { token }).catch(() => [])
          : Promise.resolve([]),
        fetchCategories(token).catch(() => []),
        fetchServices({ token }).catch(() => []),
      ]);

      const paymentList = Array.isArray(paymentRes)
        ? paymentRes
        : paymentRes?.payments ?? [];

      setPayments(paymentList);
      setCategories(catList);
      setServices(srvList);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [token]);

  useEffect(() => {
    loadOverview();
  }, [loadOverview]);

  const displayName = user?.name?.trim() || user?.phone || "Welcome back";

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

  const trendingServices = useMemo(
    () => getTrendingServices(services, 6),
    [services]
  );

  return (
    <ScreenContainer backgroundColor="#f8fafc">
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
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
        <Animated.View
          style={[
            styles.heroCard,
            {
              opacity: heroAnim,
              transform: [
                {
                  translateY: heroAnim.interpolate({
                    inputRange: [0, 1],
                    outputRange: [14, 0],
                  }),
                },
              ],
            },
          ]}
        >
          <View style={styles.heroTopRow}>
            <View style={{ flex: 1, paddingRight: 10 }}>
              <Text style={styles.heroGreeting}>Namaste, {displayName}</Text>
              <Text style={styles.heroTitle}>
                Trusted Home & Local Services
              </Text>
            </View>
            <View style={styles.heroStatPill}>
              <Text style={styles.heroStatLabel}>PAID TOTAL</Text>
              <Text style={styles.heroStatValue}>
                {loading ? "..." : formatAmount(stats.totalPaid)}
              </Text>
            </View>
          </View>

          <Text style={styles.heroSub}>
            Book verified experts in Ambikapur, track requests live, and pay
            invoices seamlessly.
          </Text>

          <View style={styles.heroActions}>
            <TouchableOpacity
              style={styles.heroBtn}
              activeOpacity={0.9}
              onPress={() => router.push("/explore")}
            >
              <Text style={styles.heroBtnText}>Book a Service</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.heroGhostBtn}
              activeOpacity={0.85}
              onPress={() => router.push("/requests")}
            >
              <Text style={styles.heroGhostBtnText}>My Requests</Text>
            </TouchableOpacity>
          </View>
        </Animated.View>

        {/* Category-wise Icons Grid */}
        <Animated.View
          style={{
            opacity: catAnim,
            transform: [
              {
                translateY: catAnim.interpolate({
                  inputRange: [0, 1],
                  outputRange: [16, 0],
                }),
              },
            ],
          }}
        >
          <View style={styles.sectionRow}>
            <Text style={styles.sectionTitle}>Browse by Category</Text>
            <TouchableOpacity onPress={() => router.push("/explore")}>
              <Text style={styles.linkText}>All ({categories.length}) →</Text>
            </TouchableOpacity>
          </View>

          {loading ? (
            <ActivityIndicator color="#4f46e5" style={{ marginVertical: 14 }} />
          ) : categories.length === 0 ? (
            <View style={styles.emptyCard}>
              <Text style={styles.emptyText}>
                Categories will appear here once published.
              </Text>
            </View>
          ) : (
            <View style={styles.categoryGrid}>
              {categories.slice(0, 8).map((cat) => {
                const visual = getCategoryVisualMeta(cat.slug ?? cat.name);
                const catParam = cat.slug ?? cat.name;
                return (
                  <PressableScale
                    key={cat.id}
                    style={styles.categoryCell}
                    onPress={() =>
                      router.push({
                        pathname: "/explore",
                        params: { category: catParam },
                      })
                    }
                  >
                    <View style={styles.categoryCard}>
                      <View
                        style={[
                          styles.categoryIconBox,
                          { backgroundColor: visual.accentBg },
                        ]}
                      >
                        <Text
                          style={[
                            styles.categoryIconText,
                            { color: visual.accentText },
                          ]}
                        >
                          {visual.icon}
                        </Text>
                      </View>
                      <Text style={styles.categoryName} numberOfLines={2}>
                        {cat.name}
                      </Text>
                    </View>
                  </PressableScale>
                );
              })}
            </View>
          )}
        </Animated.View>

        {/* Trending Services Showcase */}
        <Animated.View
          style={{
            opacity: trendAnim,
            transform: [
              {
                translateY: trendAnim.interpolate({
                  inputRange: [0, 1],
                  outputRange: [18, 0],
                }),
              },
            ],
          }}
        >
          <View style={styles.sectionRow}>
            <View style={styles.trendingHeaderLeft}>
              <View style={styles.firePill}>
                <Text style={styles.firePillText}>🔥 TRENDING</Text>
              </View>
              <Text style={styles.sectionTitle}>Popular Now</Text>
            </View>
            <TouchableOpacity onPress={() => router.push("/explore")}>
              <Text style={styles.linkText}>Explore →</Text>
            </TouchableOpacity>
          </View>

          {loading ? (
            <ActivityIndicator color="#4f46e5" style={{ marginVertical: 14 }} />
          ) : trendingServices.length === 0 ? (
            <View style={styles.emptyCard}>
              <Text style={styles.emptyText}>No trending services yet.</Text>
            </View>
          ) : (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.trendingRow}
            >
              {trendingServices.map((srv) => {
                const visual = getCategoryVisualMeta(
                  srv.category?.slug ?? srv.category?.name ?? srv.name
                );
                const displayPrice = srv.basePrice ?? srv.price;

                return (
                  <PressableScale
                    key={srv.id}
                    style={styles.trendCardWrap}
                    onPress={() =>
                      router.push({
                        pathname: "/explore",
                        params: { service: srv.slug ?? srv.id },
                      })
                    }
                  >
                    <View style={styles.trendCard}>
                      <View style={styles.trendTop}>
                        <View
                          style={[
                            styles.trendIconBadge,
                            { backgroundColor: visual.accentBg },
                          ]}
                        >
                          <Text
                            style={[
                              styles.trendIconText,
                              { color: visual.accentText },
                            ]}
                          >
                            {visual.icon}
                          </Text>
                        </View>
                        <Text style={styles.trendTag}>TRENDING</Text>
                      </View>

                      <Text style={styles.trendTitle} numberOfLines={2}>
                        {srv.name}
                      </Text>

                      <Text style={styles.trendCategory} numberOfLines={1}>
                        {srv.category?.name ?? "Verified Service"}
                      </Text>

                      <View style={styles.trendFooter}>
                        <Text style={styles.trendPrice}>
                          {displayPrice != null
                            ? `₹${String(displayPrice)}`
                            : "Estimate"}
                        </Text>
                        <View style={styles.trendBookPill}>
                          <Text style={styles.trendBookText}>Book →</Text>
                        </View>
                      </View>
                    </View>
                  </PressableScale>
                );
              })}
            </ScrollView>
          )}
        </Animated.View>

        {/* Quick Shortcuts */}
        <Text style={[styles.sectionTitle, { marginTop: 20 }]}>
          Quick Shortcuts
        </Text>
        <View style={styles.grid}>
          <PressableScale
            style={styles.tileWrap}
            onPress={() => router.push("/dashboard")}
          >
            <View style={styles.tile}>
              <View style={styles.tileDotIndigo} />
              <Text style={styles.tileTitle}>Dashboard</Text>
              <Text style={styles.tileSub}>Activity & status overview</Text>
            </View>
          </PressableScale>

          <PressableScale
            style={styles.tileWrap}
            onPress={() => router.push("/payables")}
          >
            <View style={styles.tile}>
              <View style={styles.tileDotAmber} />
              <Text style={styles.tileTitle}>Payables</Text>
              <Text style={styles.tileSub}>Pending dues & checkout</Text>
            </View>
          </PressableScale>
        </View>

        {/* Recent Payments */}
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
              Once you pay an invoice or estimate, your receipts will show here.
            </Text>
          </View>
        ) : (
          payments.slice(0, 3).map((p) => {
            const isSuccess = p.status === "SUCCESS";
            const isFailed = p.status === "FAILED";

            return (
              <PressableScale
                key={p.id}
                onPress={() => router.push(`/receipt/${p.id}`)}
              >
                <View style={styles.rowCard}>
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
                    <Text style={styles.rowAmount}>
                      {formatAmount(p.amount)}
                    </Text>
                    <Text style={styles.receiptHint}>Receipt →</Text>
                  </View>
                </View>
              </PressableScale>
            );
          })
        )}
      </ScrollView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  content: { padding: 18, paddingBottom: 28 },
  heroCard: {
    backgroundColor: "#4f46e5",
    borderRadius: 22,
    padding: 18,
    marginBottom: 18,
    shadowColor: "#4f46e5",
    shadowOpacity: 0.22,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 6 },
    elevation: 4,
  },
  heroTopRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
  },
  heroGreeting: {
    color: "#c7d2fe",
    fontSize: 12,
    fontWeight: "700",
  },
  heroTitle: {
    color: "#ffffff",
    fontSize: 21,
    fontWeight: "800",
    marginTop: 3,
    lineHeight: 26,
  },
  heroStatPill: {
    backgroundColor: "#3730a3",
    borderWidth: 1,
    borderColor: "#818cf8",
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 14,
    alignItems: "flex-end",
  },
  heroStatLabel: {
    color: "#c7d2fe",
    fontSize: 9,
    fontWeight: "800",
    letterSpacing: 0.6,
  },
  heroStatValue: {
    color: "#ffffff",
    fontSize: 14,
    fontWeight: "800",
    marginTop: 2,
  },
  heroSub: {
    color: "#eef2ff",
    fontSize: 13,
    marginTop: 10,
    lineHeight: 18,
  },
  heroActions: {
    flexDirection: "row",
    gap: 10,
    marginTop: 14,
  },
  heroBtn: {
    backgroundColor: "#ffffff",
    paddingHorizontal: 15,
    paddingVertical: 10,
    borderRadius: 12,
  },
  heroBtnText: { color: "#4f46e5", fontWeight: "800", fontSize: 13 },
  heroGhostBtn: {
    paddingHorizontal: 15,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#a5b4fc",
  },
  heroGhostBtnText: { color: "#ffffff", fontWeight: "700", fontSize: 13 },
  sectionRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 8,
    marginBottom: 10,
  },
  sectionTitle: { fontSize: 16, fontWeight: "800", color: "#111827" },
  linkText: { fontSize: 13, fontWeight: "700", color: "#4f46e5" },
  categoryGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    rowGap: 10,
    marginBottom: 14,
  },
  categoryCell: {
    width: "23.5%",
  },
  categoryCard: {
    backgroundColor: "#ffffff",
    borderRadius: 16,
    paddingVertical: 12,
    paddingHorizontal: 6,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#e5e7eb",
  },
  categoryIconBox: {
    width: 42,
    height: 42,
    borderRadius: 14,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 7,
  },
  categoryIconText: {
    fontSize: 19,
    fontWeight: "800",
  },
  categoryName: {
    fontSize: 11,
    fontWeight: "700",
    color: "#1f2937",
    textAlign: "center",
    lineHeight: 14,
  },
  trendingHeaderLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  firePill: {
    backgroundColor: "#fff7ed",
    borderWidth: 1,
    borderColor: "#fed7aa",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
  },
  firePillText: {
    fontSize: 10,
    fontWeight: "800",
    color: "#ea580c",
  },
  trendingRow: {
    paddingRight: 8,
    gap: 12,
  },
  trendCardWrap: {
    width: 210,
  },
  trendCard: {
    backgroundColor: "#ffffff",
    borderRadius: 18,
    padding: 14,
    borderWidth: 1,
    borderColor: "#e0e7ff",
    shadowColor: "#4f46e5",
    shadowOpacity: 0.06,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
    elevation: 2,
  },
  trendTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 10,
  },
  trendIconBadge: {
    width: 36,
    height: 36,
    borderRadius: 11,
    justifyContent: "center",
    alignItems: "center",
  },
  trendIconText: {
    fontSize: 17,
    fontWeight: "800",
  },
  trendTag: {
    fontSize: 9,
    fontWeight: "800",
    color: "#ea580c",
    backgroundColor: "#fff7ed",
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 999,
  },
  trendTitle: {
    fontSize: 15,
    fontWeight: "800",
    color: "#111827",
    minHeight: 38,
  },
  trendCategory: {
    fontSize: 11,
    fontWeight: "600",
    color: "#6b7280",
    marginTop: 4,
  },
  trendFooter: {
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: "#f3f4f6",
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  trendPrice: {
    fontSize: 15,
    fontWeight: "800",
    color: "#111827",
  },
  trendBookPill: {
    backgroundColor: "#eef2ff",
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
  },
  trendBookText: {
    fontSize: 11,
    fontWeight: "800",
    color: "#4f46e5",
  },
  grid: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 10,
    marginBottom: 14,
  },
  tileWrap: {
    width: "48.5%",
  },
  tile: {
    backgroundColor: "#ffffff",
    borderWidth: 1,
    borderColor: "#e5e7eb",
    borderRadius: 16,
    padding: 14,
  },
  tileDotIndigo: {
    width: 9,
    height: 9,
    borderRadius: 5,
    backgroundColor: "#4f46e5",
    marginBottom: 8,
  },
  tileDotAmber: {
    width: 9,
    height: 9,
    borderRadius: 5,
    backgroundColor: "#d97706",
    marginBottom: 8,
  },
  tileTitle: { fontSize: 15, fontWeight: "800", color: "#111827" },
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
  rowTitle: { fontSize: 14, fontWeight: "700", color: "#111827" },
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
  rowSub: { fontSize: 11, color: "#6b7280", fontWeight: "700" },
  successText: { color: "#15803d" },
  failedText: { color: "#dc2626" },
  rowAmount: { fontSize: 15, fontWeight: "800", color: "#111827" },
  receiptHint: {
    fontSize: 11,
    fontWeight: "700",
    color: "#4f46e5",
    marginTop: 3,
  },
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