const API_URL = process.env.EXPO_PUBLIC_API_URL ?? "http://10.0.2.2:4000";

export type PhotoSource = "camera" | "gallery";
export type JobPhotoType = "BEFORE" | "DURING" | "AFTER" | "PROOF";

type ImagePickerModule = typeof import("expo-image-picker");

function getImagePickerModule(): ImagePickerModule | null {
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const mod = require("expo-image-picker") as ImagePickerModule;
    if (
      !mod ||
      typeof mod.launchCameraAsync !== "function" ||
      typeof mod.launchImageLibraryAsync !== "function"
    ) {
      return null;
    }
    return mod;
  } catch {
    return null;
  }
}

export async function pickAndUploadJobPhoto(input: {
  token: string;
  jobId: string;
  type: JobPhotoType;
  source?: PhotoSource;
}) {
  const ImagePicker = getImagePickerModule();
  if (!ImagePicker) {
    throw new Error(
      "Camera and gallery picker require a development Android build (npx expo run:android) and are not supported in Expo Go."
    );
  }

  const source = input.source ?? "camera";
  const mediaTypes =
    ImagePicker.MediaTypeOptions?.Images ?? (["images"] as const);

  const result =
    source === "gallery"
      ? await (async () => {
          const permission =
            await ImagePicker.requestMediaLibraryPermissionsAsync();
          if (!permission.granted) {
            throw new Error("Gallery permission is required");
          }
          return ImagePicker.launchImageLibraryAsync({
            mediaTypes,
            quality: 0.7,
          });
        })()
      : await (async () => {
          const permission = await ImagePicker.requestCameraPermissionsAsync();
          if (!permission.granted) {
            throw new Error("Camera permission is required");
          }
          return ImagePicker.launchCameraAsync({
            mediaTypes,
            quality: 0.7,
          });
        })();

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