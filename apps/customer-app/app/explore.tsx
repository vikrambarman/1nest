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
  Modal,
} from "react-native";
import { useRouter } from "expo-router";
import { ScreenContainer } from "@/components/ScreenContainer";
import { useAuth } from "@/lib/auth";
import {
  createServiceBookingRequest,
  fetchCategories,
  fetchServiceBySlug,
  fetchServices,
  type ServiceCategoryItem,
  type ServiceCatalogItem,
  type ServiceDynamicField,
} from "@/lib/services";

const SLOT_OPTIONS = [
  "Morning (9 AM - 12 PM)",
  "Afternoon (12 - 4 PM)",
  "Evening (4 - 8 PM)",
];

type DateChoice = {
  label: string;
  subLabel: string;
  value: string;
};

function buildDateChoices(daysCount = 14): DateChoice[] {
  const choices: DateChoice[] = [];
  const base = new Date();

  for (let i = 0; i < daysCount; i += 1) {
    const d = new Date(base);
    d.setDate(base.getDate() + i);

    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, "0");
    const dd = String(d.getDate()).padStart(2, "0");
    const isoValue = `${yyyy}-${mm}-${dd}`;

    const dayName = d.toLocaleDateString("en-IN", { weekday: "short" });
    const monthDay = d.toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });

    const label =
      i === 0 ? "Today" : i === 1 ? "Tomorrow" : `${dayName}, ${monthDay}`;

    choices.push({
      label,
      subLabel: i <= 1 ? `${dayName}, ${monthDay}` : isoValue,
      value: isoValue,
    });
  }

  return choices;
}

function buildInitialDynamicValues(
  fields: ServiceDynamicField[]
): Record<string, unknown> {
  const initial: Record<string, unknown> = {};

  for (const field of fields) {
    if (field.type === "DROPDOWN") {
      const options = field.config?.options ?? [];
      initial[field.key] =
        field.required && options.length > 0 ? options[0] : "";
    } else if (field.type === "YES_NO") {
      initial[field.key] = field.required ? "YES" : "";
    } else {
      initial[field.key] = "";
    }
  }

  return initial;
}

export default function ExploreScreen() {
  const router = useRouter();
  const { user, token } = useAuth();

  const dateChoices = useMemo(() => buildDateChoices(14), []);

  const [categories, setCategories] = useState<ServiceCategoryItem[]>([]);
  const [services, setServices] = useState<ServiceCatalogItem[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string>("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [selectedService, setSelectedService] =
    useState<ServiceCatalogItem | null>(null);
  const [loadingFields, setLoadingFields] = useState(false);
  const [dynamicValues, setDynamicValues] = useState<Record<string, unknown>>(
    {}
  );

  const [activeDateField, setActiveDateField] =
    useState<ServiceDynamicField | null>(null);

  const [customerName, setCustomerName] = useState(user?.name ?? "");
  const [customerPhone, setCustomerPhone] = useState(user?.phone ?? "");
  const [cityOrArea, setCityOrArea] = useState("Ambikapur");
  const [customerAddress, setCustomerAddress] = useState("");
  const [preferredSlot, setPreferredSlot] = useState(SLOT_OPTIONS[0]);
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

  async function handleSelectService(srv: ServiceCatalogItem) {
    setSelectedService(srv);
    setActiveDateField(null);

    const existingFields = Array.isArray(srv.fields) ? srv.fields : [];
    setDynamicValues(buildInitialDynamicValues(existingFields));

    if (existingFields.length === 0 && srv.slug) {
      setLoadingFields(true);
      try {
        const detailed = await fetchServiceBySlug(srv.slug, token).catch(
          () => null
        );
        if (detailed) {
          const merged: ServiceCatalogItem = {
            ...srv,
            ...detailed,
            fields: Array.isArray(detailed.fields) ? detailed.fields : [],
          };
          setSelectedService(merged);
          setDynamicValues(buildInitialDynamicValues(merged.fields ?? []));
        }
      } finally {
        setLoadingFields(false);
      }
    }
  }

  function setFieldValue(key: string, value: unknown) {
    setDynamicValues((prev) => ({
      ...prev,
      [key]: value,
    }));
  }

  function handleBack() {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace("/home");
    }
  }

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

  const activeFields = useMemo(() => {
    const list = Array.isArray(selectedService?.fields)
      ? selectedService.fields
      : [];
    return [...list].sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));
  }, [selectedService]);

  async function handleSubmitRequest() {
    if (!selectedService) return;

    const cleanName = customerName.trim();
    const cleanPhone = customerPhone.trim();
    const cleanAddress = customerAddress.trim();

    if (!cleanName || cleanPhone.length < 10) {
      Alert.alert(
        "Missing Details",
        "Please enter your full name and a valid 10-digit mobile number."
      );
      return;
    }

    if (!cleanAddress) {
      Alert.alert(
        "Address Required",
        "Please enter the complete house/shop street address where service is needed."
      );
      return;
    }

    const normalizedFormData: Record<string, unknown> = {};

    for (const field of activeFields) {
      const rawVal = dynamicValues[field.key];

      if (field.type === "NUMBER") {
        const strVal = rawVal == null ? "" : String(rawVal).trim();
        if (!strVal) {
          if (field.required) {
            Alert.alert("Required Field", `${field.label} is required.`);
            return;
          }
          continue;
        }
        const numVal = Number(strVal);
        if (Number.isNaN(numVal)) {
          Alert.alert(
            "Invalid Number",
            `${field.label} must be a valid number.`
          );
          return;
        }
        if (
          typeof field.config?.min === "number" &&
          numVal < field.config.min
        ) {
          Alert.alert(
            "Invalid Value",
            `${field.label} must be at least ${field.config.min}.`
          );
          return;
        }
        if (
          typeof field.config?.max === "number" &&
          numVal > field.config.max
        ) {
          Alert.alert(
            "Invalid Value",
            `${field.label} must be at most ${field.config.max}.`
          );
          return;
        }
        normalizedFormData[field.key] = numVal;
      } else {
        const strVal =
          typeof rawVal === "string"
            ? rawVal.trim()
            : String(rawVal ?? "").trim();
        if (!strVal) {
          if (field.required) {
            Alert.alert("Required Field", `${field.label} is required.`);
            return;
          }
          continue;
        }
        normalizedFormData[field.key] = strVal;
      }
    }

    const combinedNotes = [
      cityOrArea.trim() ? `City/Area: ${cityOrArea.trim()}` : null,
      preferredSlot ? `Slot: ${preferredSlot}` : null,
      notes.trim() ? `Notes: ${notes.trim()}` : null,
    ]
      .filter(Boolean)
      .join(" | ");

    setSubmitting(true);
    try {
      const created = await createServiceBookingRequest(
        {
          serviceId: selectedService.id,
          serviceSlug: selectedService.slug,
          customerName: cleanName,
          customerPhone: cleanPhone,
          customerAddress: cleanAddress,
          notes: combinedNotes,
          formData: normalizedFormData,
        },
        token
      );

      const createdObj =
        created && typeof created === "object"
          ? (created as Record<string, unknown>)
          : null;
      const createdData =
        createdObj?.data && typeof createdObj.data === "object"
          ? (createdObj.data as Record<string, unknown>)
          : createdObj;
      const createdId =
        typeof createdData?.id === "string" ? createdData.id : null;
      const createdRef =
        typeof createdData?.reference === "string"
          ? createdData.reference
          : null;

      setSelectedService(null);
      setDynamicValues({});
      setCustomerAddress("");
      setNotes("");

      Alert.alert(
        "Request Submitted",
        createdRef
          ? `Service request created (${createdRef}).`
          : `Service request created for ${selectedService.name}.`,
        [
          {
            text: "View Request",
            onPress: () => {
              if (createdId) {
                router.push({
                  pathname: "/requests/[id]",
                  params: { id: createdId },
                });
              } else {
                router.push("/requests");
              }
            },
          },
        ]
      );

      if (createdId) {
        router.push({
          pathname: "/requests/[id]",
          params: { id: createdId },
        });
      } else {
        router.push("/requests");
      }
    } catch (error) {
      Alert.alert(
        "Request Failed",
        error instanceof Error ? error.message : "Unable to submit request"
      );
    } finally {
      setSubmitting(false);
    }
  }

  function renderDynamicField(field: ServiceDynamicField) {
    const currentVal = dynamicValues[field.key];
    const strVal =
      currentVal === undefined || currentVal === null ? "" : String(currentVal);

    if (field.type === "DROPDOWN") {
      const options = field.config?.options ?? [];
      return (
        <View key={field.id}>
          <Text style={styles.fieldLabel}>
            {field.label}
            {field.required ? " *" : ""}
          </Text>
          <View style={styles.slotRow}>
            {options.map((opt) => {
              const active = strVal === opt;
              return (
                <TouchableOpacity
                  key={opt}
                  style={[styles.slotChip, active && styles.slotChipActive]}
                  onPress={() => setFieldValue(field.key, opt)}
                >
                  <Text
                    style={[
                      styles.slotChipText,
                      active && styles.slotChipTextActive,
                    ]}
                  >
                    {opt}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>
      );
    }

    if (field.type === "YES_NO") {
      return (
        <View key={field.id}>
          <Text style={styles.fieldLabel}>
            {field.label}
            {field.required ? " *" : ""}
          </Text>
          <View style={styles.slotRow}>
            {(["YES", "NO"] as const).map((option) => {
              const active = strVal === option;
              return (
                <TouchableOpacity
                  key={option}
                  style={[styles.slotChip, active && styles.slotChipActive]}
                  onPress={() => setFieldValue(field.key, option)}
                >
                  <Text
                    style={[
                      styles.slotChipText,
                      active && styles.slotChipTextActive,
                    ]}
                  >
                    {option === "YES" ? "Yes" : "No"}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>
      );
    }

    if (field.type === "DATE") {
      return (
        <View key={field.id}>
          <Text style={styles.fieldLabel}>
            {field.label}
            {field.required ? " *" : ""}
          </Text>
          <TouchableOpacity
            style={styles.datePickerTrigger}
            onPress={() => setActiveDateField(field)}
          >
            <Text
              style={[
                styles.datePickerText,
                !strVal && styles.datePickerPlaceholder,
              ]}
            >
              {strVal || field.config?.placeholder || "Tap to select date"}
            </Text>
            <Text style={styles.datePickerAction}>Select</Text>
          </TouchableOpacity>
        </View>
      );
    }

    const isMultiline = field.type === "TEXTAREA";
    const keyboardType =
      field.type === "NUMBER"
        ? "numeric"
        : field.type === "EMAIL"
          ? "email-address"
          : field.type === "PHONE"
            ? "phone-pad"
            : "default";

    return (
      <View key={field.id}>
        <Text style={styles.fieldLabel}>
          {field.label}
          {field.required ? " *" : ""}
        </Text>
        <TextInput
          style={[styles.input, isMultiline && styles.textArea]}
          placeholder={field.config?.placeholder || `Enter ${field.label}`}
          placeholderTextColor="#9ca3af"
          multiline={isMultiline}
          keyboardType={keyboardType}
          value={strVal}
          onChangeText={(text) => setFieldValue(field.key, text)}
        />
      </View>
    );
  }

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
              loadCatalog();
            }}
          />
        }
      >
        <View style={styles.header}>
          <TouchableOpacity onPress={handleBack}>
            <Text style={styles.back}>← Back</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={() => router.push("/payables")}>
            <Text style={styles.back}>Payables</Text>
          </TouchableOpacity>
        </View>

        <Text style={styles.title}>Explore Services</Text>
        <Text style={styles.subtitle}>
          Browse categories, pick a service, and fill clear booking details.
        </Text>

        <TextInput
          style={styles.searchInput}
          placeholder="Search by service name or category..."
          placeholderTextColor="#9ca3af"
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
              <View style={{ flex: 1, paddingRight: 8 }}>
                <Text style={styles.bookingBadge}>BOOKING REQUEST</Text>
                <Text style={styles.bookingTitle}>{selectedService.name}</Text>
              </View>
              <TouchableOpacity onPress={() => setSelectedService(null)}>
                <Text style={styles.cancelText}>Close</Text>
              </TouchableOpacity>
            </View>

            <Text style={styles.fieldLabel}>Customer Full Name *</Text>
            <TextInput
              style={styles.input}
              placeholder="e.g. Rahul Verma"
              placeholderTextColor="#9ca3af"
              value={customerName}
              onChangeText={setCustomerName}
            />

            <Text style={styles.fieldLabel}>Mobile Number (10 digits) *</Text>
            <TextInput
              style={styles.input}
              placeholder="e.g. 9876543210"
              placeholderTextColor="#9ca3af"
              keyboardType="phone-pad"
              value={customerPhone}
              onChangeText={setCustomerPhone}
            />

            <Text style={styles.fieldLabel}>City / Locality</Text>
            <TextInput
              style={styles.input}
              placeholder="e.g. Ambikapur, Ring Road"
              placeholderTextColor="#9ca3af"
              value={cityOrArea}
              onChangeText={setCityOrArea}
            />

            <Text style={styles.fieldLabel}>Complete Service Address *</Text>
            <TextInput
              style={[styles.input, styles.textArea]}
              placeholder="e.g. House 14, Near Bus Stand, Main Road"
              placeholderTextColor="#9ca3af"
              multiline
              value={customerAddress}
              onChangeText={setCustomerAddress}
            />

            {loadingFields ? (
              <ActivityIndicator
                size="small"
                color="#4f46e5"
                style={{ marginVertical: 12 }}
              />
            ) : (
              activeFields.map((field) => renderDynamicField(field))
            )}

            <Text style={styles.fieldLabel}>Select Preferred Time Slot</Text>
            <View style={styles.slotRow}>
              {SLOT_OPTIONS.map((slot) => {
                const active = preferredSlot === slot;
                return (
                  <TouchableOpacity
                    key={slot}
                    style={[styles.slotChip, active && styles.slotChipActive]}
                    onPress={() => setPreferredSlot(slot)}
                  >
                    <Text
                      style={[
                        styles.slotChipText,
                        active && styles.slotChipTextActive,
                      ]}
                    >
                      {slot}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <Text style={styles.fieldLabel}>Additional Notes (Optional)</Text>
            <TextInput
              style={[styles.input, styles.textArea]}
              placeholder="Any extra details..."
              placeholderTextColor="#9ca3af"
              multiline
              value={notes}
              onChangeText={setNotes}
            />

            <TouchableOpacity
              style={styles.primaryBtn}
              disabled={submitting || loadingFields}
              onPress={handleSubmitRequest}
            >
              <Text style={styles.primaryBtnText}>
                {submitting ? "Submitting Request..." : "Submit Request"}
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
                    {displayPrice != null
                      ? `₹${String(displayPrice)}`
                      : "Estimate"}
                  </Text>
                  <TouchableOpacity
                    style={styles.bookBtn}
                    onPress={() => handleSelectService(srv)}
                  >
                    <Text style={styles.bookBtnText}>Request Service</Text>
                  </TouchableOpacity>
                </View>
              </View>
            );
          })
        )}
      </ScrollView>

      <Modal
        visible={Boolean(activeDateField)}
        transparent
        animationType="fade"
        onRequestClose={() => setActiveDateField(null)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>
                {activeDateField?.label ?? "Select Date"}
              </Text>
              <TouchableOpacity onPress={() => setActiveDateField(null)}>
                <Text style={styles.cancelText}>Close</Text>
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.modalList}>
              {dateChoices.map((choice) => {
                const selectedVal = activeDateField
                  ? String(dynamicValues[activeDateField.key] ?? "")
                  : "";
                const isSelected = selectedVal === choice.value;

                return (
                  <TouchableOpacity
                    key={choice.value}
                    style={[
                      styles.dateOptionRow,
                      isSelected && styles.dateOptionRowActive,
                    ]}
                    onPress={() => {
                      if (activeDateField) {
                        setFieldValue(activeDateField.key, choice.value);
                      }
                      setActiveDateField(null);
                    }}
                  >
                    <View>
                      <Text
                        style={[
                          styles.dateOptionTitle,
                          isSelected && styles.dateOptionTitleActive,
                        ]}
                      >
                        {choice.label}
                      </Text>
                      <Text style={styles.dateOptionSub}>{choice.subLabel}</Text>
                    </View>
                    <Text
                      style={[
                        styles.dateOptionValue,
                        isSelected && styles.dateOptionTitleActive,
                      ]}
                    >
                      {choice.value}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  content: { padding: 20, paddingBottom: 40 },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 12,
  },
  back: { color: "#4f46e5", fontWeight: "600", fontSize: 14 },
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
    alignItems: "flex-start",
    marginBottom: 14,
  },
  bookingBadge: {
    fontSize: 10,
    fontWeight: "700",
    letterSpacing: 0.7,
    color: "#4f46e5",
  },
  bookingTitle: {
    fontSize: 17,
    fontWeight: "700",
    color: "#111827",
    marginTop: 2,
  },
  cancelText: { color: "#dc2626", fontWeight: "600", fontSize: 13 },
  fieldLabel: {
    fontSize: 13,
    fontWeight: "700",
    color: "#111827",
    marginBottom: 6,
  },
  input: {
    borderWidth: 1,
    borderColor: "#d1d5db",
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 11,
    marginBottom: 12,
    backgroundColor: "#ffffff",
    color: "#111827",
    fontSize: 14,
  },
  datePickerTrigger: {
    borderWidth: 1,
    borderColor: "#d1d5db",
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    marginBottom: 12,
    backgroundColor: "#ffffff",
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  datePickerText: {
    color: "#111827",
    fontSize: 14,
    fontWeight: "500",
  },
  datePickerPlaceholder: {
    color: "#9ca3af",
    fontWeight: "400",
  },
  datePickerAction: {
    color: "#4f46e5",
    fontSize: 13,
    fontWeight: "700",
  },
  textArea: {
    minHeight: 72,
    textAlignVertical: "top",
  },
  slotRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginBottom: 12,
  },
  slotChip: {
    backgroundColor: "#f9fafb",
    borderWidth: 1,
    borderColor: "#e5e7eb",
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 10,
  },
  slotChipActive: {
    backgroundColor: "#eef2ff",
    borderColor: "#4f46e5",
  },
  slotChipText: {
    fontSize: 12,
    fontWeight: "600",
    color: "#374151",
  },
  slotChipTextActive: {
    color: "#4f46e5",
  },
  primaryBtn: {
    backgroundColor: "#4f46e5",
    borderRadius: 12,
    paddingVertical: 13,
    alignItems: "center",
    marginTop: 4,
  },
  primaryBtnText: { color: "#ffffff", fontWeight: "700", fontSize: 14 },
  emptyCard: {
    marginTop: 16,
    backgroundColor: "#ffffff",
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: "#e5e7eb",
  },
  emptyText: { color: "#6b7280", fontSize: 13 },
  modalBackdrop: {
    flex: 1,
    backgroundColor: "rgba(17, 24, 39, 0.45)",
    justifyContent: "flex-end",
  },
  modalCard: {
    backgroundColor: "#ffffff",
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 16,
    maxHeight: "70%",
  },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#e5e7eb",
  },
  modalTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: "#111827",
  },
  modalList: {
    marginTop: 10,
  },
  dateOptionRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 12,
    paddingHorizontal: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#e5e7eb",
    marginBottom: 8,
    backgroundColor: "#ffffff",
  },
  dateOptionRowActive: {
    backgroundColor: "#eef2ff",
    borderColor: "#4f46e5",
  },
  dateOptionTitle: {
    fontSize: 14,
    fontWeight: "700",
    color: "#111827",
  },
  dateOptionTitleActive: {
    color: "#4f46e5",
  },
  dateOptionSub: {
    fontSize: 12,
    color: "#6b7280",
    marginTop: 2,
  },
  dateOptionValue: {
    fontSize: 12,
    fontWeight: "600",
    color: "#374151",
  },
});