import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
  Alert,
  RefreshControl,
  Animated,
  Linking,
} from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { ScreenContainer } from "@/components/ScreenContainer";
import { useAuth } from "@/lib/auth";
import { apiRequest } from "@/lib/api";

type RequestHistoryItem = {
  id: string;
  fromStatus?: string | null;
  toStatus: string;
  note?: string | null;
  createdAt?: string;
};

type RequestDetailData = {
  id: string;
  reference: string;
  status: string;
  customerName: string;
  customerPhone: string;
  customerAddress?: string | null;
  notes?: string | null;
  formData?: Record<string, unknown> | null;
  service?: {
    id: string;
    slug?: string;
    name: string;
    tier?: string | null;
    visitFee?: string | number | null;
    basePrice?: string | number | null;
  } | null;
  history?: RequestHistoryItem[];
};

type TrackingPayload = {
  requestId: string;
  reference: string;
  requestStatus: string;
  trackingFeatureEnabled: boolean;
  job: {
    id: string;
    jobNumber: string;
    status: string;
    scheduledAt: string | null;
    startedAt: string | null;
    arrivedAt: string | null;
    completedAt: string | null;
    worker: {
      id: string;
      name: string | null;
      phone: string;
    } | null;
    liveLocation: {
      lat: number;
      lng: number;
      lastLocationAt: string | null;
      mapUrl: string | null;
    } | null;
  } | null;
};

const ACTIVE_JOB_STATUSES = new Set([
  "ASSIGNED",
  "ON_THE_WAY",
  "ARRIVED",
  "IN_PROGRESS",
]);

export default function RequestDetailScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ id?: string }>();
  const { token } = useAuth();

  const requestId = params.id ?? "";

  const [detail, setDetail] = useState<RequestDetailData | null>(null);
  const [tracking, setTracking] = useState<TrackingPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const cardAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!loading && detail) {
      Animated.spring(cardAnim, {
        toValue: 1,
        useNativeDriver: true,
        speed: 18,
        bounciness: 6,
      }).start();
    }
  }, [loading, detail, cardAnim]);

  const loadTracking = useCallback(async () => {
    if (!token || !requestId) return;
    try {
      const res = await apiRequest<unknown>(
        `/api/v1/customer/requests/${encodeURIComponent(requestId)}/tracking`,
        { token }
      );
      const data =
        res && typeof res === "object" && "data" in res && (res as { data?: unknown }).data
          ? ((res as { data: TrackingPayload }).data)
          : (res as TrackingPayload);
      setTracking(data);
    } catch {
      // Ignore transient tracking polling error
    }
  }, [token, requestId]);

  const loadDetail = useCallback(async () => {
    if (!token || !requestId) {
      setLoading(false);
      setRefreshing(false);
      return;
    }

    try {
      const [data] = await Promise.all([
        apiRequest<RequestDetailData>(
          `/api/v1/customer/requests/${encodeURIComponent(requestId)}`,
          { token }
        ),
        loadTracking(),
      ]);
      setDetail(data);
    } catch (error) {
      Alert.alert(
        "Error",
        error instanceof Error ? error.message : "Unable to load request"
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [token, requestId, loadTracking]);

  useEffect(() => {
    loadDetail();
  }, [loadDetail]);

  useEffect(() => {
    const jobStatus = tracking?.job?.status ?? "";
    if (!ACTIVE_JOB_STATUSES.has(jobStatus)) return;

    const timer = setInterval(() => {
      loadTracking();
    }, 15000);

    return () => clearInterval(timer);
  }, [tracking?.job?.status, loadTracking]);

  const formEntries = Object.entries(detail?.formData ?? {}).filter(
    ([, val]) => val !== undefined && val !== null && String(val).trim() !== ""
  );

  const activeJob = tracking?.job ?? null;
  const liveLoc = activeJob?.liveLocation ?? null;

  return (
    <ScreenContainer
      backgroundColor="#f8fafc"
      headerTitle="Request Details"
      headerSubtitle={
        detail?.reference ? `Ref: ${detail.reference}` : "Live Status & Timeline"
      }
    >
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            tintColor="#4f46e5"
            onRefresh={() => {
              setRefreshing(true);
              loadDetail();
            }}
          />
        }
      >
        <View style={styles.navStrip}>
          <TouchableOpacity
            style={styles.stripBackBtn}
            onPress={() =>
              router.canGoBack() ? router.back() : router.replace("/requests")
            }
          >
            <Text style={styles.stripBackText}>← All Requests</Text>
          </TouchableOpacity>
          <Text style={styles.stripRef}>
            {detail?.reference ? `#${detail.reference}` : ""}
          </Text>
        </View>

        {loading ? (
          <ActivityIndicator
            size="large"
            color="#4f46e5"
            style={{ marginTop: 28 }}
          />
        ) : !detail ? (
          <View style={styles.card}>
            <Text style={styles.emptyText}>Request details not found.</Text>
          </View>
        ) : (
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
            <View style={styles.heroCard}>
              <View style={styles.rowBetween}>
                <Text style={styles.serviceTitle}>
                  {detail.service?.name ?? "Service Request"}
                </Text>
                <View style={styles.statusPill}>
                  <Text style={styles.statusPillText}>{detail.status}</Text>
                </View>
              </View>
              <Text style={styles.heroRef}>Reference: {detail.reference}</Text>

              <TouchableOpacity
                style={styles.payBtn}
                activeOpacity={0.9}
                onPress={() => router.push("/payables")}
              >
                <Text style={styles.payBtnText}>Go to Payables & Pay Now →</Text>
              </TouchableOpacity>
            </View>

            {activeJob ? (
              <View style={styles.card}>
                <View style={styles.rowBetween}>
                  <Text style={styles.sectionTitle}>Assigned Professional & Tracking</Text>
                  <View style={styles.jobBadge}>
                    <Text style={styles.jobBadgeText}>
                      {activeJob.status.replaceAll("_", " ")}
                    </Text>
                  </View>
                </View>

                <Text style={styles.label}>Job Number</Text>
                <Text style={styles.value}>{activeJob.jobNumber}</Text>

                {activeJob.worker ? (
                  <>
                    <Text style={styles.label}>Technician / Partner</Text>
                    <Text style={styles.value}>
                      {activeJob.worker.name || "1nest Partner"} •{" "}
                      {activeJob.worker.phone}
                    </Text>
                  </>
                ) : null}

                {liveLoc ? (
                  <View style={styles.liveBox}>
                    <View style={styles.liveHeader}>
                      <View style={styles.liveDot} />
                      <Text style={styles.liveTitle}>
                        Partner Live Location Active
                      </Text>
                    </View>
                    <Text style={styles.liveMeta}>
                      Coordinates: {liveLoc.lat.toFixed(5)}, {liveLoc.lng.toFixed(5)}
                      {liveLoc.lastLocationAt
                        ? ` • Updated ${new Date(
                            liveLoc.lastLocationAt
                          ).toLocaleTimeString()}`
                        : ""}
                    </Text>
                    {liveLoc.mapUrl ? (
                      <TouchableOpacity
                        style={styles.mapBtn}
                        onPress={() => Linking.openURL(liveLoc.mapUrl!)}
                      >
                        <Text style={styles.mapBtnText}>
                          Open Live Location on Map →
                        </Text>
                      </TouchableOpacity>
                    ) : null}
                  </View>
                ) : ACTIVE_JOB_STATUSES.has(activeJob.status) ? (
                  <Text style={styles.trackingHint}>
                    Live GPS sharing activates automatically once your assigned
                    partner starts transit.
                  </Text>
                ) : null}
              </View>
            ) : null}

            <View style={styles.card}>
              <Text style={styles.sectionTitle}>Customer & Location</Text>

              <Text style={styles.label}>Customer</Text>
              <Text style={styles.value}>
                {detail.customerName} • {detail.customerPhone}
              </Text>

              {detail.customerAddress ? (
                <>
                  <Text style={styles.label}>Address</Text>
                  <Text style={styles.value}>{detail.customerAddress}</Text>
                </>
              ) : null}

              {detail.notes ? (
                <>
                  <Text style={styles.label}>Notes</Text>
                  <Text style={styles.value}>{detail.notes}</Text>
                </>
              ) : null}
            </View>

            {formEntries.length > 0 ? (
              <View style={styles.card}>
                <Text style={styles.sectionTitle}>Submitted Details</Text>
                {formEntries.map(([key, val]) => (
                  <View key={key} style={styles.kvRow}>
                    <Text style={styles.kvKey}>{key}</Text>
                    <Text style={styles.kvVal}>{String(val)}</Text>
                  </View>
                ))}
              </View>
            ) : null}

            {(detail.history ?? []).length > 0 ? (
              <View style={styles.card}>
                <Text style={styles.sectionTitle}>Status Timeline</Text>
                {(detail.history ?? []).map((h) => (
                  <View key={h.id} style={styles.historyItem}>
                    <View style={styles.historyDotRow}>
                      <View style={styles.historyDot} />
                      <Text style={styles.historyStatus}>{h.toStatus}</Text>
                    </View>
                    {h.note ? (
                      <Text style={styles.historyNote}>{h.note}</Text>
                    ) : null}
                  </View>
                ))}
              </View>
            ) : null}
          </Animated.View>
        )}
      </ScrollView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  content: { padding: 18, paddingBottom: 36 },
  navStrip: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
  },
  stripBackBtn: {
    backgroundColor: "#eef2ff",
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 999,
  },
  stripBackText: {
    color: "#4f46e5",
    fontWeight: "700",
    fontSize: 12,
  },
  stripRef: {
    fontSize: 12,
    fontWeight: "700",
    color: "#6b7280",
  },
  heroCard: {
    backgroundColor: "#4f46e5",
    borderRadius: 20,
    padding: 18,
    marginBottom: 14,
    shadowColor: "#4f46e5",
    shadowOpacity: 0.2,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 5 },
    elevation: 3,
  },
  rowBetween: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    gap: 8,
  },
  serviceTitle: {
    fontSize: 19,
    fontWeight: "800",
    color: "#ffffff",
    flex: 1,
  },
  statusPill: {
    backgroundColor: "rgba(255,255,255,0.18)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.35)",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  statusPillText: {
    fontSize: 11,
    fontWeight: "800",
    color: "#ffffff",
  },
  heroRef: {
    marginTop: 6,
    fontSize: 13,
    fontWeight: "600",
    color: "#e0e7ff",
  },
  payBtn: {
    marginTop: 16,
    backgroundColor: "#ffffff",
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: "center",
  },
  payBtnText: { color: "#4f46e5", fontWeight: "800", fontSize: 14 },
  card: {
    backgroundColor: "#ffffff",
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: "#e5e7eb",
    marginBottom: 14,
  },
  jobBadge: {
    backgroundColor: "#eef2ff",
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 999,
  },
  jobBadgeText: {
    fontSize: 11,
    fontWeight: "800",
    color: "#4338ca",
  },
  liveBox: {
    marginTop: 12,
    padding: 12,
    borderRadius: 12,
    backgroundColor: "#ecfdf5",
    borderWidth: 1,
    borderColor: "#a7f3d0",
  },
  liveHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  liveDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: "#10b981",
  },
  liveTitle: {
    fontSize: 13,
    fontWeight: "800",
    color: "#065f46",
  },
  liveMeta: {
    marginTop: 4,
    fontSize: 12,
    color: "#047857",
  },
  mapBtn: {
    marginTop: 10,
    backgroundColor: "#059669",
    borderRadius: 10,
    paddingVertical: 9,
    alignItems: "center",
  },
  mapBtnText: {
    color: "#ffffff",
    fontSize: 12,
    fontWeight: "800",
  },
  trackingHint: {
    marginTop: 10,
    fontSize: 12,
    color: "#6b7280",
  },
  label: {
    marginTop: 10,
    fontSize: 11,
    fontWeight: "700",
    textTransform: "uppercase",
    letterSpacing: 0.4,
    color: "#6b7280",
  },
  value: { marginTop: 3, fontSize: 14, fontWeight: "600", color: "#111827" },
  sectionTitle: {
    fontSize: 15,
    fontWeight: "800",
    color: "#111827",
    marginBottom: 8,
  },
  kvRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 7,
    borderBottomWidth: 1,
    borderBottomColor: "#f3f4f6",
    gap: 12,
  },
  kvKey: { fontSize: 13, fontWeight: "600", color: "#4b5563" },
  kvVal: {
    fontSize: 13,
    fontWeight: "700",
    color: "#111827",
    flex: 1,
    textAlign: "right",
  },
  historyItem: {
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: "#f3f4f6",
  },
  historyDotRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  historyDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: "#4f46e5",
  },
  historyStatus: { fontSize: 13, fontWeight: "800", color: "#111827" },
  historyNote: { fontSize: 12, color: "#6b7280", marginTop: 3, paddingLeft: 16 },
  emptyText: { fontSize: 13, color: "#6b7280" },
});