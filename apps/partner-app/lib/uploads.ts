import * as ImagePicker from "expo-image-picker";

const API_URL = process.env.EXPO_PUBLIC_API_URL ?? "http://10.0.2.2:4000";

export async function pickAndUploadJobPhoto(input: {
  token: string;
  jobId: string;
  type: "BEFORE" | "DURING" | "AFTER" | "PROOF";
}) {
  const permission = await ImagePicker.requestCameraPermissionsAsync();

  if (!permission.granted) {
    throw new Error("Camera permission is required");
  }

  const result = await ImagePicker.launchCameraAsync({
    mediaTypes: ImagePicker.MediaTypeOptions.Images,
    quality: 0.7,
  });

  if (result.canceled || !result.assets?.length) {
    throw new Error("Photo selection cancelled");
  }

  const asset = result.assets[0];

  const formData = new FormData();

  formData.append("file", {
    uri: asset.uri,
    name: asset.fileName ?? `photo-${Date.now()}.jpg`,
    type: asset.mimeType ?? "image/jpeg",
  } as unknown as Blob);

  formData.append("type", input.type);

  const response = await fetch(
    `${API_URL}/api/v1/worker/jobs/${input.jobId}/photos`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${input.token}`,
      },
      body: formData,
    }
  );

  const json = await response.json();

  if (!json.success) {
    throw new Error(json.error?.message ?? "Unable to upload photo");
  }

  return json.data;
}