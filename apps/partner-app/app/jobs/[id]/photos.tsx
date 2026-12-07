import React, { useState } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Alert,
  ScrollView,
} from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useAuth } from "@/lib/auth";
import { pickAndUploadJobPhoto } from "@/lib/uploads";

export default function JobPhotosScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { token } = useAuth();

  const [uploading, setUploading] = useState<string | null>(null);

  async function upload(type: "BEFORE" | "DURING" | "AFTER" | "PROOF") {
    if (!token || !id) return;

    setUploading(type);

    try {
      await pickAndUploadJobPhoto({
        token,
        jobId: id,
        type,
      });

      Alert.alert("Success", `${type} photo uploaded`);
    } catch (error) {
      Alert.alert(
        "Error",
        error instanceof Error ? error.message : "Unable to upload photo"
      );
    } finally {
      setUploading(null);
    }
  }

  return (
    <ScrollView style={styles.container}>
      <TouchableOpacity onPress={() => router.back()}>
        <Text style={styles.back}>← Back</Text>
      </TouchableOpacity>

      <Text style={styles.title}>Job Photos</Text>

      <View style={styles.actions}>
        {(["BEFORE", "DURING", "AFTER", "PROOF"] as const).map((type) => (
          <TouchableOpacity
            key={type}
            style={styles.button}
            disabled={uploading !== null}
            onPress={() => upload(type)}
          >
            <Text style={styles.buttonText}>
              {uploading === type ? `Uploading ${type}...` : `Upload ${type}`}
            </Text>
          </TouchableOpacity>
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
  back: {
    color: "#0f766e",
    marginBottom: 12,
  },
  title: {
    fontSize: 24,
    fontWeight: "bold",
    marginBottom: 16,
  },
  actions: {
    gap: 12,
  },
  button: {
    backgroundColor: "#0f766e",
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: "center",
  },
  buttonText: {
    color: "#ffffff",
    fontWeight: "600",
  },
});