import { AppError } from "@/lib/errors";

export const MAX_JOB_PHOTO_SIZE = 5 * 1024 * 1024;

export const ALLOWED_JOB_PHOTO_TYPES: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

export function validateJobPhotoFile(file: File) {
  if (!ALLOWED_JOB_PHOTO_TYPES[file.type]) {
    throw new AppError("INVALID_FILE_TYPE", 400, {
      allowed: Object.keys(ALLOWED_JOB_PHOTO_TYPES),
    });
  }

  if (file.size > MAX_JOB_PHOTO_SIZE) {
    throw new AppError("FILE_TOO_LARGE", 400, {
      maxSize: "5MB",
    });
  }

  return ALLOWED_JOB_PHOTO_TYPES[file.type];
}