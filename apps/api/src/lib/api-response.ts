import type { ApiError, ApiSuccess } from "@1nest/shared";

export function ok<T>(data: T, message = "OK"): ApiSuccess<T> {
  return {
    success: true,
    data,
    message,
  };
}

export function fail(
  code: string,
  message: string,
  details?: unknown
): ApiError {
  return {
    success: false,
    error: {
      code,
      message,
      details,
    },
  };
}