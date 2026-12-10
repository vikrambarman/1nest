import React, { useCallback, useEffect, useRef, useState } from "react";
import {
    View,
    Text,
    StyleSheet,
    TouchableOpacity,
    ActivityIndicator,
    Alert,
    ScrollView,
    RefreshControl,
    Linking,
    Switch,
} from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { requireOptionalNativeModule } from "expo-modules-core";
import { useAuth } from "@/lib/auth";
import { apiRequest } from "@/lib/api";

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

type WorkerJobDetail = {
    id: string;
    jobNumber: string;
    status: string;
    scheduledAt: string | null;
    notes: string | null;
    locationSharingEnabled?: boolean;
    currentLat?: number | null;
    currentLng?: number | null;
    lastLocationAt?: string | null;
    navigationUrl?: string | null;
    request: {
        reference: string;
        customerName: string;
        customerPhone: string;
        customerAddress: string | null;
        customerLat?: number | null;
        customerLng?: number | null;
        notes: string | null;
        formData?: Record<string, unknown> | null;
        service: {
            name: string;
        };
    };
    history: {
        id: string;
        fromStatus: string | null;
        toStatus: string;
        note: string | null;
        createdAt: string;
    }[];
};

const statusActions: Record<string, string[]> = {
    ASSIGNED: ["ON_THE_WAY", "CANCELLED"],
    ON_THE_WAY: ["ARRIVED", "CANCELLED"],
    ARRIVED: ["IN_PROGRESS", "CANCELLED"],
    IN_PROGRESS: ["COMPLETED", "CANCELLED"],
    COMPLETED: [],
    CANCELLED: [],
    UNASSIGNED: [],
};

const TRACKABLE_STATUSES = new Set([
    "ASSIGNED",
    "ON_THE_WAY",
    "ARRIVED",
    "IN_PROGRESS",
]);

export default function JobDetailScreen() {
    const { id } = useLocalSearchParams<{ id: string }>();
    const router = useRouter();
    const insets = useSafeAreaInsets();
    const { token } = useAuth();

    const [job, setJob] = useState<WorkerJobDetail | null>(null);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [updating, setUpdating] = useState(false);

    const [sharingLocation, setSharingLocation] = useState(false);
    const [togglingLocation, setTogglingLocation] = useState(false);
    const [lastPingLabel, setLastPingLabel] = useState<string>("");

    const pingIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

    const loadJob = useCallback(async () => {
        if (!token || !id) {
            setLoading(false);
            setRefreshing(false);
            return;
        }

        try {
            const data = await apiRequest<WorkerJobDetail>(
                `/api/v1/worker/jobs/${id}`,
                { token }
            );
            setJob(data);
            const isTrackable = TRACKABLE_STATUSES.has(data.status);
            const hasNativeLocation = Boolean(getLocationModule());
            setSharingLocation(
                Boolean(data.locationSharingEnabled) && isTrackable && hasNativeLocation
            );
            if (data.lastLocationAt) {
                setLastPingLabel(new Date(data.lastLocationAt).toLocaleTimeString());
            }
        } catch (error) {
            Alert.alert(
                "Error",
                error instanceof Error ? error.message : "Unable to load job"
            );
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    }, [id, token]);

    useEffect(() => {
        loadJob();
    }, [loadJob]);

    const sendLocationPing = useCallback(async () => {
        if (!token || !id) return;
        const Location = getLocationModule();
        if (!Location) {
            setSharingLocation(false);
            return;
        }

        try {
            const pos = await Location.getCurrentPositionAsync({
                accuracy: Location.Accuracy.High,
            });

            await apiRequest(`/api/v1/worker/jobs/${id}/location`, {
                method: "POST",
                token,
                body: {
                    lat: pos.coords.latitude,
                    lng: pos.coords.longitude,
                    accuracy:
                        typeof pos.coords.accuracy === "number"
                            ? pos.coords.accuracy
                            : undefined,
                    speed:
                        typeof pos.coords.speed === "number" && pos.coords.speed >= 0
                            ? pos.coords.speed
                            : undefined,
                },
            });

            setLastPingLabel(new Date().toLocaleTimeString());
        } catch {
            // Silent retry on next interval
        }
    }, [id, token]);

    useEffect(() => {
        if (pingIntervalRef.current) {
            clearInterval(pingIntervalRef.current);
            pingIntervalRef.current = null;
        }

        if (!sharingLocation || !job || !TRACKABLE_STATUSES.has(job.status)) {
            return;
        }

        sendLocationPing();
        pingIntervalRef.current = setInterval(() => {
            sendLocationPing();
        }, 15000);

        return () => {
            if (pingIntervalRef.current) {
                clearInterval(pingIntervalRef.current);
                pingIntervalRef.current = null;
            }
        };
    }, [sharingLocation, job, sendLocationPing]);

    async function handleToggleLocationSharing(nextEnabled: boolean) {
        if (!token || !id || !job) return;

        setTogglingLocation(true);
        try {
            if (nextEnabled) {
                const Location = getLocationModule();
                if (!Location) {
                    Alert.alert(
                        "Dev Build Required",
                        "Live GPS tracking requires a custom Android dev build (npx expo run:android) and is unavailable in Expo Go."
                    );
                    return;
                }

                const { status } = await Location.requestForegroundPermissionsAsync();
                if (status !== "granted") {
                    Alert.alert(
                        "Location Permission Required",
                        "Allow location permission so the customer can see your arrival progress during this active job."
                    );
                    return;
                }
            }

            await apiRequest(`/api/v1/worker/jobs/${id}/location`, {
                method: "PATCH",
                token,
                body: { enabled: nextEnabled },
            });

            setSharingLocation(nextEnabled);
            if (nextEnabled) {
                await sendLocationPing();
            }
        } catch (err) {
            Alert.alert(
                "Location Sharing Error",
                err instanceof Error ? err.message : "Unable to update location sharing"
            );
        } finally {
            setTogglingLocation(false);
        }
    }

    async function handleOpenNavigation() {
        if (!job) return;

        let targetUrl = job.navigationUrl ?? null;

        if (!targetUrl) {
            const { customerLat, customerLng, customerAddress } = job.request;
            if (typeof customerLat === "number" && typeof customerLng === "number") {
                targetUrl = `https://www.google.com/maps/dir/?api=1&destination=${customerLat},${customerLng}&travelmode=driving`;
            } else if (customerAddress?.trim()) {
                targetUrl = `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(
                    customerAddress.trim()
                )}&travelmode=driving`;
            }
        }

        if (!targetUrl) {
            Alert.alert(
                "Location Unavailable",
                "Customer address or GPS coordinates are not available for this job."
            );
            return;
        }

        const supported = await Linking.canOpenURL(targetUrl).catch(() => false);
        if (!supported) {
            Alert.alert("Navigation Error", "Unable to open maps on this device.");
            return;
        }

        await Linking.openURL(targetUrl);
    }

    async function executeStatusUpdate(status: string) {
        if (!token || !id) return;

        setUpdating(true);

        try {
            await apiRequest(`/api/v1/worker/jobs/${id}/status`, {
                method: "POST",
                token,
                body: { status },
            });

            if (status === "COMPLETED" || status === "CANCELLED") {
                setSharingLocation(false);
            }

            await loadJob();
        } catch (error) {
            Alert.alert(
                "Error",
                error instanceof Error ? error.message : "Unable to update status"
            );
        } finally {
            setUpdating(false);
        }
    }

    function handleStatusPress(status: string) {
        if (status === "CANCELLED") {
            Alert.alert(
                "Cancel Job",
                "Are you sure you want to mark this job as cancelled?",
                [
                    { text: "No", style: "cancel" },
                    {
                        text: "Yes, Cancel",
                        style: "destructive",
                        onPress: () => executeStatusUpdate(status),
                    },
                ]
            );
            return;
        }

        executeStatusUpdate(status);
    }

    if (loading) {
        return (
            <View
                style={[
                    styles.center,
                    {
                        paddingTop: insets.top,
                        paddingBottom: insets.bottom,
                    },
                ]}
            >
                <ActivityIndicator size="large" color="#0f766e" />
            </View>
        );
    }

    if (!job) {
        return (
            <View
                style={[
                    styles.center,
                    {
                        paddingTop: insets.top,
                        paddingBottom: insets.bottom,
                    },
                ]}
            >
                <Text>Job not found</Text>
            </View>
        );
    }

    const actions = statusActions[job.status] ?? [];
    const isTrackable = TRACKABLE_STATUSES.has(job.status);
    const hasDestination =
        Boolean(job.navigationUrl) ||
        (typeof job.request.customerLat === "number" &&
            typeof job.request.customerLng === "number") ||
        Boolean(job.request.customerAddress?.trim());

    const formEntries = Object.entries(job.request?.formData ?? {}).filter(
        ([, val]) => val !== undefined && val !== null && String(val).trim() !== ""
    );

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
                        loadJob();
                    }}
                />
            }
        >
            <TouchableOpacity onPress={() => router.back()}>
                <Text style={styles.back}>← Back</Text>
            </TouchableOpacity>

            <Text style={styles.title}>{job.jobNumber}</Text>
            <Text style={styles.service}>{job.request.service.name}</Text>
            <Text style={styles.status}>
                Status: {job.status.replaceAll("_", " ")} • Ref: {job.request.reference}
            </Text>

            <View style={styles.card}>
                <Text style={styles.cardTitle}>Customer & Navigation</Text>
                <Text style={styles.bodyText}>{job.request.customerName}</Text>
                <Text style={styles.bodyText}>{job.request.customerPhone}</Text>
                {job.request.customerAddress ? (
                    <Text style={styles.bodyText}>{job.request.customerAddress}</Text>
                ) : null}

                {hasDestination ? (
                    <TouchableOpacity
                        style={styles.navBtn}
                        onPress={handleOpenNavigation}
                    >
                        <Text style={styles.navBtnText}>Navigate to Customer →</Text>
                    </TouchableOpacity>
                ) : null}
            </View>

            {isTrackable ? (
                <View style={styles.card}>
                    <View style={styles.trackingHeader}>
                        <View style={{ flex: 1, paddingRight: 10 }}>
                            <Text style={styles.cardTitle}>Live Location Sharing</Text>
                            <Text style={styles.trackingSub}>
                                Share live arrival location with the customer while this job is
                                active. Auto-stops on completion.
                            </Text>
                        </View>
                        <Switch
                            value={sharingLocation}
                            disabled={togglingLocation}
                            onValueChange={handleToggleLocationSharing}
                            trackColor={{ false: "#d1d5db", true: "#0f766e" }}
                            thumbColor="#ffffff"
                        />
                    </View>

                    {sharingLocation ? (
                        <View style={styles.liveBadgeRow}>
                            <View style={styles.liveDot} />
                            <Text style={styles.liveText}>
                                Live GPS active
                                {lastPingLabel ? ` • Last ping ${lastPingLabel}` : ""}
                            </Text>
                        </View>
                    ) : null}
                </View>
            ) : null}

            {formEntries.length > 0 ? (
                <View style={styles.card}>
                    <Text style={styles.cardTitle}>Service Details</Text>
                    {formEntries.map(([key, val]) => (
                        <View key={key} style={styles.kvRow}>
                            <Text style={styles.kvKey}>{key}</Text>
                            <Text style={styles.kvVal}>{String(val)}</Text>
                        </View>
                    ))}
                </View>
            ) : null}

            {job.request.notes ? (
                <View style={styles.card}>
                    <Text style={styles.cardTitle}>Request Notes</Text>
                    <Text style={styles.bodyText}>{job.request.notes}</Text>
                </View>
            ) : null}

            {job.notes ? (
                <View style={styles.card}>
                    <Text style={styles.cardTitle}>Job Notes</Text>
                    <Text style={styles.bodyText}>{job.notes}</Text>
                </View>
            ) : null}

            {actions.length > 0 ? (
                <View style={styles.card}>
                    <Text style={styles.cardTitle}>Update Status</Text>

                    <View style={styles.actions}>
                        {actions.map((action) => (
                            <TouchableOpacity
                                key={action}
                                style={[
                                    styles.actionButton,
                                    action === "CANCELLED" && styles.cancelButton,
                                ]}
                                disabled={updating}
                                onPress={() => handleStatusPress(action)}
                            >
                                <Text
                                    style={[
                                        styles.actionText,
                                        action === "CANCELLED" && styles.cancelText,
                                    ]}
                                >
                                    {action.replaceAll("_", " ")}
                                </Text>
                            </TouchableOpacity>
                        ))}
                    </View>
                </View>
            ) : null}

            <View style={styles.card}>
                <Text style={styles.cardTitle}>Work Actions</Text>

                <View style={styles.actions}>
                    <TouchableOpacity
                        style={styles.actionButton}
                        onPress={() => router.push(`/jobs/${job.id}/photos`)}
                    >
                        <Text style={styles.actionText}>Photos</Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                        style={styles.actionButton}
                        onPress={() => router.push(`/jobs/${job.id}/collect-payment`)}
                    >
                        <Text style={styles.actionText}>Collect Payment</Text>
                    </TouchableOpacity>
                </View>
            </View>

            <View style={styles.card}>
                <Text style={styles.cardTitle}>History</Text>

                {job.history.length === 0 ? (
                    <Text style={styles.emptyHistory}>No status updates recorded yet.</Text>
                ) : (
                    job.history.map((item) => (
                        <View key={item.id} style={styles.historyItem}>
                            <Text style={styles.historyStatus}>
                                {item.toStatus.replaceAll("_", " ")}
                            </Text>
                            {item.note ? <Text style={styles.bodyText}>{item.note}</Text> : null}
                            <Text style={styles.historyDate}>
                                {new Date(item.createdAt).toLocaleString()}
                            </Text>
                        </View>
                    ))
                )}
            </View>
        </ScrollView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        paddingHorizontal: 20,
        backgroundColor: "#f9fafb",
    },
    center: {
        flex: 1,
        justifyContent: "center",
        alignItems: "center",
        backgroundColor: "#f9fafb",
    },
    back: {
        color: "#0f766e",
        fontWeight: "600",
        marginBottom: 12,
    },
    title: {
        fontSize: 24,
        fontWeight: "bold",
        color: "#111827",
    },
    service: {
        fontSize: 16,
        fontWeight: "600",
        color: "#111827",
        marginTop: 4,
    },
    status: {
        marginTop: 4,
        color: "#6b7280",
        fontSize: 13,
    },
    card: {
        backgroundColor: "#ffffff",
        borderRadius: 16,
        padding: 16,
        marginTop: 12,
        borderWidth: 1,
        borderColor: "#e5e7eb",
    },
    cardTitle: {
        fontWeight: "700",
        color: "#111827",
        marginBottom: 8,
    },
    bodyText: {
        color: "#374151",
        fontSize: 14,
        marginTop: 2,
    },
    navBtn: {
        marginTop: 12,
        backgroundColor: "#ecfdf5",
        borderWidth: 1,
        borderColor: "#a7f3d0",
        borderRadius: 12,
        paddingVertical: 11,
        alignItems: "center",
    },
    navBtnText: {
        color: "#0f766e",
        fontWeight: "700",
        fontSize: 14,
    },
    trackingHeader: {
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "center",
    },
    trackingSub: {
        fontSize: 12,
        color: "#6b7280",
        lineHeight: 17,
    },
    liveBadgeRow: {
        marginTop: 10,
        paddingTop: 10,
        borderTopWidth: 1,
        borderTopColor: "#f3f4f6",
        flexDirection: "row",
        alignItems: "center",
        gap: 8,
    },
    liveDot: {
        width: 8,
        height: 8,
        borderRadius: 4,
        backgroundColor: "#10b981",
    },
    liveText: {
        fontSize: 12,
        fontWeight: "700",
        color: "#047857",
    },
    kvRow: {
        flexDirection: "row",
        justifyContent: "space-between",
        paddingVertical: 6,
        borderBottomWidth: 1,
        borderBottomColor: "#f3f4f6",
        gap: 12,
    },
    kvKey: {
        fontSize: 13,
        fontWeight: "600",
        color: "#4b5563",
    },
    kvVal: {
        fontSize: 13,
        color: "#111827",
        flex: 1,
        textAlign: "right",
    },
    actions: {
        flexDirection: "row",
        flexWrap: "wrap",
        gap: 10,
    },
    actionButton: {
        backgroundColor: "#0f766e",
        borderRadius: 12,
        paddingHorizontal: 14,
        paddingVertical: 12,
    },
    cancelButton: {
        backgroundColor: "#ffffff",
        borderWidth: 1,
        borderColor: "#dc2626",
    },
    actionText: {
        color: "#ffffff",
        fontWeight: "600",
    },
    cancelText: {
        color: "#dc2626",
    },
    historyItem: {
        marginBottom: 12,
    },
    historyStatus: {
        fontWeight: "700",
        color: "#111827",
    },
    historyDate: {
        fontSize: 12,
        color: "#9ca3af",
        marginTop: 2,
    },
    emptyHistory: {
        fontSize: 13,
        color: "#6b7280",
    },
});