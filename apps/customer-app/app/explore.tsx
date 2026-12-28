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
  TextInput,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  ActivityIndicator,
  Alert,
  RefreshControl,
  Modal,
  Animated,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { requireOptionalNativeModule } from "expo-modules-core";
import { ScreenContainer } from "@/components/ScreenContainer";
import { Brand, Colors } from "@/constants/theme";
import { useAuth } from "@/lib/auth";
import {
  createSavedAddress,
  createServiceBookingRequest,
  fetchCategories,
  fetchSavedAddresses,
  fetchServiceBySlug,
  fetchServices,
  getCategoryVisualMeta,
  getTrendingServices,
  reverseGeocodeLocation,
  type SavedAddressItem,
  type ServiceCategoryItem,
  type ServiceCatalogItem,
  type ServiceDynamicField,
} from "@/lib/services";

type LocationModule = typeof import("expo-location");

function getLocationModule(): LocationModule | null {
  try {
    const nativeExpoLocation = requireOptionalNativeModule("ExpoLocation");
    if (!nativeExpoLocation) {
      return null;
    }
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const mod = require("expo-location") as LocationModule;
    if (!mod || typeof mod.getCurrentPositionAsync !== "function") {
      return null;
    }
    return mod;
  } catch {
    return null;
  }
}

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

function AnimatedServiceCard({
  srv,
  index,
  onSelect,
}: {
  srv: ServiceCatalogItem;
  index: number;
  onSelect: (srv: ServiceCatalogItem) => void;
}) {
  const mountAnim = useRef(new Animated.Value(0)).current;
  const pressScale = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    Animated.timing(mountAnim, {
      toValue: 1,
      duration: 320,
      delay: Math.min(index * 45, 300),
      useNativeDriver: true,
    }).start();
  }, [index, mountAnim]);

  function handlePressIn() {
    Animated.spring(pressScale, {
      toValue: 0.975,
      useNativeDriver: true,
      speed: 36,
      bounciness: 4,
    }).start();
  }

  function handlePressOut() {
    Animated.spring(pressScale, {
      toValue: 1,
      useNativeDriver: true,
      speed: 28,
      bounciness: 6,
    }).start();
  }

  const displayPrice = srv.basePrice ?? srv.price;
  const visual = getCategoryVisualMeta(
    srv.category?.slug ?? srv.category?.name ?? srv.name
  );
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
        activeOpacity={0.95}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        onPress={() => onSelect(srv)}
        style={styles.card}
      >
        <View style={styles.cardTop}>
          <View
            style={[
              styles.serviceIconCircle,
              { backgroundColor: visual.accentBg },
            ]}
          >
            <Text style={[styles.serviceIconText, { color: visual.accentText }]}>
              {visual.icon}
            </Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.serviceName}>{srv.name}</Text>
            {srv.category?.name ? (
              <Text style={styles.catSubText}>{srv.category.name}</Text>
            ) : null}
          </View>
        </View>

        {srv.description ? (
          <Text style={styles.desc} numberOfLines={3}>
            {srv.description}
          </Text>
        ) : null}

        <View style={styles.cardFooter}>
          <View>
            <Text style={styles.priceCaption}>
              {displayPrice != null ? "Starting From" : "Custom Quote"}
            </Text>
            <Text style={styles.price}>
              {displayPrice != null ? `₹${String(displayPrice)}` : "Estimate"}
            </Text>
          </View>

          <TouchableOpacity
            style={styles.bookBtn}
            onPress={() => onSelect(srv)}
          >
            <Text style={styles.bookBtnText}>Request Service</Text>
          </TouchableOpacity>
        </View>
      </TouchableOpacity>
    </Animated.View>
  );
}

export default function ExploreScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{
    category?: string;
    service?: string;
  }>();
  const { user, token } = useAuth();

  const dateChoices = useMemo(() => buildDateChoices(14), []);
  const heroAnim = useRef(new Animated.Value(0)).current;
  const autoOpenedServiceRef = useRef<string | null>(null);

  useEffect(() => {
    Animated.spring(heroAnim, {
      toValue: 1,
      useNativeDriver: true,
      speed: 18,
      bounciness: 6,
    }).start();
  }, [heroAnim]);

  const [categories, setCategories] = useState<ServiceCategoryItem[]>([]);
  const [services, setServices] = useState<ServiceCatalogItem[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string>(
    typeof params.category === "string" && params.category.trim()
      ? params.category.trim()
      : "ALL"
  );
  const [searchQuery, setSearchQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [bookingModalVisible, setBookingModalVisible] = useState(false);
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
  const [customerLat, setCustomerLat] = useState<number | null>(null);
  const [customerLng, setCustomerLng] = useState<number | null>(null);
  const [savedAddresses, setSavedAddresses] = useState<SavedAddressItem[]>([]);
  const [selectedSavedAddressId, setSelectedSavedAddressId] = useState<
    string | null
  >(null);
  const [fetchingLocation, setFetchingLocation] = useState(false);
  const [locationHint, setLocationHint] = useState("");
  const [saveAddressForFuture, setSaveAddressForFuture] = useState(false);

  const [preferredSlot, setPreferredSlot] = useState(SLOT_OPTIONS[0]);
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (typeof params.category === "string" && params.category.trim()) {
      setSelectedCategory(params.category.trim());
    }
  }, [params.category]);

  useEffect(() => {
    if (user?.name && !customerName) setCustomerName(user.name);
    if (user?.phone && !customerPhone) setCustomerPhone(user.phone);
  }, [user, customerName, customerPhone]);

  useEffect(() => {
    if (!bookingModalVisible || !token) return;
    let mounted = true;

    fetchSavedAddresses(token)
      .then((list) => {
        if (!mounted) return;
        setSavedAddresses(list);
        const def = list.find((item) => item.isDefault) ?? list[0];
        if (def && !customerAddress.trim()) {
          setSelectedSavedAddressId(def.id);
          setCustomerAddress(def.addressLine);
          if (def.city) setCityOrArea(def.city);
          if (typeof def.lat === "number") setCustomerLat(def.lat);
          if (typeof def.lng === "number") setCustomerLng(def.lng);
          setLocationHint(`Using saved address: ${def.label}`);
        }
      })
      .catch(() => {});

    return () => {
      mounted = false;
    };
  }, [bookingModalVisible, token, customerAddress]);

  const loadCatalog = useCallback(async () => {
    setLoading(true);
    try {
      const [catList, srvList] = await Promise.all([
        fetchCategories(token).catch(() => []),
        fetchServices({ token }).catch(() => []),
      ]);
      setCategories(catList);
      setServices(srvList);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [token]);

  useEffect(() => {
    loadCatalog();
  }, [loadCatalog]);

  const handleOpenBookingModal = useCallback(
    async (srv: ServiceCatalogItem) => {
      setSelectedService(srv);
      setBookingModalVisible(true);
      setActiveDateField(null);
      setLocationHint("");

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
    },
    [token]
  );

  function closeBookingModal() {
    setBookingModalVisible(false);
    setActiveDateField(null);
  }

  async function handleUseCurrentLocation() {
    const Location = getLocationModule();
    if (!Location) {
      Alert.alert(
        "Dev Build Required",
        "GPS auto-location requires a custom Android dev build (npx expo run:android) and is unavailable in Expo Go. You can enter your address or pick a saved address manually."
      );
      return;
    }

    setFetchingLocation(true);
    setLocationHint("");
    setSelectedSavedAddressId(null);

    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== "granted") {
        Alert.alert(
          "Location Permission Required",
          "Please allow location access to detect your current address automatically."
        );
        return;
      }

      const pos = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });

      const lat = pos.coords.latitude;
      const lng = pos.coords.longitude;
      setCustomerLat(lat);
      setCustomerLng(lng);

      const rev = await reverseGeocodeLocation(lat, lng, token).catch(
        () => null
      );
      if (rev?.formattedAddress) {
        setCustomerAddress(rev.formattedAddress);
        if (rev.city) setCityOrArea(rev.city);
        setLocationHint("Current GPS location detected.");
      } else {
        setCustomerAddress(`${lat.toFixed(5)}, ${lng.toFixed(5)}`);
        setLocationHint(
          `Coordinates captured (${lat.toFixed(5)}, ${lng.toFixed(5)}).`
        );
      }
    } catch (err) {
      Alert.alert(
        "Unable to Detect Location",
        err instanceof Error ? err.message : "Could not fetch current location."
      );
    } finally {
      setFetchingLocation(false);
    }
  }

  function handleSelectSavedAddress(addr: SavedAddressItem) {
    setSelectedSavedAddressId(addr.id);
    setCustomerAddress(addr.addressLine);
    if (addr.city) setCityOrArea(addr.city);
    setCustomerLat(typeof addr.lat === "number" ? addr.lat : null);
    setCustomerLng(typeof addr.lng === "number" ? addr.lng : null);
    setLocationHint(`Selected ${addr.label}`);
  }

  useEffect(() => {
    const requestedServiceParam =
      typeof params.service === "string" ? params.service.trim() : "";
    if (
      !requestedServiceParam ||
      services.length === 0 ||
      autoOpenedServiceRef.current === requestedServiceParam
    ) {
      return;
    }

    const match = services.find(
      (s) =>
        s.slug?.toLowerCase() === requestedServiceParam.toLowerCase() ||
        s.id === requestedServiceParam
    );

    if (match) {
      autoOpenedServiceRef.current = requestedServiceParam;
      handleOpenBookingModal(match);
    }
  }, [params.service, services, handleOpenBookingModal]);

  function setFieldValue(key: string, value: unknown) {
    setDynamicValues((prev) => ({
      ...prev,
      [key]: value,
    }));
  }

  const trendingServices = useMemo(
    () => getTrendingServices(services, 5),
    [services]
  );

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
      let resolvedAddressId = selectedSavedAddressId;

      if (token && saveAddressForFuture && !selectedSavedAddressId) {
        const createdAddr = await createSavedAddress(token, {
          label: "Saved Location",
          addressLine: cleanAddress,
          city: cityOrArea.trim() || "Ambikapur",
          lat: customerLat,
          lng: customerLng,
          isDefault: savedAddresses.length === 0,
        }).catch(() => null);
        if (createdAddr?.id) {
          resolvedAddressId = createdAddr.id;
        }
      }

      const created = await createServiceBookingRequest(
        {
          serviceId: selectedService.id,
          serviceSlug: selectedService.slug,
          customerName: cleanName,
          customerPhone: cleanPhone,
          customerAddress: cleanAddress,
          customerLat,
          customerLng,
          savedAddressId: resolvedAddressId,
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

      setBookingModalVisible(false);
      setSelectedService(null);
      setDynamicValues({});
      setCustomerAddress("");
      setCustomerLat(null);
      setCustomerLng(null);
      setSelectedSavedAddressId(null);
      setSaveAddressForFuture(false);
      setLocationHint("");
      setNotes("");

      Alert.alert(
        "Request Submitted",
        createdRef
          ? `Service request created (${createdRef}).`
          : `Service request created for ${selectedService.name}.`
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

  const heroTranslateY = heroAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [12, 0],
  });

  const modalServicePrice = selectedService?.basePrice ?? selectedService?.price;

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
              loadCatalog();
            }}
          />
        }
      >
        <Animated.View
          style={[
            styles.bannerCard,
            {
              opacity: heroAnim,
              transform: [{ translateY: heroTranslateY }],
            },
          ]}
        >
          <Text style={styles.title}>Find & Book Services</Text>
          <Text style={styles.subtitle}>
            Choose a category icon, explore trending services, or search below.
          </Text>

          <TextInput
            style={styles.searchInput}
            placeholder="Search AC repair, cleaning, electrician..."
            placeholderTextColor="#9ca3af"
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
        </Animated.View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.chipRow}
          contentContainerStyle={{ paddingRight: 8 }}
        >
          <TouchableOpacity
            style={[
              styles.chip,
              selectedCategory === "ALL" && styles.chipActive,
            ]}
            onPress={() => setSelectedCategory("ALL")}
          >
            <View
              style={[
                styles.chipIconCircle,
                selectedCategory === "ALL" && styles.chipIconCircleActive,
              ]}
            >
              <Text
                style={[
                  styles.chipIconText,
                  selectedCategory === "ALL" && styles.chipIconTextActive,
                ]}
              >
                ✦
              </Text>
            </View>
            <Text
              style={[
                styles.chipText,
                selectedCategory === "ALL" && styles.chipTextActive,
              ]}
            >
              All ({services.length})
            </Text>
          </TouchableOpacity>

          {categories.map((cat) => {
            const key = cat.slug ?? cat.name;
            const active =
              selectedCategory.toLowerCase() === key.toLowerCase();
            const visual = getCategoryVisualMeta(key);

            return (
              <TouchableOpacity
                key={cat.id}
                style={[styles.chip, active && styles.chipActive]}
                onPress={() => setSelectedCategory(key)}
              >
                <View
                  style={[
                    styles.chipIconCircle,
                    {
                      backgroundColor: active
                        ? Colors.light.surface
                        : visual.accentBg,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.chipIconText,
                      {
                        color: active ? Brand.secondary : visual.accentText,
                      },
                    ]}
                  >
                    {visual.icon}
                  </Text>
                </View>
                <Text
                  style={[styles.chipText, active && styles.chipTextActive]}
                >
                  {cat.name}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        {selectedCategory === "ALL" &&
        !searchQuery.trim() &&
        trendingServices.length > 0 ? (
          <View style={styles.trendingSection}>
            <View style={styles.trendingTitleRow}>
              <Text style={styles.trendingBadge}>TRENDING IN AMBIKAPUR</Text>
            </View>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{ gap: 10, paddingRight: 8 }}
            >
              {trendingServices.map((srv) => {
                const displayPrice = srv.basePrice ?? srv.price;
                return (
                  <TouchableOpacity
                    key={srv.id}
                    activeOpacity={0.88}
                    style={styles.trendMiniCard}
                    onPress={() => handleOpenBookingModal(srv)}
                  >
                    <Text style={styles.trendMiniName} numberOfLines={1}>
                      {srv.name}
                    </Text>
                    <Text style={styles.trendMiniPrice}>
                      {displayPrice != null
                        ? `From ₹${String(displayPrice)}`
                        : "Instant Estimate"}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </View>
        ) : null}

        <View style={styles.listHeaderRow}>
          <Text style={styles.sectionHeading}>Service Catalog</Text>
          <Text style={styles.countPill}>
            {loading ? "..." : `${filteredServices.length} available`}
          </Text>
        </View>

        {loading ? (
          <ActivityIndicator
            size="large"
            color={Brand.secondary}
            style={{ marginTop: 24 }}
          />
        ) : filteredServices.length === 0 ? (
          <View style={styles.emptyCard}>
            <Text style={styles.emptyTitle}>No matching services</Text>
            <Text style={styles.emptyText}>
              Try another keyword or reset the category filter above.
            </Text>
          </View>
        ) : (
          filteredServices.map((srv, idx) => (
            <AnimatedServiceCard
              key={srv.id}
              srv={srv}
              index={idx}
              onSelect={handleOpenBookingModal}
            />
          ))
        )}
      </ScrollView>

      <Modal
        visible={bookingModalVisible && Boolean(selectedService)}
        transparent
        animationType="slide"
        onRequestClose={closeBookingModal}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : undefined}
          style={styles.bookingModalBackdrop}
        >
          <TouchableOpacity
            style={styles.bookingBackdropTouch}
            activeOpacity={1}
            onPress={closeBookingModal}
          />
          <View style={styles.bookingSheet}>
            <View style={styles.sheetHandle} />

            <View style={styles.bookingTop}>
              <View style={{ flex: 1, paddingRight: 8 }}>
                <Text style={styles.bookingBadge}>SERVICE REQUEST</Text>
                <Text style={styles.bookingTitle} numberOfLines={2}>
                  {selectedService?.name}
                </Text>
                <Text style={styles.bookingMetaSub}>
                  {selectedService?.category?.name ?? "Verified Service"}
                  {modalServicePrice != null
                    ? ` • Starting ₹${String(modalServicePrice)}`
                    : " • Estimate"}
                </Text>
              </View>
              <TouchableOpacity
                style={styles.closePill}
                onPress={closeBookingModal}
              >
                <Text style={styles.cancelText}>Close</Text>
              </TouchableOpacity>
            </View>

            <ScrollView
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
              contentContainerStyle={styles.sheetScrollContent}
            >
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

              <View style={styles.addressHeaderRow}>
                <Text style={styles.fieldLabel}>Complete Service Address *</Text>
                <TouchableOpacity
                  style={styles.gpsBtn}
                  disabled={fetchingLocation}
                  onPress={handleUseCurrentLocation}
                >
                  <Text style={styles.gpsBtnText}>
                    {fetchingLocation ? "Locating..." : "Use My Current Location"}
                  </Text>
                </TouchableOpacity>
              </View>

              {savedAddresses.length > 0 ? (
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  style={styles.savedAddrRow}
                >
                  {savedAddresses.map((addr) => {
                    const active = selectedSavedAddressId === addr.id;
                    return (
                      <TouchableOpacity
                        key={addr.id}
                        style={[
                          styles.savedAddrChip,
                          active && styles.savedAddrChipActive,
                        ]}
                        onPress={() => handleSelectSavedAddress(addr)}
                      >
                        <Text
                          style={[
                            styles.savedAddrChipText,
                            active && styles.savedAddrChipTextActive,
                          ]}
                          numberOfLines={1}
                        >
                          {addr.label}: {addr.addressLine}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </ScrollView>
              ) : null}

              <TextInput
                style={[styles.input, styles.textArea]}
                placeholder="e.g. House 14, Near Bus Stand, Main Road"
                placeholderTextColor="#9ca3af"
                multiline
                value={customerAddress}
                onChangeText={(text) => {
                  setCustomerAddress(text);
                  setSelectedSavedAddressId(null);
                }}
              />

              {locationHint ? (
                <Text style={styles.locationHintText}>{locationHint}</Text>
              ) : null}

              {token ? (
                <TouchableOpacity
                  style={styles.saveToggleRow}
                  onPress={() => setSaveAddressForFuture((prev) => !prev)}
                >
                  <View
                    style={[
                      styles.checkboxBox,
                      saveAddressForFuture && styles.checkboxBoxChecked,
                    ]}
                  >
                    {saveAddressForFuture ? (
                      <Text style={styles.checkboxTick}>✓</Text>
                    ) : null}
                  </View>
                  <Text style={styles.saveToggleText}>
                    Save this address to my saved addresses
                  </Text>
                </TouchableOpacity>
              ) : null}

              {loadingFields ? (
                <ActivityIndicator
                  size="small"
                  color={Brand.secondary}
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
                      style={[
                        styles.slotChip,
                        active && styles.slotChipActive,
                      ]}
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
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>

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
  content: { padding: 18, paddingBottom: 32 },
  bannerCard: {
    backgroundColor: Brand.ink,
    borderRadius: 20,
    padding: 16,
    borderWidth: 1,
    borderColor: "rgba(217, 119, 6, 0.35)",
  },
  title: { fontSize: 21, fontWeight: "800", color: "#ffffff" },
  subtitle: {
    marginTop: 3,
    fontSize: 13,
    color: "#CBD5E1",
    lineHeight: 18,
  },
  searchInput: {
    marginTop: 12,
    backgroundColor: Colors.light.surface,
    borderWidth: 1,
    borderColor: Colors.light.border,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 11,
    color: Colors.light.text,
    fontSize: 14,
  },
  chipRow: { marginTop: 14, marginBottom: 4 },
  chip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
    backgroundColor: Colors.light.surface,
    borderWidth: 1,
    borderColor: Colors.light.border,
    paddingLeft: 7,
    paddingRight: 13,
    paddingVertical: 7,
    borderRadius: 999,
    marginRight: 8,
  },
  chipActive: {
    backgroundColor: Brand.secondary,
    borderColor: Brand.secondary,
  },
  chipIconCircle: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: Brand.secondarySoft,
    justifyContent: "center",
    alignItems: "center",
  },
  chipIconCircleActive: {
    backgroundColor: Colors.light.surface,
  },
  chipIconText: {
    fontSize: 12,
    fontWeight: "800",
    color: Brand.secondary,
  },
  chipIconTextActive: {
    color: Brand.secondary,
  },
  chipText: { color: "#374151", fontWeight: "700", fontSize: 12 },
  chipTextActive: { color: "#ffffff" },
  trendingSection: {
    marginTop: 14,
    backgroundColor: Brand.primarySoft,
    borderWidth: 1,
    borderColor: "#FCD34D",
    borderRadius: 18,
    padding: 12,
  },
  trendingTitleRow: {
    marginBottom: 8,
  },
  trendingBadge: {
    fontSize: 11,
    fontWeight: "800",
    color: "#B45309",
    letterSpacing: 0.5,
  },
  trendMiniCard: {
    backgroundColor: Colors.light.surface,
    borderWidth: 1,
    borderColor: "#FDE68A",
    borderRadius: 13,
    paddingHorizontal: 12,
    paddingVertical: 10,
    minWidth: 155,
  },
  trendMiniName: {
    fontSize: 13,
    fontWeight: "800",
    color: Colors.light.text,
  },
  trendMiniPrice: {
    fontSize: 11,
    fontWeight: "700",
    color: Brand.primary,
    marginTop: 3,
  },
  listHeaderRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 16,
    marginBottom: 2,
  },
  sectionHeading: {
    fontSize: 16,
    fontWeight: "800",
    color: Colors.light.text,
  },
  countPill: {
    fontSize: 12,
    fontWeight: "700",
    color: Brand.secondary,
    backgroundColor: Brand.secondarySoft,
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 999,
  },
  card: {
    backgroundColor: Colors.light.surface,
    borderRadius: 18,
    padding: 15,
    marginTop: 12,
    borderWidth: 1,
    borderColor: Colors.light.border,
  },
  cardTop: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  serviceIconCircle: {
    width: 38,
    height: 38,
    borderRadius: 12,
    justifyContent: "center",
    alignItems: "center",
  },
  serviceIconText: {
    fontSize: 17,
    fontWeight: "800",
  },
  serviceName: { fontSize: 16, fontWeight: "700", color: Colors.light.text },
  catSubText: {
    fontSize: 11,
    fontWeight: "600",
    color: Brand.secondary,
    marginTop: 1,
  },
  desc: {
    marginTop: 8,
    fontSize: 13,
    color: Colors.light.textSecondary,
    lineHeight: 18,
  },
  cardFooter: {
    marginTop: 12,
    paddingTop: 11,
    borderTopWidth: 1,
    borderTopColor: "#f1f5f9",
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  priceCaption: {
    fontSize: 10,
    fontWeight: "700",
    textTransform: "uppercase",
    letterSpacing: 0.5,
    color: "#9ca3af",
  },
  price: {
    fontSize: 16,
    fontWeight: "800",
    color: Colors.light.text,
    marginTop: 1,
  },
  bookBtn: {
    backgroundColor: Brand.primary,
    paddingHorizontal: 15,
    paddingVertical: 10,
    borderRadius: 12,
  },
  bookBtnText: { color: "#ffffff", fontWeight: "700", fontSize: 13 },
  bookingModalBackdrop: {
    flex: 1,
    backgroundColor: "rgba(15, 23, 42, 0.52)",
    justifyContent: "flex-end",
  },
  bookingBackdropTouch: {
    flex: 1,
  },
  bookingSheet: {
    backgroundColor: Colors.light.surface,
    borderTopLeftRadius: 26,
    borderTopRightRadius: 26,
    paddingHorizontal: 18,
    paddingTop: 10,
    paddingBottom: 14,
    maxHeight: "88%",
  },
  sheetHandle: {
    width: 42,
    height: 4,
    borderRadius: 2,
    backgroundColor: "#d1d5db",
    alignSelf: "center",
    marginBottom: 12,
  },
  sheetScrollContent: {
    paddingBottom: 24,
  },
  bookingTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    paddingBottom: 12,
    marginBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: "#f1f5f9",
  },
  bookingBadge: {
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 0.8,
    color: Brand.secondary,
  },
  bookingTitle: {
    fontSize: 18,
    fontWeight: "800",
    color: Colors.light.text,
    marginTop: 2,
  },
  bookingMetaSub: {
    fontSize: 12,
    fontWeight: "600",
    color: Colors.light.textSecondary,
    marginTop: 3,
  },
  closePill: {
    backgroundColor: "#fef2f2",
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 999,
  },
  cancelText: { color: "#dc2626", fontWeight: "700", fontSize: 12 },
  fieldLabel: {
    fontSize: 13,
    fontWeight: "700",
    color: Colors.light.text,
    marginBottom: 6,
  },
  addressHeaderRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 8,
    marginBottom: 6,
  },
  gpsBtn: {
    backgroundColor: Brand.secondarySoft,
    borderWidth: 1,
    borderColor: "#86efac",
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  gpsBtnText: {
    color: Brand.secondary,
    fontSize: 11,
    fontWeight: "700",
  },
  savedAddrRow: {
    marginBottom: 8,
  },
  savedAddrChip: {
    backgroundColor: "#f9fafb",
    borderWidth: 1,
    borderColor: Colors.light.border,
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 7,
    marginRight: 8,
    maxWidth: 240,
  },
  savedAddrChipActive: {
    backgroundColor: Brand.secondarySoft,
    borderColor: Brand.secondary,
  },
  savedAddrChipText: {
    fontSize: 12,
    fontWeight: "600",
    color: "#374151",
  },
  savedAddrChipTextActive: {
    color: Brand.secondary,
    fontWeight: "700",
  },
  locationHintText: {
    fontSize: 12,
    fontWeight: "600",
    color: Brand.secondary,
    marginTop: -6,
    marginBottom: 10,
  },
  saveToggleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 12,
  },
  checkboxBox: {
    width: 18,
    height: 18,
    borderRadius: 5,
    borderWidth: 1.5,
    borderColor: "#9ca3af",
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: Colors.light.surface,
  },
  checkboxBoxChecked: {
    backgroundColor: Brand.secondary,
    borderColor: Brand.secondary,
  },
  checkboxTick: {
    color: "#ffffff",
    fontSize: 11,
    fontWeight: "800",
  },
  saveToggleText: {
    fontSize: 12,
    fontWeight: "600",
    color: "#374151",
  },
  input: {
    borderWidth: 1,
    borderColor: "#d1d5db",
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 11,
    marginBottom: 12,
    backgroundColor: Colors.light.surface,
    color: Colors.light.text,
    fontSize: 14,
  },
  datePickerTrigger: {
    borderWidth: 1,
    borderColor: "#d1d5db",
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    marginBottom: 12,
    backgroundColor: Colors.light.surface,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  datePickerText: {
    color: Colors.light.text,
    fontSize: 14,
    fontWeight: "500",
  },
  datePickerPlaceholder: {
    color: "#9ca3af",
    fontWeight: "400",
  },
  datePickerAction: {
    color: Brand.secondary,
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
    borderColor: Colors.light.border,
    paddingHorizontal: 11,
    paddingVertical: 8,
    borderRadius: 10,
  },
  slotChipActive: {
    backgroundColor: Brand.secondarySoft,
    borderColor: Brand.secondary,
  },
  slotChipText: {
    fontSize: 12,
    fontWeight: "600",
    color: "#374151",
  },
  slotChipTextActive: {
    color: Brand.secondary,
    fontWeight: "700",
  },
  primaryBtn: {
    backgroundColor: Brand.primary,
    borderRadius: 14,
    paddingVertical: 14,
    alignItems: "center",
    marginTop: 6,
  },
  primaryBtnText: { color: "#ffffff", fontWeight: "800", fontSize: 14 },
  emptyCard: {
    marginTop: 12,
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
  modalBackdrop: {
    flex: 1,
    backgroundColor: "rgba(17, 24, 39, 0.45)",
    justifyContent: "flex-end",
  },
  modalCard: {
    backgroundColor: Colors.light.surface,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 18,
    maxHeight: "70%",
  },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: Colors.light.border,
  },
  modalTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: Colors.light.text,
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
    borderColor: Colors.light.border,
    marginBottom: 8,
    backgroundColor: Colors.light.surface,
  },
  dateOptionRowActive: {
    backgroundColor: Brand.secondarySoft,
    borderColor: Brand.secondary,
  },
  dateOptionTitle: {
    fontSize: 14,
    fontWeight: "700",
    color: Colors.light.text,
  },
  dateOptionTitleActive: {
    color: Brand.secondary,
  },
  dateOptionSub: {
    fontSize: 12,
    color: Colors.light.textSecondary,
    marginTop: 2,
  },
  dateOptionValue: {
    fontSize: 12,
    fontWeight: "600",
    color: "#374151",
  },
});
