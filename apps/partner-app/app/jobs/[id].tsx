import React, { useCallback, useEffect, useState } from "react";
import {
    View,
    Text,
    StyleSheet,
    TouchableOpacity,
    ActivityIndicator,
    Alert,
    ScrollView,
} from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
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
    const { token } = useAuth();

    const [job, setJob] = useState<WorkerJobDetail | null>(null);
    const [loading, setLoading] = useState(true);
    const [updating, setUpdating] = useState(false);

    const loadJob = useCallback(async () => {
        if (!token || !id) return;

        setLoading(true);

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
        }
    }, [id, token]);

    useEffect(() => {
        loadJob();
    }, [loadJob]);

    async function updateStatus(status: string) {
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

    if (loading) {
        return (
            <View style={styles.center}>
                <ActivityIndicator size="large" />
            </View>
        );
    }

    if (!job) {
        return (
            <View style={styles.center}>
                <Text>Job not found</Text>
            </View>
        );
    }

    const actions = statusActions[job.status] ?? [];

    return (
        <ScrollView style={styles.container}>
            <TouchableOpacity onPress={() => router.back()}>
                <Text style={styles.back}>← Back</Text>
            </TouchableOpacity>

            <Text style={styles.title}>{job.jobNumber}</Text>
            <Text style={styles.service}>{job.request.service.name}</Text>
            <Text style={styles.status}>Status: {job.status}</Text>

            <View style={styles.card}>
                <Text style={styles.cardTitle}>Customer</Text>
                <Text>{job.request.customerName}</Text>
                <Text>{job.request.customerPhone}</Text>

                {job.request.customerAddress ? (
                    <Text>{job.request.customerAddress}</Text>
                ) : null}
            </View>

            {job.request.notes ? (
                <View style={styles.card}>
                    <Text style={styles.cardTitle}>Request Notes</Text>
                    <Text>{job.request.notes}</Text>
                </View>
            ) : null}

            {job.notes ? (
                <View style={styles.card}>
                    <Text style={styles.cardTitle}>Job Notes</Text>
                    <Text>{job.notes}</Text>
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
                                onPress={() => updateStatus(action)}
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

                {job.history.map((item) => (
                    <View key={item.id} style={styles.historyItem}>
                        <Text style={styles.historyStatus}>{item.toStatus}</Text>

                        {item.note ? <Text>{item.note}</Text> : null}

                        <Text style={styles.historyDate}>
                            {new Date(item.createdAt).toLocaleString()}
                        </Text>
                    </View>
                ))}
            </View>
        </ScrollView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        padding: 20,
        backgroundColor: "#f9fafb",
    },
    center: {
        flex: 1,
        justifyContent: "center",
        alignItems: "center",
    },
    back: {
        color: "#0f766e",
        marginBottom: 12,
    },
    title: {
        fontSize: 24,
        fontWeight: "bold",
    },
    service: {
        fontSize: 16,
        marginTop: 4,
    },
    status: {
        marginTop: 4,
        color: "#6b7280",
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
        fontWeight: "600",
        marginBottom: 8,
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
        fontWeight: "600",
    },
    historyDate: {
        fontSize: 12,
        color: "#9ca3af",
    },
});