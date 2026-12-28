import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  View,
  Text,
  FlatList,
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

function AnimatedRequestCard({
  item,
  index,
  onPress,
}: {
  item: CustomerRequestRow;
  index: number;
  onPress: () => void;
}) {
  const mountAnim = useRef(new Animated.Value(0)).current;
  const pressScale = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    Animated.timing(mountAnim, {
      toValue: 1,
      duration: 320,
      delay: Math.min(index * 55, 320),
      useNativeDriver: true,
    }).start();
  }, [index, mountAnim]);

  function onPressIn() {
    Animated.spring(pressScale, {
      toValue: 0.974,
      useNativeDriver: true,
      speed: 36,
      bounciness: 4,
    }).start();
  }

  function onPressOut() {
    Animated.spring(pressScale, {
      toValue: 1,
      useNativeDriver: true,
      speed: 28,
      bounciness: 6,
    }).start();
  }

  const fee = item.service?.basePrice ?? item.service?.visitFee;
  const translateY = mountAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [14, 0],
  });

  return (
    <Animated.View
      style={{
        opacity: mountAnim,
        transform: [{ translateY }, { scale: pressScale }],
      }}
    >
      <TouchableOpacity
        style={styles.card}
        activeOpacity={0.94}
        onPressIn={onPressIn}
        onPressOut={onPressOut}
        onPress={onPress}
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
    </Animated.View>
  );
}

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

  return (
    <ScreenContainer backgroundColor={Colors.light.background}>
      <View style={styles.container}>
        <View style={styles.titleRow}>
          <View style={{ flex: 1 }}>
            <Text style={styles.title}>My Requests</Text>
            <Text style={styles.subtitle}>
              Track status and pay for your submitted service requests.
            </Text>
          </View>
          <TouchableOpacity
            style={styles.newBtn}
            activeOpacity={0.88}
            onPress={() => router.push("/explore")}
          >
            <Text style={styles.newBtnText}>+ New</Text>
          </TouchableOpacity>
        </View>

        {loading ? (
          <ActivityIndicator
            size="large"
            color={Brand.secondary}
            style={{ marginTop: 24 }}
          />
        ) : (
          <FlatList
            data={requests}
            keyExtractor={(item) => item.id}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{ paddingBottom: 28 }}
            refreshControl={
              <RefreshControl
                refreshing={refreshing}
                tintColor={Brand.secondary}
                onRefresh={() => {
                  setRefreshing(true);
                  loadRequests();
                }}
              />
            }
            ListEmptyComponent={
              <View style={styles.emptyCard}>
                <Text style={styles.emptyTitle}>No requests yet</Text>
                <Text style={styles.emptyText}>
                  Tap "+ New" to explore services and book your first request.
                </Text>
              </View>
            }
            renderItem={({ item, index }) => (
              <AnimatedRequestCard
                item={item}
                index={index}
                onPress={() =>
                  router.push({
                    pathname: "/requests/[id]",
                    params: { id: item.id },
                  })
                }
              />
            )}
          />
        )}
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, paddingHorizontal: 18, paddingTop: 14 },
  titleRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 10,
    gap: 10,
  },
  title: { fontSize: 21, fontWeight: "800", color: Colors.light.text },
  subtitle: { fontSize: 12, color: Colors.light.textSecondary, marginTop: 2 },
  newBtn: {
    backgroundColor: Brand.primary,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 12,
  },
  newBtnText: { color: "#ffffff", fontWeight: "800", fontSize: 13 },
  card: {
    backgroundColor: Colors.light.surface,
    borderRadius: 18,
    padding: 16,
    marginTop: 12,
    borderWidth: 1,
    borderColor: Colors.light.border,
  },
  cardTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 8,
  },
  serviceName: {
    fontSize: 16,
    fontWeight: "800",
    color: Colors.light.text,
    flex: 1,
  },
  statusBadge: {
    fontSize: 11,
    fontWeight: "700",
    color: Brand.secondary,
    backgroundColor: Brand.secondarySoft,
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 999,
  },
  refText: {
    marginTop: 7,
    fontSize: 12,
    fontWeight: "700",
    color: "#374151",
  },
  addressText: {
    marginTop: 4,
    fontSize: 13,
    color: Colors.light.textSecondary,
    lineHeight: 18,
  },
  cardFooter: {
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: "#f1f5f9",
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  priceText: { fontSize: 15, fontWeight: "800", color: Colors.light.text },
  viewLink: { fontSize: 13, fontWeight: "800", color: Brand.secondary },
  emptyCard: {
    marginTop: 14,
    backgroundColor: Colors.light.surface,
    borderRadius: 18,
    padding: 18,
    borderWidth: 1,
    borderColor: Colors.light.border,
  },
  emptyTitle: { fontSize: 15, fontWeight: "700", color: Colors.light.text },
  emptyText: {
    color: Colors.light.textSecondary,
    fontSize: 13,
    marginTop: 4,
  },
});
