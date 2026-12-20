import React, { useEffect, useState } from "react";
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
} from "react-native";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useAuth } from "@/lib/auth";

const COOLDOWN_SECONDS = 30;
type OtpChannel = "WHATSAPP" | "EMAIL";

export default function PartnerLoginScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { sendOtp, verifyOtp } = useAuth();

  const [channel, setChannel] = useState<OtpChannel>("WHATSAPP");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [name, setName] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [sendingOtp, setSendingOtp] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [cooldownSec, setCooldownSec] = useState(0);
  const [keyboardHeight, setKeyboardHeight] = useState(0);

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
      Alert.alert(
        "Invalid Mobile Number",
        "Please enter a valid 10-digit partner mobile number."
      );
      return;
    }

    if (channel === "EMAIL" && !email.trim().includes("@")) {
      Alert.alert("Invalid Email", "Please enter a valid partner email address.");
      return;
    }

    if (cooldownSec > 0 || sendingOtp) return;

    setSendingOtp(true);

    try {
      await (sendOtp as (
        p: string,
        opts?: { channel?: OtpChannel; email?: string }
      ) => Promise<unknown>)(cleanPhone, {
        channel,
        email: channel === "EMAIL" ? email.trim() : undefined,
      });
      setOtpSent(true);
      setCooldownSec(COOLDOWN_SECONDS);
      Alert.alert(
        "OTP Sent",
        `Enter the verification code sent via ${channel === "WHATSAPP" ? "WhatsApp" : "Email"}.`
      );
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
        Alert.alert("OTP Failed", msg);
      }
    } finally {
      setSendingOtp(false);
    }
  }

  async function handleVerifyOtp() {
    const cleanPhone = phone.trim();
    const cleanCode = code.trim();

    if (cleanPhone.length < 10 || cleanCode.length < 4) {
      Alert.alert(
        "Missing Details",
        "Please enter your mobile number and OTP code."
      );
      return;
    }

    setVerifying(true);
    try {
      await verifyOtp(cleanPhone, cleanCode, name.trim() || undefined);
      router.replace("/");
    } catch (error) {
      Alert.alert(
        "Login Failed",
        error instanceof Error ? error.message : "Unable to verify OTP"
      );
    } finally {
      setVerifying(false);
    }
  }

  const sendDisabled = sendingOtp || cooldownSec > 0;

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={{
        paddingTop: insets.top + 20,
        paddingBottom: insets.bottom + keyboardHeight + 48,
      }}
      keyboardShouldPersistTaps="handled"
      automaticallyAdjustKeyboardInsets={Platform.OS === "ios"}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.brandBadge}>
        <Text style={styles.brandBadgeText}>1NEST PARTNER PORTAL</Text>
      </View>

      <Text style={styles.title}>Field Partner Login</Text>
      <Text style={styles.subtitle}>
        Sign in to manage assigned service jobs, capture job photos, collect
        payments, and submit daily settlements.
      </Text>

      <View style={styles.card}>
        <Text style={styles.label}>OTP Channel</Text>
        <View style={styles.channelRow}>
          {(["WHATSAPP", "EMAIL"] as OtpChannel[]).map((item) => (
            <TouchableOpacity
              key={item}
              style={[
                styles.channelChip,
                channel === item && styles.channelChipActive,
              ]}
              disabled={otpSent}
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
          keyboardType="phone-pad"
          maxLength={15}
          value={phone}
          onChangeText={setPhone}
          placeholder="Enter 10-digit mobile number"
          placeholderTextColor="#9ca3af"
          editable={!otpSent}
        />

        {channel === "EMAIL" ? (
          <>
            <Text style={styles.label}>Email Address</Text>
            <TextInput
              style={styles.input}
              keyboardType="email-address"
              autoCapitalize="none"
              value={email}
              onChangeText={setEmail}
              placeholder="partner@example.com"
              placeholderTextColor="#9ca3af"
              editable={!otpSent}
            />
          </>
        ) : null}

        <Text style={styles.label}>Partner Name (Optional)</Text>
        <TextInput
          style={styles.input}
          value={name}
          onChangeText={setName}
          placeholder="Your full name"
          placeholderTextColor="#9ca3af"
          editable={!otpSent}
        />

        {!otpSent ? (
          <TouchableOpacity
            style={[styles.primaryBtn, sendDisabled && styles.disabled]}
            onPress={handleSendOtp}
            disabled={sendDisabled}
          >
            <Text style={styles.primaryBtnText}>
              {sendingOtp
                ? "Sending OTP..."
                : cooldownSec > 0
                  ? `Resend OTP in ${cooldownSec}s`
                  : "Send OTP"}
            </Text>
          </TouchableOpacity>
        ) : (
          <>
            <Text style={styles.label}>Verification Code (OTP)</Text>
            <TextInput
              style={styles.input}
              keyboardType="number-pad"
              maxLength={8}
              value={code}
              onChangeText={setCode}
              placeholder="Enter OTP"
              placeholderTextColor="#9ca3af"
            />

            <TouchableOpacity
              style={[styles.primaryBtn, verifying && styles.disabled]}
              onPress={handleVerifyOtp}
              disabled={verifying}
            >
              <Text style={styles.primaryBtnText}>
                {verifying ? "Verifying..." : "Verify & Sign In"}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.secondaryBtn, sendDisabled && styles.disabled]}
              onPress={handleSendOtp}
              disabled={sendDisabled}
            >
              <Text style={styles.secondaryBtnText}>
                {cooldownSec > 0 ? `Resend OTP in ${cooldownSec}s` : "Resend OTP"}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.linkBtn}
              onPress={() => {
                setOtpSent(false);
                setCode("");
              }}
            >
              <Text style={styles.linkText}>Change Mobile Number</Text>
            </TouchableOpacity>
          </>
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, paddingHorizontal: 20, backgroundColor: "#f9fafb" },
  brandBadge: {
    alignSelf: "flex-start",
    backgroundColor: "#ccfbf1",
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    marginBottom: 12,
  },
  brandBadgeText: {
    color: "#0f766e",
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 0.5,
  },
  title: { fontSize: 26, fontWeight: "bold", color: "#111827" },
  subtitle: {
    marginTop: 6,
    marginBottom: 20,
    fontSize: 14,
    lineHeight: 20,
    color: "#4b5563",
  },
  card: {
    backgroundColor: "#ffffff",
    borderRadius: 18,
    padding: 18,
    borderWidth: 1,
    borderColor: "#e5e7eb",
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
    borderColor: "#0f766e",
    backgroundColor: "#f0fdfa",
  },
  channelText: {
    fontSize: 13,
    fontWeight: "700",
    color: "#4b5563",
  },
  channelTextActive: {
    color: "#0f766e",
  },
  label: {
    fontSize: 13,
    fontWeight: "600",
    color: "#111827",
    marginBottom: 6,
  },
  input: {
    borderWidth: 1,
    borderColor: "#d1d5db",
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    marginBottom: 14,
    backgroundColor: "#ffffff",
    color: "#111827",
    fontSize: 15,
  },
  primaryBtn: {
    backgroundColor: "#0f766e",
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: "center",
    marginTop: 4,
  },
  primaryBtnText: { color: "#ffffff", fontWeight: "700", fontSize: 15 },
  secondaryBtn: {
    backgroundColor: "#f0fdfa",
    borderWidth: 1,
    borderColor: "#99f6e4",
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: "center",
    marginTop: 10,
  },
  secondaryBtnText: { color: "#0f766e", fontWeight: "700", fontSize: 14 },
  disabled: { opacity: 0.6 },
  linkBtn: { marginTop: 14, alignItems: "center" },
  linkText: { color: "#0f766e", fontWeight: "600", fontSize: 13 },
});
