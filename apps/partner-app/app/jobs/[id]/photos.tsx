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
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useAuth } from "@/lib/auth";
import {
  pickAndUploadJobPhoto,
  type JobPhotoType,
  type PhotoSource,
} from "@/lib/uploads";

const PHOTO_TYPES: JobPhotoType[] = ["BEFORE", "DURING", "AFTER", "PROOF"];

export default function JobPhotosScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { token } = useAuth();

  const [uploadingKey, setUploadingKey] = useState<string | null>(null);

  async function upload(type: JobPhotoType, source: PhotoSource) {
    if (!token || !id) return;

    const key = `${type}-${source}`;
    setUploadingKey(key);

    try {
      await pickAndUploadJobPhoto({
        token,
        jobId: id,
        type,
        source,
      });

      Alert.alert("Success", `${type} photo uploaded`);
    } catch (error) {
      Alert.alert(
        "Error",
        error instanceof Error ? error.message : "Unable to upload photo"
      );
    } finally {
      setUploadingKey(null);
    }
  }

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={{
        paddingTop: insets.top + 16,
        paddingBottom: insets.bottom + 32,
      }}
    >
      <TouchableOpacity onPress={() => router.back()}>
        <Text style={styles.back}>← Back</Text>
      </TouchableOpacity>

      <Text style={styles.title}>Job Photos</Text>
      <Text style={styles.subtitle}>
        Capture with camera or choose from gallery for each stage.
      </Text>

      <View style={styles.list}>
        {PHOTO_TYPES.map((type) => {
          const camBusy = uploadingKey === `${type}-camera`;
          const galBusy = uploadingKey === `${type}-gallery`;
          const anyBusy = uploadingKey !== null;

          return (
            <View key={type} style={styles.card}>
              <Text style={styles.cardTitle}>{type} Photo</Text>
              <View style={styles.row}>
                <TouchableOpacity
                  style={[styles.button, anyBusy && styles.disabled]}
                  disabled={anyBusy}
                  onPress={() => upload(type, "camera")}
                >
                  <Text style={styles.buttonText}>
                    {camBusy ? "Uploading..." : "Camera"}
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.secondaryButton, anyBusy && styles.disabled]}
                  disabled={anyBusy}
                  onPress={() => upload(type, "gallery")}
                >
                  <Text style={styles.secondaryButtonText}>
                    {galBusy ? "Uploading..." : "Gallery"}
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          );
        })}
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
  subtitle: {
    marginTop: 4,
    marginBottom: 16,
    fontSize: 13,
    color: "#6b7280",
  },
  list: {
    gap: 12,
  },
  card: {
    backgroundColor: "#ffffff",
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: "#e5e7eb",
  },
  cardTitle: {
    fontSize: 15,
    fontWeight: "700",
    color: "#111827",
    marginBottom: 10,
  },
  row: {
    flexDirection: "row",
    gap: 10,
  },
  button: {
    flex: 1,
    backgroundColor: "#0f766e",
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: "center",
  },
  secondaryButton: {
    flex: 1,
    backgroundColor: "#f0fdfa",
    borderWidth: 1,
    borderColor: "#0f766e",
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: "center",
  },
  disabled: {
    opacity: 0.6,
  },
  buttonText: {
    color: "#ffffff",
    fontWeight: "600",
  },
  secondaryButtonText: {
    color: "#0f766e",
    fontWeight: "600",
  },
});