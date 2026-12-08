import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  ActivityIndicator,
  Alert,
  RefreshControl,
} from "react-native";
import { useRouter } from "expo-router";
import { ScreenContainer } from "@/components/ScreenContainer";
import { useAuth } from "@/lib/auth";
import {
  createServiceBookingRequest,
  fetchCategories,
  fetchServices,
  type ServiceCategoryItem,
  type ServiceCatalogItem,
} from "@/lib/services";

export default function ExploreScreen() {
  const router = useRouter();
  const { user, token } = useAuth();

  const [categories, setCategories] = useState<ServiceCategoryItem[]>([]);
  const [services, setServices] = useState<ServiceCatalogItem[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string>("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [selectedService, setSelectedService] =
    useState<ServiceCatalogItem | null>(null);
  const [customerName, setCustomerName] = useState(user?.name ?? "");
  const [customerPhone, setCustomerPhone] = useState(user?.phone ?? "");
  const [customerAddress, setCustomerAddress] = useState("");
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (user?.name && !customerName) setCustomerName(user.name);
    if (user?.phone && !customerPhone) setCustomerPhone(user.phone);
  }, [user, customerName, customerPhone]);

  const loadCatalog = useCallback(async () => {
    setLoading(true);
    try {
      const [catList, srvList] = await Promise.all([
        fetchCategories(token).catch(() => []),
        fetchServices({
          token,
          category: selectedCategory,
          q: searchQuery,
        }).catch(() => []),
      ]);
      setCategories(catList);
      setServices(srvList);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [token, selectedCategory, searchQuery]);

  useEffect(() => {
    loadCatalog();
  }, [loadCatalog]);

  const filteredServices = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return services.filter((srv) => {
      const catKey =
        srv.category?.slug ?? srv.category?.name ?? srv.categoryId ?? "";
      const categoryMatch =
        selectedCategory === "ALL" ||
        catKey.toLowerCase() === selectedCategory.toLowerCase() ||
        srv.category?.name?.toLowerCase() === selectedCategory.toLowerCase();

      const queryMatch =
        !q ||
        srv.name.toLowerCase().includes(q) ||
        (srv.description ?? "").toLowerCase().includes(q) ||
        (srv.category?.name ?? "").toLowerCase().includes(q);

      return categoryMatch && queryMatch;
    });
  }, [services, selectedCategory, searchQuery]);

  async function handleSubmitRequest() {
    if (!selectedService) return;
    if (!customerName.trim() || customerPhone.trim().length < 10) {
      Alert.alert("Error", "Please enter valid name and 10-digit mobile number");
      return;
    }

    setSubmitting(true);
    try {
      await createServiceBookingRequest(
        {
          serviceId: selectedService.id,
          serviceSlug: selectedService.slug,
          customerName: customerName.trim(),
          customerPhone: customerPhone.trim(),
          customerAddress: customerAddress.trim(),
          notes: notes.trim(),
        },
        token
      );

      Alert.alert(
        "Request Submitted",
        `Service request created for ${selectedService.name}.`
      );
      setSelectedService(null);
      setCustomerAddress("");
      setNotes("");
      router.push("/dashboard");
    } catch (error) {
      Alert.alert(
        "Request Failed",
        error instanceof Error ? error.message : "Unable to submit request"
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <ScreenContainer backgroundColor="#f9fafb">
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              loadCatalog();
            }}
          />
        }
      >
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()}>
            <Text style={styles.back}>← Back</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={() => router.push("/payables")}>
            <Text style={styles.back}>Payables</Text>
          </TouchableOpacity>
        </View>

        <Text style={styles.title}>Explore Services</Text>
        <Text style={styles.subtitle}>
          Browse categories, pick a service, and book a request.
        </Text>

        <TextInput
          style={styles.searchInput}
          placeholder="Search services..."
          value={searchQuery}
          onChangeText={setSearchQuery}
        />

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.chipRow}
        >
          <TouchableOpacity
            style={[
              styles.chip,
              selectedCategory === "ALL" && styles.chipActive,
            ]}
            onPress={() => setSelectedCategory("ALL")}
          >
            <Text
              style={[
                styles.chipText,
                selectedCategory === "ALL" && styles.chipTextActive,
              ]}
            >
              All
            </Text>
          </TouchableOpacity>

          {categories.map((cat) => {
            const key = cat.slug ?? cat.name;
            const active = selectedCategory === key;
            return (
              <TouchableOpacity
                key={cat.id}
                style={[styles.chip, active && styles.chipActive]}
                onPress={() => setSelectedCategory(key)}
              >
                <Text
                  style={[styles.chipText, active && styles.chipTextActive]}
                >
                  {cat.name}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        {selectedService ? (
          <View style={styles.bookingCard}>
            <View style={styles.bookingTop}>
              <Text style={styles.bookingTitle}>
                Book: {selectedService.name}
              </Text>
              <TouchableOpacity onPress={() => setSelectedService(null)}>
                <Text style={styles.cancelText}>Close</Text>
              </TouchableOpacity>
            </View>

            <TextInput
              style={styles.input}
              placeholder="Customer Name"
              value={customerName}
              onChangeText={setCustomerName}
            />
            <TextInput
              style={styles.input}
              placeholder="Mobile Number"
              keyboardType="phone-pad"
              value={customerPhone}
              onChangeText={setCustomerPhone}
            />
            <TextInput
              style={styles.input}
              placeholder="Service Address"
              value={customerAddress}
              onChangeText={setCustomerAddress}
            />
            <TextInput
              style={styles.input}
              placeholder="Notes / Preferred Slot (optional)"
              value={notes}
              onChangeText={setNotes}
            />

            <TouchableOpacity
              style={styles.primaryBtn}
              disabled={submitting}
              onPress={handleSubmitRequest}
            >
              <Text style={styles.primaryBtnText}>
                {submitting ? "Submitting..." : "Submit Request"}
              </Text>
            </TouchableOpacity>
          </View>
        ) : null}

        {loading ? (
          <ActivityIndicator
            size="large"
            color="#4f46e5"
            style={{ marginTop: 24 }}
          />
        ) : filteredServices.length === 0 ? (
          <View style={styles.emptyCard}>
            <Text style={styles.emptyText}>No services found.</Text>
          </View>
        ) : (
          filteredServices.map((srv) => {
            const displayPrice = srv.basePrice ?? srv.price;
            return (
              <View key={srv.id} style={styles.card}>
                <View style={styles.cardTop}>
                  <Text style={styles.serviceName}>{srv.name}</Text>
                  {srv.category?.name ? (
                    <Text style={styles.catBadge}>{srv.category.name}</Text>
                  ) : null}
                </View>

                {srv.description ? (
                  <Text style={styles.desc}>{srv.description}</Text>
                ) : null}

                <View style={styles.cardFooter}>
                  <Text style={styles.price}>
                    {displayPrice != null ? `₹${String(displayPrice)}` : "Estimate"}
                  </Text>
                  <TouchableOpacity
                    style={styles.bookBtn}
                    onPress={() => setSelectedService(srv)}
                  >
                    <Text style={styles.bookBtnText}>Request Service</Text>
                  </TouchableOpacity>
                </View>
              </View>
            );
          })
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
    marginBottom: 12,
  },
  back: { color: "#4f46e5", fontWeight: "600" },
  title: { fontSize: 24, fontWeight: "bold", color: "#111827" },
  subtitle: { marginTop: 4, fontSize: 13, color: "#6b7280" },
  searchInput: {
    marginTop: 14,
    backgroundColor: "#ffffff",
    borderWidth: 1,
    borderColor: "#d1d5db",
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    color: "#111827",
  },
  chipRow: { marginTop: 12, marginBottom: 8 },
  chip: {
    backgroundColor: "#ffffff",
    borderWidth: 1,
    borderColor: "#e5e7eb",
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
    marginRight: 8,
  },
  chipActive: { backgroundColor: "#4f46e5", borderColor: "#4f46e5" },
  chipText: { color: "#374151", fontWeight: "600", fontSize: 12 },
  chipTextActive: { color: "#ffffff" },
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
  serviceName: { fontSize: 16, fontWeight: "700", color: "#111827", flex: 1 },
  catBadge: {
    fontSize: 11,
    fontWeight: "600",
    color: "#4f46e5",
    backgroundColor: "#eef2ff",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
  },
  desc: { marginTop: 6, fontSize: 13, color: "#6b7280", lineHeight: 18 },
  cardFooter: {
    marginTop: 12,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  price: { fontSize: 15, fontWeight: "bold", color: "#111827" },
  bookBtn: {
    backgroundColor: "#4f46e5",
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 10,
  },
  bookBtnText: { color: "#ffffff", fontWeight: "600", fontSize: 13 },
  bookingCard: {
    marginTop: 12,
    backgroundColor: "#ffffff",
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: "#4f46e5",
  },
  bookingTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 10,
  },
  bookingTitle: { fontSize: 15, fontWeight: "700", color: "#111827" },
  cancelText: { color: "#dc2626", fontWeight: "600", fontSize: 13 },
  input: {
    borderWidth: 1,
    borderColor: "#d1d5db",
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 11,
    marginBottom: 10,
    backgroundColor: "#ffffff",
  },
  primaryBtn: {
    backgroundColor: "#4f46e5",
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: "center",
  },
  primaryBtnText: { color: "#ffffff", fontWeight: "600" },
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