import React, { useCallback, useEffect, useState } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
  Alert,
  RefreshControl,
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

export default function RequestDetailScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ id?: string }>();
  const { token } = useAuth();

  const requestId = params.id ?? "";

  const [detail, setDetail] = useState<RequestDetailData | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadDetail = useCallback(async () => {
    if (!token || !requestId) {
      setLoading(false);
      setRefreshing(false);
      return;
    }

    try {
      const data = await apiRequest<RequestDetailData>(
        `/api/v1/customer/requests/${encodeURIComponent(requestId)}`,
        { token }
      );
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
  }, [token, requestId]);

  useEffect(() => {
    loadDetail();
  }, [loadDetail]);

  const formEntries = Object.entries(detail?.formData ?? {}).filter(
    ([, val]) => val !== undefined && val !== null && String(val).trim() !== ""
  );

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
              loadDetail();
            }}
          />
        }
      >
        <View style={styles.header}>
          <TouchableOpacity
            onPress={() =>
              router.canGoBack() ? router.back() : router.replace("/requests")
            }
          >
            <Text style={styles.back}>← Back</Text>
          </TouchableOpacity>

          <TouchableOpacity onPress={() => router.push("/payables")}>
            <Text style={styles.back}>Payables</Text>
          </TouchableOpacity>
        </View>

        {loading ? (
          <ActivityIndicator
            size="large"
            color="#4f46e5"
            style={{ marginTop: 24 }}
          />
        ) : !detail ? (
          <View style={styles.card}>
            <Text style={styles.emptyText}>Request details not found.</Text>
          </View>
        ) : (
          <>
            <View style={styles.card}>
              <View style={styles.rowBetween}>
                <Text style={styles.serviceTitle}>
                  {detail.service?.name ?? "Service Request"}
                </Text>
                <Text style={styles.badge}>{detail.status}</Text>
              </View>
              <Text style={styles.ref}>Reference: {detail.reference}</Text>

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

              <TouchableOpacity
                style={styles.payBtn}
                onPress={() => router.push("/payables")}
              >
                <Text style={styles.payBtnText}>Go to Payables & Pay Now</Text>
              </TouchableOpacity>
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
                    <Text style={styles.historyStatus}>{h.toStatus}</Text>
                    {h.note ? (
                      <Text style={styles.historyNote}>{h.note}</Text>
                    ) : null}
                  </View>
                ))}
              </View>
            ) : null}
          </>
        )}
      </ScrollView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  content: { padding: 20, paddingBottom: 36 },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 14,
  },
  back: { color: "#4f46e5", fontWeight: "600", fontSize: 14 },
  card: {
    backgroundColor: "#ffffff",
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: "#e5e7eb",
    marginBottom: 14,
  },
  rowBetween: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 8,
  },
  serviceTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: "#111827",
    flex: 1,
  },
  badge: {
    fontSize: 11,
    fontWeight: "700",
    color: "#4f46e5",
    backgroundColor: "#eef2ff",
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 999,
  },
  ref: { marginTop: 6, fontSize: 13, fontWeight: "600", color: "#374151" },
  label: {
    marginTop: 12,
    fontSize: 12,
    fontWeight: "700",
    color: "#6b7280",
  },
  value: { marginTop: 2, fontSize: 14, color: "#111827" },
  payBtn: {
    marginTop: 16,
    backgroundColor: "#4f46e5",
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: "center",
  },
  payBtnText: { color: "#ffffff", fontWeight: "700", fontSize: 14 },
  sectionTitle: {
    fontSize: 15,
    fontWeight: "700",
    color: "#111827",
    marginBottom: 10,
  },
  kvRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 6,
    borderBottomWidth: 1,
    borderBottomColor: "#f3f4f6",
    gap: 12,
  },
  kvKey: { fontSize: 13, fontWeight: "600", color: "#4b5563" },
  kvVal: { fontSize: 13, color: "#111827", flex: 1, textAlign: "right" },
  historyItem: {
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: "#f3f4f6",
  },
  historyStatus: { fontSize: 13, fontWeight: "700", color: "#111827" },
  historyNote: { fontSize: 12, color: "#6b7280", marginTop: 2 },
  emptyText: { fontSize: 13, color: "#6b7280" },
});