import React, { useCallback, useEffect, useState } from "react";
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  RefreshControl,
} from "react-native";
import { useRouter } from "expo-router";
import { ScreenContainer } from "@/components/ScreenContainer";
import { useAuth } from "@/lib/auth";
import { fetchCustomerRequests } from "@/lib/payments";

type CustomerRequestRow = {
  id: string;
  reference?: string;
  status?: string;
  customerAddress?: string | null;
  notes?: string | null;
  createdAt?: string;
  service?: {
    id: string;
    slug?: string;
    name: string;
    visitFee?: string | number | null;
    basePrice?: string | number | null;
  } | null;
};

export default function CustomerRequestsScreen() {
  const router = useRouter();
  const { token } = useAuth();

  const [requests, setRequests] = useState<CustomerRequestRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadRequests = useCallback(async () => {
    if (!token) {
      setLoading(false);
      setRefreshing(false);
      return;
    }

    try {
      const list = await fetchCustomerRequests(token);
      setRequests(Array.isArray(list) ? (list as CustomerRequestRow[]) : []);
    } catch {
      setRequests([]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [token]);

  useEffect(() => {
    loadRequests();
  }, [loadRequests]);

  function handleBack() {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace("/dashboard");
    }
  }

  return (
    <ScreenContainer backgroundColor="#f9fafb">
      <View style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity onPress={handleBack}>
            <Text style={styles.back}>← Back</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={() => router.push("/payables")}>
            <Text style={styles.back}>Payables</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.titleRow}>
          <View>
            <Text style={styles.title}>My Requests</Text>
            <Text style={styles.subtitle}>
              Track status and pay for your submitted service requests.
            </Text>
          </View>
          <TouchableOpacity
            style={styles.newBtn}
            onPress={() => router.push("/explore")}
          >
            <Text style={styles.newBtnText}>+ New</Text>
          </TouchableOpacity>
        </View>

        {loading ? (
          <ActivityIndicator
            size="large"
            color="#4f46e5"
            style={{ marginTop: 24 }}
          />
        ) : (
          <FlatList
            data={requests}
            keyExtractor={(item) => item.id}
            contentContainerStyle={{ paddingBottom: 28 }}
            refreshControl={
              <RefreshControl
                refreshing={refreshing}
                tintColor="#4f46e5"
                onRefresh={() => {
                  setRefreshing(true);
                  loadRequests();
                }}
              />
            }
            ListEmptyComponent={
              <View style={styles.emptyCard}>
                <Text style={styles.emptyText}>
                  No service requests found yet.
                </Text>
              </View>
            }
            renderItem={({ item }) => {
              const fee = item.service?.basePrice ?? item.service?.visitFee;
              return (
                <TouchableOpacity
                  style={styles.card}
                  onPress={() =>
                    router.push({
                      pathname: "/requests/[id]",
                      params: { id: item.id },
                    })
                  }
                >
                  <View style={styles.cardTop}>
                    <Text style={styles.serviceName}>
                      {item.service?.name ?? "Service Request"}
                    </Text>
                    <Text style={styles.statusBadge}>{item.status ?? "NEW"}</Text>
                  </View>

                  {item.reference ? (
                    <Text style={styles.refText}>Ref: {item.reference}</Text>
                  ) : null}

                  {item.customerAddress ? (
                    <Text style={styles.addressText} numberOfLines={2}>
                      {item.customerAddress}
                    </Text>
                  ) : null}

                  <View style={styles.cardFooter}>
                    <Text style={styles.priceText}>
                      {fee != null ? `₹${String(fee)}` : "Estimate Pending"}
                    </Text>
                    <Text style={styles.viewLink}>View & Pay →</Text>
                  </View>
                </TouchableOpacity>
              );
            }}
          />
        )}
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 20, backgroundColor: "#f9fafb" },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 12,
  },
  back: { color: "#4f46e5", fontWeight: "600", fontSize: 14 },
  titleRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
    gap: 10,
  },
  title: { fontSize: 24, fontWeight: "bold", color: "#111827" },
  subtitle: { fontSize: 13, color: "#6b7280", marginTop: 2 },
  newBtn: {
    backgroundColor: "#4f46e5",
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 10,
  },
  newBtnText: { color: "#ffffff", fontWeight: "700", fontSize: 13 },
  card: {
    backgroundColor: "#ffffff",
    borderRadius: 16,
    padding: 16,
    marginTop: 12,
    borderWidth: 1,
    borderColor: "#e5e7eb",
  },
  cardTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 8,
  },
  serviceName: {
    fontSize: 16,
    fontWeight: "700",
    color: "#111827",
    flex: 1,
  },
  statusBadge: {
    fontSize: 11,
    fontWeight: "700",
    color: "#4f46e5",
    backgroundColor: "#eef2ff",
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 999,
  },
  refText: {
    marginTop: 6,
    fontSize: 12,
    fontWeight: "600",
    color: "#374151",
  },
  addressText: {
    marginTop: 4,
    fontSize: 13,
    color: "#6b7280",
  },
  cardFooter: {
    marginTop: 12,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  priceText: { fontSize: 14, fontWeight: "700", color: "#111827" },
  viewLink: { fontSize: 13, fontWeight: "700", color: "#4f46e5" },
  emptyCard: {
    marginTop: 16,
    backgroundColor: "#ffffff",
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: "#e5e7eb",
  },
  emptyText: { color: "#6b7280", fontSize: 13 },
});