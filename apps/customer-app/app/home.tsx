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
import { Brand, Colors } from "@/constants/theme";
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
      toValue: 0.97,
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
    Animated.stagger(75, [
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
    <ScreenContainer backgroundColor={Colors.light.background}>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            tintColor={Brand.secondary}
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
            <ActivityIndicator
              color={Brand.secondary}
              style={{ marginVertical: 14 }}
            />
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
                <Text style={styles.firePillText}>TRENDING</Text>
              </View>
              <Text style={styles.sectionTitle}>Popular Now</Text>
            </View>
            <TouchableOpacity onPress={() => router.push("/explore")}>
              <Text style={styles.linkText}>Explore →</Text>
            </TouchableOpacity>
          </View>

          {loading ? (
            <ActivityIndicator
              color={Brand.secondary}
              style={{ marginVertical: 14 }}
            />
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

        <Text style={[styles.sectionTitle, { marginTop: 20 }]}>
          Quick Shortcuts
        </Text>
        <View style={styles.grid}>
          <PressableScale
            style={styles.tileWrap}
            onPress={() => router.push("/dashboard")}
          >
            <View style={styles.tile}>
              <View style={styles.tileDotSecondary} />
              <Text style={styles.tileTitle}>Dashboard</Text>
              <Text style={styles.tileSub}>Activity & status overview</Text>
            </View>
          </PressableScale>

          <PressableScale
            style={styles.tileWrap}
            onPress={() => router.push("/payables")}
          >
            <View style={styles.tile}>
              <View style={styles.tileDotPrimary} />
              <Text style={styles.tileTitle}>Payables</Text>
              <Text style={styles.tileSub}>Pending dues & checkout</Text>
            </View>
          </PressableScale>
        </View>

        <View style={styles.sectionRow}>
          <Text style={styles.sectionTitle}>Recent Payments</Text>
          <TouchableOpacity onPress={() => router.push("/payments")}>
            <Text style={styles.linkText}>See all →</Text>
          </TouchableOpacity>
        </View>

        {loading ? (
          <ActivityIndicator color={Brand.secondary} style={{ marginTop: 12 }} />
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
    backgroundColor: Brand.ink,
    borderRadius: 22,
    padding: 18,
    marginBottom: 18,
    borderWidth: 1,
    borderColor: "rgba(217, 119, 6, 0.35)",
  },
  heroTopRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
  },
  heroGreeting: {
    color: "#FDE68A",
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
    backgroundColor: "rgba(21, 128, 61, 0.25)",
    borderWidth: 1,
    borderColor: "rgba(34, 197, 94, 0.55)",
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 14,
    alignItems: "flex-end",
  },
  heroStatLabel: {
    color: "#BBF7D0",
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
    color: "#CBD5E1",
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
    backgroundColor: Brand.primary,
    paddingHorizontal: 15,
    paddingVertical: 10,
    borderRadius: 12,
  },
  heroBtnText: { color: "#ffffff", fontWeight: "800", fontSize: 13 },
  heroGhostBtn: {
    paddingHorizontal: 15,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "rgba(253, 230, 138, 0.55)",
  },
  heroGhostBtnText: { color: "#ffffff", fontWeight: "700", fontSize: 13 },
  sectionRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 8,
    marginBottom: 10,
  },
  sectionTitle: { fontSize: 16, fontWeight: "800", color: Colors.light.text },
  linkText: { fontSize: 13, fontWeight: "700", color: Brand.secondary },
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
    backgroundColor: Colors.light.surface,
    borderRadius: 16,
    paddingVertical: 12,
    paddingHorizontal: 6,
    alignItems: "center",
    borderWidth: 1,
    borderColor: Colors.light.border,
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
    backgroundColor: Brand.primarySoft,
    borderWidth: 1,
    borderColor: "#FCD34D",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
  },
  firePillText: {
    fontSize: 10,
    fontWeight: "800",
    color: "#B45309",
  },
  trendingRow: {
    paddingRight: 8,
    gap: 12,
  },
  trendCardWrap: {
    width: 210,
  },
  trendCard: {
    backgroundColor: Colors.light.surface,
    borderRadius: 18,
    padding: 14,
    borderWidth: 1,
    borderColor: Colors.light.border,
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
    color: "#B45309",
    backgroundColor: Brand.primarySoft,
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 999,
  },
  trendTitle: {
    fontSize: 15,
    fontWeight: "800",
    color: Colors.light.text,
    minHeight: 38,
  },
  trendCategory: {
    fontSize: 11,
    fontWeight: "600",
    color: Colors.light.textSecondary,
    marginTop: 4,
  },
  trendFooter: {
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: "#f1f5f9",
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  trendPrice: {
    fontSize: 15,
    fontWeight: "800",
    color: Colors.light.text,
  },
  trendBookPill: {
    backgroundColor: Brand.secondarySoft,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
  },
  trendBookText: {
    fontSize: 11,
    fontWeight: "800",
    color: Brand.secondary,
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
    backgroundColor: Colors.light.surface,
    borderWidth: 1,
    borderColor: Colors.light.border,
    borderRadius: 16,
    padding: 14,
  },
  tileDotSecondary: {
    width: 9,
    height: 9,
    borderRadius: 5,
    backgroundColor: Brand.secondary,
    marginBottom: 8,
  },
  tileDotPrimary: {
    width: 9,
    height: 9,
    borderRadius: 5,
    backgroundColor: Brand.primary,
    marginBottom: 8,
  },
  tileTitle: { fontSize: 15, fontWeight: "800", color: Colors.light.text },
  tileSub: { fontSize: 12, color: Colors.light.textSecondary, marginTop: 4 },
  rowCard: {
    backgroundColor: Colors.light.surface,
    borderWidth: 1,
    borderColor: Colors.light.border,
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
  rowTitle: { fontSize: 14, fontWeight: "700", color: Colors.light.text },
  statusBadge: {
    alignSelf: "flex-start",
    backgroundColor: "#f1f5f9",
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 999,
  },
  successBadge: {
    backgroundColor: Brand.secondarySoft,
  },
  failedBadge: {
    backgroundColor: "#fee2e2",
  },
  rowSub: { fontSize: 11, color: Colors.light.textSecondary, fontWeight: "700" },
  successText: { color: Brand.secondary },
  failedText: { color: "#dc2626" },
  rowAmount: { fontSize: 15, fontWeight: "800", color: Colors.light.text },
  receiptHint: {
    fontSize: 11,
    fontWeight: "700",
    color: Brand.secondary,
    marginTop: 3,
  },
  emptyCard: {
    backgroundColor: Colors.light.surface,
    borderWidth: 1,
    borderColor: Colors.light.border,
    borderRadius: 16,
    padding: 16,
  },
  emptyTitle: { fontSize: 14, fontWeight: "700", color: Colors.light.text },
  emptyText: { fontSize: 13, color: Colors.light.textSecondary, marginTop: 4 },
});
