import React, { useCallback, useEffect, useState } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  RefreshControl,
  ActivityIndicator,
  Alert,
} from "react-native";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useAuth } from "@/lib/auth";
import { apiRequest } from "@/lib/api";

type PartnerProfileResponse = {
  id?: string;
  name?: string | null;
  phone?: string;
  role?: string;
  isActive?: boolean;
  city?: string | null;
  area?: string | null;
  stats?: {
    totalJobs?: number;
    completedJobs?: number;
    activeJobs?: number;
  } | null;
};

function unwrapProfile(raw: unknown): PartnerProfileResponse | null {
  if (!raw || typeof raw !== "object") return null;
  const obj = raw as Record<string, unknown>;
  if (obj.data && typeof obj.data === "object") {
    const inner = obj.data as Record<string, unknown>;
    if (inner.user && typeof inner.user === "object") {
      return {
        ...(inner.user as PartnerProfileResponse),
        stats: (inner.stats as PartnerProfileResponse["stats"]) ?? null,
      };
    }
    return inner as PartnerProfileResponse;
  }
  if (obj.user && typeof obj.user === "object") {
    return obj.user as PartnerProfileResponse;
  }
  return obj as PartnerProfileResponse;
}

export default function PartnerProfileScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { user, token, logout } = useAuth();

  const [profile, setProfile] = useState<PartnerProfileResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadProfile = useCallback(async () => {
    if (!token) {
      setLoading(false);
      setRefreshing(false);
      return;
    }

    try {
      const res = await apiRequest<unknown>("/api/v1/worker/profile", {
        token,
      });
      setProfile(unwrapProfile(res));
    } catch {
      setProfile(null);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [token]);

  useEffect(() => {
    loadProfile();
  }, [loadProfile]);

  function handleLogout() {
    Alert.alert(
      "Sign Out",
      "Are you sure you want to log out of the partner account?",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Logout",
          style: "destructive",
          onPress: async () => {
            await logout();
            router.replace("/login");
          },
        },
      ]
    );
  }

  const displayName = profile?.name ?? user?.name ?? "Field Partner";
  const displayPhone = profile?.phone ?? user?.phone ?? "-";
  const displayRole = profile?.role ?? user?.role ?? "WORKER";
  const displayId = profile?.id ?? user?.id ?? "-";

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={{
        paddingTop: insets.top + 16,
        paddingBottom: insets.bottom + 32,
      }}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          tintColor="#0f766e"
          onRefresh={() => {
            setRefreshing(true);
            loadProfile();
          }}
        />
      }
    >
      <View style={styles.topNav}>
        <TouchableOpacity
          onPress={() =>
            router.canGoBack() ? router.back() : router.replace("/dashboard")
          }
        >
          <Text style={styles.backText}>← Back</Text>
        </TouchableOpacity>

        <TouchableOpacity onPress={() => router.push("/dashboard")}>
          <Text style={styles.backText}>Home</Text>
        </TouchableOpacity>
      </View>

      {/* Profile Header Card */}
      <View style={styles.heroCard}>
        <View style={styles.avatarCircle}>
          <Text style={styles.avatarText}>
            {displayName.charAt(0).toUpperCase()}
          </Text>
        </View>

        <Text style={styles.nameText}>{displayName}</Text>
        <Text style={styles.phoneText}>{displayPhone}</Text>

        <View style={styles.pillRow}>
          <Text style={styles.roleBadge}>{displayRole}</Text>
          <Text style={styles.statusBadge}>
            {profile?.isActive === false ? "INACTIVE" : "ACTIVE"}
          </Text>
        </View>
      </View>

      {loading ? (
        <ActivityIndicator
          size="large"
          color="#0f766e"
          style={{ marginTop: 24 }}
        />
      ) : null}

      {/* Account Details */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>Account Information</Text>

        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>Partner ID</Text>
          <Text style={styles.infoValue} numberOfLines={1}>
            {displayId}
          </Text>
        </View>

        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>Mobile</Text>
          <Text style={styles.infoValue}>{displayPhone}</Text>
        </View>

        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>Role</Text>
          <Text style={styles.infoValue}>{displayRole}</Text>
        </View>

        {profile?.city || profile?.area ? (
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Service Zone</Text>
            <Text style={styles.infoValue}>
              {[profile?.area, profile?.city].filter(Boolean).join(", ")}
            </Text>
          </View>
        ) : null}
      </View>

      {/* Performance Snapshot if returned by backend */}
      {profile?.stats ? (
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Work Overview</Text>
          <View style={styles.statsRow}>
            <View style={styles.statBox}>
              <Text style={styles.statNum}>{profile.stats.activeJobs ?? 0}</Text>
              <Text style={styles.statLabel}>Active</Text>
            </View>
            <View style={styles.statBox}>
              <Text style={styles.statNum}>
                {profile.stats.completedJobs ?? 0}
              </Text>
              <Text style={styles.statLabel}>Completed</Text>
            </View>
            <View style={styles.statBox}>
              <Text style={styles.statNum}>{profile.stats.totalJobs ?? 0}</Text>
              <Text style={styles.statLabel}>Total</Text>
            </View>
          </View>
        </View>
      ) : null}

      {/* Quick Shortcuts */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>Shortcuts</Text>

        <TouchableOpacity
          style={styles.shortcutRow}
          onPress={() => router.push("/jobs")}
        >
          <Text style={styles.shortcutLabel}>My Assigned Jobs</Text>
          <Text style={styles.shortcutArrow}>→</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.shortcutRow}
          onPress={() => router.push("/summary")}
        >
          <Text style={styles.shortcutLabel}>Daily Summary & Settlement</Text>
          <Text style={styles.shortcutArrow}>→</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.shortcutRow}
          onPress={() => router.push("/explore")}
        >
          <Text style={styles.shortcutLabel}>Service Rates & SOP Guide</Text>
          <Text style={styles.shortcutArrow}>→</Text>
        </TouchableOpacity>
      </View>

      <TouchableOpacity style={styles.logoutBtn} onPress={handleLogout}>
        <Text style={styles.logoutBtnText}>Logout from Device</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: 20,
    backgroundColor: "#f9fafb",
  },
  topNav: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 14,
  },
  backText: {
    color: "#0f766e",
    fontWeight: "600",
    fontSize: 14,
  },
  heroCard: {
    backgroundColor: "#0f766e",
    borderRadius: 20,
    padding: 20,
    alignItems: "center",
  },
  avatarCircle: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: "rgba(255,255,255,0.2)",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 10,
  },
  avatarText: {
    color: "#ffffff",
    fontSize: 24,
    fontWeight: "bold",
  },
  nameText: {
    color: "#ffffff",
    fontSize: 21,
    fontWeight: "bold",
  },
  phoneText: {
    color: "#ccfbf1",
    fontSize: 13,
    marginTop: 3,
  },
  pillRow: {
    flexDirection: "row",
    gap: 8,
    marginTop: 12,
  },
  roleBadge: {
    backgroundColor: "rgba(255,255,255,0.18)",
    color: "#ffffff",
    fontSize: 11,
    fontWeight: "700",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  statusBadge: {
    backgroundColor: "#dcfce7",
    color: "#15803d",
    fontSize: 11,
    fontWeight: "700",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  card: {
    backgroundColor: "#ffffff",
    borderRadius: 16,
    padding: 16,
    marginTop: 14,
    borderWidth: 1,
    borderColor: "#e5e7eb",
  },
  cardTitle: {
    fontSize: 15,
    fontWeight: "700",
    color: "#111827",
    marginBottom: 10,
  },
  infoRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: "#f3f4f6",
    gap: 12,
  },
  infoLabel: {
    fontSize: 13,
    color: "#6b7280",
    fontWeight: "600",
  },
  infoValue: {
    fontSize: 13,
    color: "#111827",
    fontWeight: "600",
    flex: 1,
    textAlign: "right",
  },
  statsRow: {
    flexDirection: "row",
    gap: 10,
  },
  statBox: {
    flex: 1,
    backgroundColor: "#f0fdfa",
    borderRadius: 12,
    padding: 12,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#ccfbf1",
  },
  statNum: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#0f766e",
  },
  statLabel: {
    fontSize: 11,
    color: "#4b5563",
    marginTop: 2,
    fontWeight: "600",
  },
  shortcutRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 11,
    borderBottomWidth: 1,
    borderBottomColor: "#f3f4f6",
  },
  shortcutLabel: {
    fontSize: 14,
    color: "#111827",
    fontWeight: "600",
  },
  shortcutArrow: {
    fontSize: 15,
    color: "#0f766e",
    fontWeight: "700",
  },
  logoutBtn: {
    marginTop: 18,
    backgroundColor: "#ffffff",
    borderWidth: 1,
    borderColor: "#dc2626",
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: "center",
  },
  logoutBtnText: {
    color: "#dc2626",
    fontWeight: "700",
    fontSize: 14,
  },
});