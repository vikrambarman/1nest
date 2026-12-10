import { cookies } from "next/headers";

const API_URL = (
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000"
).replace(/\/+$/, "");

const ADMIN_KEY =
  process.env.ADMIN_API_KEY ?? process.env.NEXT_PUBLIC_ADMIN_KEY;

type ApiEnvelope<T> = {
  success?: boolean;
  ok?: boolean;
  data?: T;
  error?: {
    code?: string;
    message?: string;
  };
  message?: string;
};

export type ServerApiError = Error & {
  status?: number;
  code?: string;
};

export async function adminApiFetch<T>(
  path: string,
  init?: RequestInit
): Promise<T> {
  const cookieStore = await cookies();
  const sessionToken = cookieStore.get("onenest_session")?.value;
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  const targetUrl = `${API_URL}${normalizedPath}`;

  let response: Response;
  try {
    response = await fetch(targetUrl, {
      cache: "no-store",
      ...init,
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
        ...(ADMIN_KEY ? { "x-admin-key": ADMIN_KEY } : {}),
        ...(sessionToken ? { Authorization: `Bearer ${sessionToken}` } : {}),
        ...init?.headers,
      },
    });
  } catch (err) {
    console.error("[adminApiFetch] Network error:", targetUrl, err);
    const netError: ServerApiError = new Error(
      `Network error reaching ${targetUrl}. Verify apps/api is running on port 4000.`
    );
    netError.code = "NETWORK_ERROR";
    throw netError;
  }

  const text = await response.text();
  let json: ApiEnvelope<T> = {};

  if (text) {
    try {
      json = JSON.parse(text) as ApiEnvelope<T>;
    } catch {
      const parseError: ServerApiError = new Error(
        `Invalid server response (${response.status})`
      );
      parseError.status = response.status;
      throw parseError;
    }
  }

  const isSuccess = json.success ?? json.ok ?? response.ok;
  if (!response.ok || !isSuccess) {
    const message =
      json.error?.message ??
      json.message ??
      (response.status === 401
        ? "Unauthorized (401) - Please sign in again"
        : response.status === 403
          ? "Admin access denied (403)"
          : `Admin request failed (${response.status})`);

    const apiError: ServerApiError = new Error(message);
    apiError.status = response.status;
    apiError.code = json.error?.code;
    throw apiError;
  }

  return json.data !== undefined ? json.data : (json as unknown as T);
}