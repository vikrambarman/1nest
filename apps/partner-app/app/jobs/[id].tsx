import React, { useCallback, useEffect, useState } from "react";
import {
    View,
    Text,
    StyleSheet,
    TouchableOpacity,
    ActivityIndicator,
    Alert,
    ScrollView,
    RefreshControl,
} from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useAuth } from "@/lib/auth";
import { apiRequest } from "@/lib/api";

type WorkerJobDetail = {
    id: string;
    jobNumber: string;
    status: string;
    scheduledAt: string | null;
    notes: string | null;
    request: {
        reference: string;
        customerName: string;
        customerPhone: string;
        customerAddress: string | null;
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

export default function JobDetailScreen() {
    const { id } = useLocalSearchParams<{ id: string }>();
    const router = useRouter();
    const insets = useSafeAreaInsets();
    const { token } = useAuth();

    const [job, setJob] = useState<WorkerJobDetail | null>(null);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [updating, setUpdating] = useState(false);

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

    async function executeStatusUpdate(status: string) {
        if (!token || !id) return;

        setUpdating(true);

        try {
            await apiRequest(`/api/v1/worker/jobs/${id}/status`, {
                method: "POST",
                token,
                body: { status },
            });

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
    const formEntries = Object.entries(job.request?.formData ?? {}).filter(
        ([, val]) =>
            val !== undefined && val !== null && String(val).trim() !== ""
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
                <Text style={styles.cardTitle}>Customer</Text>
                <Text style={styles.bodyText}>{job.request.customerName}</Text>
                <Text style={styles.bodyText}>{job.request.customerPhone}</Text>
                {job.request.customerAddress ? (
                    <Text style={styles.bodyText}>{job.request.customerAddress}</Text>
                ) : null}
            </View>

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