import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  TextInput,
  StyleSheet,
  Animated,
  Alert,
  ActivityIndicator,
} from "react-native";
import { useRouter } from "expo-router";
import { requireOptionalNativeModule } from "expo-modules-core";
import { ScreenContainer } from "@/components/ScreenContainer";
import { Brand, Colors } from "@/constants/theme";
import { useAuth } from "@/lib/auth";
import {
  createSavedAddress,
  deleteSavedAddress,
  fetchSavedAddresses,
  reverseGeocodeLocation,
  type SavedAddressItem,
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

const ADDRESS_LABELS = ["Home", "Office", "Other"];

export default function CustomerProfileScreen() {
  const router = useRouter();
  const { user, token, logout } = useAuth();

  const heroAnim = useRef(new Animated.Value(0)).current;
  const bodyAnim = useRef(new Animated.Value(0)).current;

  const [addresses, setAddresses] = useState<SavedAddressItem[]>([]);
  const [loadingAddresses, setLoadingAddresses] = useState(false);
  const [label, setLabel] = useState("Home");
  const [addressLine, setAddressLine] = useState("");
  const [city, setCity] = useState("Ambikapur");
  const [lat, setLat] = useState<number | null>(null);
  const [lng, setLng] = useState<number | null>(null);
  const [savingAddress, setSavingAddress] = useState(false);
  const [detectingGps, setDetectingGps] = useState(false);

  useEffect(() => {
    Animated.stagger(90, [
      Animated.spring(heroAnim, {
        toValue: 1,
        useNativeDriver: true,
        speed: 18,
        bounciness: 6,
      }),
      Animated.spring(bodyAnim, {
        toValue: 1,
        useNativeDriver: true,
        speed: 18,
        bounciness: 6,
      }),
    ]).start();
  }, [heroAnim, bodyAnim]);

  const loadAddresses = useCallback(async () => {
    if (!token) {
      setAddresses([]);
      return;
    }
    setLoadingAddresses(true);
    try {
      const list = await fetchSavedAddresses(token);
      setAddresses(list);
    } catch {
      // Keep existing list on transient error
    } finally {
      setLoadingAddresses(false);
    }
  }, [token]);

  useEffect(() => {
    loadAddresses();
  }, [loadAddresses]);

  async function handleDetectCurrentLocation() {
    const Location = getLocationModule();
    if (!Location) {
      Alert.alert(
        "Dev Build Required",
        "GPS auto-detection requires a custom Android dev build (npx expo run:android) and is unavailable in Expo Go. You can enter your address manually."
      );
      return;
    }

    setDetectingGps(true);
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== "granted") {
        Alert.alert(
          "Permission Required",
          "Please allow location permission to fill your current address."
        );
        return;
      }

      const pos = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });
      const currentLat = pos.coords.latitude;
      const currentLng = pos.coords.longitude;
      setLat(currentLat);
      setLng(currentLng);

      const rev = await reverseGeocodeLocation(
        currentLat,
        currentLng,
        token
      ).catch(() => null);
      if (rev?.formattedAddress) {
        setAddressLine(rev.formattedAddress);
        if (rev.city) setCity(rev.city);
      } else {
        setAddressLine(`${currentLat.toFixed(5)}, ${currentLng.toFixed(5)}`);
      }
    } catch (err) {
      Alert.alert(
        "Location Error",
        err instanceof Error ? err.message : "Could not detect current location."
      );
    } finally {
      setDetectingGps(false);
    }
  }

  async function handleSaveAddress() {
    if (!token) return;
    const cleanLine = addressLine.trim();
    if (cleanLine.length < 4) {
      Alert.alert("Invalid Address", "Please enter at least 4 characters.");
      return;
    }

    setSavingAddress(true);
    try {
      await createSavedAddress(token, {
        label,
        addressLine: cleanLine,
        city: city.trim() || "Ambikapur",
        lat,
        lng,
        isDefault: addresses.length === 0,
      });
      setAddressLine("");
      setLat(null);
      setLng(null);
      await loadAddresses();
    } catch (err) {
      Alert.alert(
        "Save Failed",
        err instanceof Error ? err.message : "Unable to save address."
      );
    } finally {
      setSavingAddress(false);
    }
  }

  function handleRemoveAddress(addr: SavedAddressItem) {
    if (!token) return;
    Alert.alert(
      "Remove Address",
      `Delete "${addr.label}" (${addr.addressLine})?`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            try {
              await deleteSavedAddress(token, addr.id);
              await loadAddresses();
            } catch (err) {
              Alert.alert(
                "Delete Failed",
                err instanceof Error ? err.message : "Unable to delete address."
              );
            }
          },
        },
      ]
    );
  }

  async function handleLogout() {
    await logout();
    router.replace("/login");
  }

  const displayName = user?.name?.trim() || "Customer User";
  const phoneNumber = user?.phone?.trim() || "Not provided";
  const initial = displayName.charAt(0).toUpperCase() || "C";

  return (
    <ScreenContainer backgroundColor={Colors.light.background}>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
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
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{initial}</Text>
          </View>
          <View style={styles.heroInfo}>
            <Text style={styles.heroBadge}>1NEST ACCOUNT</Text>
            <Text style={styles.heroName} numberOfLines={1}>
              {displayName}
            </Text>
            <Text style={styles.heroPhone}>{phoneNumber}</Text>
          </View>
        </Animated.View>

        <Animated.View
          style={{
            opacity: bodyAnim,
            transform: [
              {
                translateY: bodyAnim.interpolate({
                  inputRange: [0, 1],
                  outputRange: [16, 0],
                }),
              },
            ],
          }}
        >
          <Text style={styles.sectionTitle}>Account Details</Text>
          <View style={styles.card}>
            <View style={styles.detailRow}>
              <Text style={styles.label}>Full Name</Text>
              <Text style={styles.value}>{displayName}</Text>
            </View>

            <View style={styles.divider} />

            <View style={styles.detailRow}>
              <Text style={styles.label}>Mobile Number</Text>
              <Text style={styles.value}>{phoneNumber}</Text>
            </View>

            <View style={styles.divider} />

            <View style={styles.detailRow}>
              <Text style={styles.label}>Account Status</Text>
              <View style={styles.statusPill}>
                <Text style={styles.statusText}>Active</Text>
              </View>
            </View>
          </View>

          {token ? (
            <>
              <Text style={styles.sectionTitle}>Saved Addresses</Text>
              <View style={styles.card}>
                <View style={styles.labelRow}>
                  {ADDRESS_LABELS.map((itemLabel) => {
                    const active = label === itemLabel;
                    return (
                      <TouchableOpacity
                        key={itemLabel}
                        style={[
                          styles.labelChip,
                          active && styles.labelChipActive,
                        ]}
                        onPress={() => setLabel(itemLabel)}
                      >
                        <Text
                          style={[
                            styles.labelChipText,
                            active && styles.labelChipTextActive,
                          ]}
                        >
                          {itemLabel}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}

                  <TouchableOpacity
                    style={styles.gpsSmallBtn}
                    disabled={detectingGps}
                    onPress={handleDetectCurrentLocation}
                  >
                    <Text style={styles.gpsSmallBtnText}>
                      {detectingGps ? "Locating..." : "Use Current GPS"}
                    </Text>
                  </TouchableOpacity>
                </View>

                <TextInput
                  style={styles.addrInput}
                  placeholder="House / flat, street, landmark"
                  placeholderTextColor="#9ca3af"
                  value={addressLine}
                  onChangeText={setAddressLine}
                />

                <TextInput
                  style={styles.addrInput}
                  placeholder="City"
                  placeholderTextColor="#9ca3af"
                  value={city}
                  onChangeText={setCity}
                />

                <TouchableOpacity
                  style={styles.saveAddrBtn}
                  disabled={savingAddress}
                  onPress={handleSaveAddress}
                >
                  <Text style={styles.saveAddrBtnText}>
                    {savingAddress ? "Saving..." : "Save Address"}
                  </Text>
                </TouchableOpacity>

                {loadingAddresses ? (
                  <ActivityIndicator
                    size="small"
                    color={Brand.secondary}
                    style={{ marginTop: 14 }}
                  />
                ) : addresses.length > 0 ? (
                  <View style={styles.addrListWrap}>
                    {addresses.map((addr) => (
                      <View key={addr.id} style={styles.addrItem}>
                        <View style={{ flex: 1, paddingRight: 8 }}>
                          <View style={styles.addrTopLine}>
                            <Text style={styles.addrLabel}>{addr.label}</Text>
                            {addr.isDefault ? (
                              <Text style={styles.defaultTag}>Default</Text>
                            ) : null}
                          </View>
                          <Text style={styles.addrText}>{addr.addressLine}</Text>
                          <Text style={styles.addrCity}>{addr.city}</Text>
                        </View>
                        <TouchableOpacity
                          onPress={() => handleRemoveAddress(addr)}
                        >
                          <Text style={styles.deleteAddrText}>Remove</Text>
                        </TouchableOpacity>
                      </View>
                    ))}
                  </View>
                ) : (
                  <Text style={styles.emptyAddrText}>
                    No saved addresses yet. Add one above for faster booking.
                  </Text>
                )}
              </View>
            </>
          ) : null}

          <Text style={styles.sectionTitle}>Quick Shortcuts</Text>
          <View style={styles.card}>
            <TouchableOpacity
              style={styles.linkRow}
              onPress={() => router.push("/dashboard")}
            >
              <Text style={styles.linkTitle}>Dashboard</Text>
              <Text style={styles.linkArrow}>→</Text>
            </TouchableOpacity>

            <View style={styles.divider} />

            <TouchableOpacity
              style={styles.linkRow}
              onPress={() => router.push("/payables")}
            >
              <Text style={styles.linkTitle}>Pending Payables</Text>
              <Text style={styles.linkArrow}>→</Text>
            </TouchableOpacity>

            <View style={styles.divider} />

            <TouchableOpacity
              style={styles.linkRow}
              onPress={() => router.push("/payments")}
            >
              <Text style={styles.linkTitle}>Payment History & Receipts</Text>
              <Text style={styles.linkArrow}>→</Text>
            </TouchableOpacity>
          </View>

          <TouchableOpacity
            style={styles.logoutBtn}
            activeOpacity={0.85}
            onPress={handleLogout}
          >
            <Text style={styles.logoutBtnText}>Logout from Account</Text>
          </TouchableOpacity>
        </Animated.View>
      </ScrollView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  content: {
    padding: 18,
    paddingBottom: 32,
  },
  heroCard: {
    backgroundColor: Brand.ink,
    borderRadius: 22,
    padding: 18,
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 20,
    borderWidth: 1,
    borderColor: "rgba(217, 119, 6, 0.35)",
  },
  avatar: {
    width: 54,
    height: 54,
    borderRadius: 27,
    backgroundColor: Brand.secondarySoft,
    borderWidth: 1.5,
    borderColor: Brand.secondary,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 14,
  },
  avatarText: {
    color: Brand.ink,
    fontSize: 22,
    fontWeight: "800",
  },
  heroInfo: {
    flex: 1,
  },
  heroBadge: {
    color: "#FDE68A",
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 0.8,
  },
  heroName: {
    color: "#ffffff",
    fontSize: 20,
    fontWeight: "800",
    marginTop: 2,
  },
  heroPhone: {
    color: "#CBD5E1",
    fontSize: 13,
    marginTop: 3,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: "800",
    color: Colors.light.text,
    marginBottom: 10,
  },
  card: {
    backgroundColor: Colors.light.surface,
    borderWidth: 1,
    borderColor: Colors.light.border,
    borderRadius: 18,
    padding: 16,
    marginBottom: 18,
  },
  detailRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 12,
  },
  divider: {
    height: 1,
    backgroundColor: "#f1f5f9",
    marginVertical: 12,
  },
  label: {
    fontSize: 13,
    color: Colors.light.textSecondary,
    fontWeight: "600",
  },
  value: {
    fontSize: 14,
    fontWeight: "700",
    color: Colors.light.text,
    textAlign: "right",
    flexShrink: 1,
  },
  statusPill: {
    backgroundColor: Brand.secondarySoft,
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 999,
  },
  statusText: {
    color: Brand.secondary,
    fontSize: 12,
    fontWeight: "700",
  },
  labelRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    gap: 8,
    marginBottom: 10,
  },
  labelChip: {
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: "#d1d5db",
    backgroundColor: "#f9fafb",
  },
  labelChipActive: {
    backgroundColor: Brand.secondary,
    borderColor: Brand.secondary,
  },
  labelChipText: {
    fontSize: 12,
    fontWeight: "700",
    color: "#374151",
  },
  labelChipTextActive: {
    color: "#ffffff",
  },
  gpsSmallBtn: {
    marginLeft: "auto",
    backgroundColor: Brand.secondarySoft,
    borderWidth: 1,
    borderColor: "#86efac",
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
  },
  gpsSmallBtnText: {
    fontSize: 11,
    fontWeight: "700",
    color: Brand.secondary,
  },
  addrInput: {
    borderWidth: 1,
    borderColor: "#d1d5db",
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 13,
    color: Colors.light.text,
    backgroundColor: Colors.light.surface,
    marginBottom: 10,
  },
  saveAddrBtn: {
    backgroundColor: Brand.primary,
    borderRadius: 12,
    paddingVertical: 11,
    alignItems: "center",
  },
  saveAddrBtnText: {
    color: "#ffffff",
    fontSize: 13,
    fontWeight: "700",
  },
  addrListWrap: {
    marginTop: 14,
    borderTopWidth: 1,
    borderTopColor: "#f1f5f9",
    paddingTop: 10,
    gap: 10,
  },
  addrItem: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: 10,
    borderRadius: 12,
    backgroundColor: Colors.light.background,
    borderWidth: 1,
    borderColor: Colors.light.border,
  },
  addrTopLine: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  addrLabel: {
    fontSize: 13,
    fontWeight: "800",
    color: Colors.light.text,
  },
  defaultTag: {
    fontSize: 10,
    fontWeight: "700",
    color: Brand.secondary,
    backgroundColor: Brand.secondarySoft,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 999,
  },
  addrText: {
    fontSize: 12,
    color: "#374151",
    marginTop: 2,
  },
  addrCity: {
    fontSize: 11,
    color: Colors.light.textSecondary,
    marginTop: 2,
  },
  deleteAddrText: {
    fontSize: 12,
    fontWeight: "700",
    color: "#dc2626",
  },
  emptyAddrText: {
    marginTop: 12,
    fontSize: 12,
    color: Colors.light.textSecondary,
  },
  linkRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 3,
  },
  linkTitle: {
    fontSize: 14,
    fontWeight: "700",
    color: Colors.light.text,
  },
  linkArrow: {
    fontSize: 15,
    fontWeight: "800",
    color: Brand.secondary,
  },
  logoutBtn: {
    backgroundColor: Colors.light.surface,
    borderWidth: 1,
    borderColor: "#fecaca",
    borderRadius: 16,
    paddingVertical: 14,
    alignItems: "center",
  },
  logoutBtnText: {
    color: "#dc2626",
    fontSize: 15,
    fontWeight: "800",
  },
});
