import React, { useEffect, useRef, useState } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Alert,
  Platform,
  ScrollView,
  Keyboard,
  Animated,
} from "react-native";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useAuth } from "@/lib/auth";

const COOLDOWN_SECONDS = 30;
type OtpChannel = "WHATSAPP" | "EMAIL";

export default function LoginScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { sendOtp, verifyOtp } = useAuth();

  const [step, setStep] = useState<"phone" | "otp">("phone");
  const [channel, setChannel] = useState<OtpChannel>("WHATSAPP");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [name, setName] = useState("");
  const [loading, setLoading] = useState(false);
  const [cooldownSec, setCooldownSec] = useState(0);
  const [keyboardHeight, setKeyboardHeight] = useState(0);

  const headerAnim = useRef(new Animated.Value(0)).current;
  const cardAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.stagger(80, [
      Animated.spring(headerAnim, {
        toValue: 1,
        useNativeDriver: true,
        speed: 18,
        bounciness: 6,
      }),
      Animated.spring(cardAnim, {
        toValue: 1,
        useNativeDriver: true,
        speed: 18,
        bounciness: 6,
      }),
    ]).start();
  }, [headerAnim, cardAnim]);

  useEffect(() => {
    cardAnim.setValue(0.92);
    Animated.spring(cardAnim, {
      toValue: 1,
      useNativeDriver: true,
      speed: 22,
      bounciness: 6,
    }).start();
  }, [step, cardAnim]);

  useEffect(() => {
    const showEvent =
      Platform.OS === "ios" ? "keyboardWillShow" : "keyboardDidShow";
    const hideEvent =
      Platform.OS === "ios" ? "keyboardWillHide" : "keyboardDidHide";

    const showSub = Keyboard.addListener(showEvent, (e) => {
      setKeyboardHeight(e.endCoordinates?.height ?? 0);
    });

    const hideSub = Keyboard.addListener(hideEvent, () => {
      setKeyboardHeight(0);
    });

    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, []);

  useEffect(() => {
    if (cooldownSec <= 0) return;
    const timer = setInterval(() => {
      setCooldownSec((prev) => (prev > 1 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [cooldownSec]);

  async function handleSendOtp() {
    const cleanPhone = phone.trim();
    if (cleanPhone.length < 10) {
      Alert.alert("Error", "Enter valid mobile number");
      return;
    }

    if (channel === "EMAIL" && !email.trim().includes("@")) {
      Alert.alert("Error", "Enter valid email address");
      return;
    }

    if (cooldownSec > 0 || loading) return;

    setLoading(true);

    try {
      await (sendOtp as (
        p: string,
        opts?: { channel?: OtpChannel; email?: string }
      ) => Promise<unknown>)(cleanPhone, {
        channel,
        email: channel === "EMAIL" ? email.trim() : undefined,
      });
      setStep("otp");
      setCooldownSec(COOLDOWN_SECONDS);
    } catch (error) {
      const msg =
        error instanceof Error ? error.message : "Unable to send OTP";
      if (msg.includes("OTP_COOLDOWN") || msg.toLowerCase().includes("wait")) {
        setCooldownSec(COOLDOWN_SECONDS);
        Alert.alert(
          "Please Wait",
          "OTP cooldown active hai. Thodi der baad dubara OTP request karein."
        );
      } else {
        Alert.alert("Error", msg);
      }
    } finally {
      setLoading(false);
    }
  }

  async function handleVerifyOtp() {
    const cleanPhone = phone.trim();
    const cleanOtp = otp.trim();

    if (cleanOtp.length !== 6) {
      Alert.alert("Error", "Enter 6 digit OTP");
      return;
    }

    setLoading(true);

    try {
      await verifyOtp(cleanPhone, cleanOtp, name.trim() || undefined);
      router.replace("/home");
    } catch (error) {
      Alert.alert(
        "Error",
        error instanceof Error ? error.message : "Unable to verify OTP"
      );
    } finally {
      setLoading(false);
    }
  }

  const sendDisabled = loading || cooldownSec > 0;

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={{
        paddingTop: insets.top + 24,
        paddingBottom: insets.bottom + keyboardHeight + 48,
      }}
      keyboardShouldPersistTaps="handled"
      automaticallyAdjustKeyboardInsets={Platform.OS === "ios"}
      showsVerticalScrollIndicator={false}
    >
      <Animated.View
        style={{
          opacity: headerAnim,
          transform: [
            {
              translateY: headerAnim.interpolate({
                inputRange: [0, 1],
                outputRange: [14, 0],
              }),
            },
          ],
        }}
      >
        <View style={styles.brandRow}>
          <View style={styles.brandBadge}>
            <Text style={styles.brandBadgeText}>1N</Text>
          </View>
          <View style={styles.pill}>
            <Text style={styles.pillText}>1NEST • AMBIKAPUR</Text>
          </View>
        </View>

        <Text style={styles.title}>Welcome to 1Nest</Text>
        <Text style={styles.subtitle}>
          Sign in to book local services, track requests, and pay dues.
        </Text>
      </Animated.View>

      <Animated.View
        style={[
          styles.card,
          {
            opacity: cardAnim,
            transform: [
              {
                translateY: cardAnim.interpolate({
                  inputRange: [0, 1],
                  outputRange: [16, 0],
                }),
              },
              { scale: cardAnim },
            ],
          },
        ]}
      >
        {step === "phone" ? (
          <>
            <Text style={styles.label}>OTP Channel</Text>
            <View style={styles.channelRow}>
              {(["WHATSAPP", "EMAIL"] as OtpChannel[]).map((item) => (
                <TouchableOpacity
                  key={item}
                  style={[
                    styles.channelChip,
                    channel === item && styles.channelChipActive,
                  ]}
                  onPress={() => setChannel(item)}
                >
                  <Text
                    style={[
                      styles.channelText,
                      channel === item && styles.channelTextActive,
                    ]}
                  >
                    {item === "WHATSAPP" ? "WhatsApp" : "Email"}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <Text style={styles.label}>Mobile Number</Text>
            <TextInput
              style={styles.input}
              placeholder="e.g. 9876543210"
              placeholderTextColor="#9ca3af"
              keyboardType="phone-pad"
              maxLength={15}
              value={phone}
              onChangeText={setPhone}
            />

            {channel === "EMAIL" ? (
              <>
                <Text style={styles.label}>Email Address</Text>
                <TextInput
                  style={styles.input}
                  placeholder="you@example.com"
                  placeholderTextColor="#9ca3af"
                  keyboardType="email-address"
                  autoCapitalize="none"
                  value={email}
                  onChangeText={setEmail}
                />
              </>
            ) : null}

            <TouchableOpacity
              style={[styles.button, sendDisabled && styles.disabled]}
              activeOpacity={0.9}
              onPress={handleSendOtp}
              disabled={sendDisabled}
            >
              <Text style={styles.buttonText}>
                {loading
                  ? "Sending..."
                  : cooldownSec > 0
                    ? `Resend OTP in ${cooldownSec}s`
                    : "Send OTP →"}
              </Text>
            </TouchableOpacity>
          </>
        ) : (
          <>
            <Text style={styles.label}>6-Digit OTP</Text>
            <TextInput
              style={styles.input}
              placeholder="Enter 6-digit OTP"
              placeholderTextColor="#9ca3af"
              keyboardType="number-pad"
              maxLength={6}
              value={otp}
              onChangeText={setOtp}
            />

            <Text style={styles.label}>Your Name (Optional)</Text>
            <TextInput
              style={styles.input}
              placeholder="e.g. Vikram Barman"
              placeholderTextColor="#9ca3af"
              value={name}
              onChangeText={setName}
            />

            <TouchableOpacity
              style={[styles.button, loading && styles.disabled]}
              activeOpacity={0.9}
              onPress={handleVerifyOtp}
              disabled={loading}
            >
              <Text style={styles.buttonText}>
                {loading ? "Verifying..." : "Verify & Continue →"}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.secondaryBtn, sendDisabled && styles.disabled]}
              activeOpacity={0.85}
              onPress={handleSendOtp}
              disabled={sendDisabled}
            >
              <Text style={styles.secondaryBtnText}>
                {cooldownSec > 0 ? `Resend OTP in ${cooldownSec}s` : "Resend OTP"}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => {
                setOtp("");
                setStep("phone");
              }}
            >
              <Text style={styles.link}>Change mobile number</Text>
            </TouchableOpacity>
          </>
        )}
      </Animated.View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: 20,
    backgroundColor: "#f8fafc",
  },
  brandRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginBottom: 12,
  },
  brandBadge: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: "#4f46e5",
    justifyContent: "center",
    alignItems: "center",
  },
  brandBadgeText: {
    color: "#ffffff",
    fontSize: 15,
    fontWeight: "900",
  },
  pill: {
    backgroundColor: "#eef2ff",
    borderWidth: 1,
    borderColor: "#c7d2fe",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  pillText: {
    color: "#4f46e5",
    fontSize: 11,
    fontWeight: "800",
    letterSpacing: 0.5,
  },
  title: {
    fontSize: 27,
    fontWeight: "800",
    color: "#111827",
  },
  subtitle: {
    fontSize: 14,
    color: "#6b7280",
    marginTop: 6,
    marginBottom: 20,
    lineHeight: 20,
  },
  card: {
    backgroundColor: "#ffffff",
    borderRadius: 22,
    padding: 18,
    borderWidth: 1,
    borderColor: "#e5e7eb",
    shadowColor: "#111827",
    shadowOpacity: 0.04,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 2,
  },
  channelRow: {
    flexDirection: "row",
    gap: 10,
    marginBottom: 14,
  },
  channelChip: {
    flex: 1,
    borderWidth: 1,
    borderColor: "#d1d5db",
    borderRadius: 10,
    paddingVertical: 10,
    alignItems: "center",
    backgroundColor: "#f9fafb",
  },
  channelChipActive: {
    borderColor: "#4f46e5",
    backgroundColor: "#eef2ff",
  },
  channelText: {
    fontSize: 13,
    fontWeight: "700",
    color: "#4b5563",
  },
  channelTextActive: {
    color: "#4f46e5",
  },
  label: {
    fontSize: 13,
    fontWeight: "700",
    color: "#111827",
    marginBottom: 6,
  },
  input: {
    borderWidth: 1,
    borderColor: "#d1d5db",
    borderRadius: 12,
    paddingHorizontal: 15,
    paddingVertical: 13,
    marginBottom: 14,
    backgroundColor: "#ffffff",
    color: "#111827",
    fontSize: 15,
  },
  button: {
    backgroundColor: "#4f46e5",
    borderRadius: 14,
    paddingVertical: 14,
    alignItems: "center",
  },
  secondaryBtn: {
    backgroundColor: "#eef2ff",
    borderWidth: 1,
    borderColor: "#c7d2fe",
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: "center",
    marginTop: 10,
  },
  secondaryBtnText: {
    color: "#4f46e5",
    fontWeight: "800",
    fontSize: 14,
  },
  disabled: {
    opacity: 0.6,
  },
  buttonText: {
    color: "#ffffff",
    fontWeight: "800",
    fontSize: 15,
  },
  link: {
    marginTop: 16,
    textAlign: "center",
    color: "#4f46e5",
    fontWeight: "700",
    fontSize: 13,
  },
});
