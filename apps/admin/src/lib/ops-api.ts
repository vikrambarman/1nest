const API_BASE_URL = (
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000"
).replace(/\/+$/, "");

const ADMIN_API_KEY = process.env.NEXT_PUBLIC_ADMIN_KEY;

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

export type AdminApiError = Error & {
  status?: number;
  code?: string;
};

function readCookie(name: string): string | null {
  if (typeof document === "undefined") return null;
  const parts = document.cookie.split("; ");
  for (const part of parts) {
    const eqIndex = part.indexOf("=");
    if (eqIndex === -1) continue;
    const key = part.slice(0, eqIndex);
    if (key === name) {
      return decodeURIComponent(part.slice(eqIndex + 1));
    }
  }
  return null;
}

function clearClientAuthState() {
  if (typeof window === "undefined") return;
  window.localStorage.removeItem("admin_token");
  window.localStorage.removeItem("admin_user");
  if (typeof document !== "undefined") {
    document.cookie = "onenest_session=; Path=/; Max-Age=0; SameSite=Lax";
  }
}

export function getAdminAuthToken(): string | null {
  if (typeof window === "undefined") return null;
  return (
    window.localStorage.getItem("admin_token") ||
    readCookie("onenest_session") ||
    null
  );
}

export async function adminOpsRequest<T>(
  path: string,
  options: {
    method?: "GET" | "POST" | "PATCH" | "PUT" | "DELETE";
    body?: unknown;
  } = {}
): Promise<T> {
  const token = getAdminAuthToken();
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  const targetUrl = `${API_BASE_URL}${normalizedPath}`;

  const headers: Record<string, string> = {
    Accept: "application/json",
  };

  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }

  if (ADMIN_API_KEY) {
    headers["x-admin-key"] = ADMIN_API_KEY;
  }

  if (options.body !== undefined) {
    headers["Content-Type"] = "application/json";
  }

  let response: Response;
  try {
    response = await fetch(targetUrl, {
      method: options.method ?? "GET",
      cache: "no-store",
      credentials: "include",
      headers,
      body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
    });
  } catch (err) {
    const detail = err instanceof Error ? err.message : "Network request failed";
    console.error(
      `[adminOpsRequest] Network error on ${targetUrl}: ${detail}`
    );
    const netError: AdminApiError = new Error(
      `API server (${API_BASE_URL}) se connection nahi ho paya: ${detail}`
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
      const parseError: AdminApiError = new Error(
        `Invalid server response (${response.status})`
      );
      parseError.status = response.status;
      throw parseError;
    }
  }

  const isSuccess = json.success ?? json.ok ?? response.ok;
  if (!response.ok || !isSuccess) {
    if (response.status === 401) {
      clearClientAuthState();
    }

    const message =
      json.error?.message ??
      json.message ??
      (response.status === 401
        ? "Unauthorized (401) - Please sign in again"
        : response.status === 403
          ? "Admin access denied (403)"
          : `Admin request failed (${response.status})`);
    const codeSuffix = json.error?.code ? ` [${json.error.code}]` : "";

    console.error(
      `[adminOpsRequest] Failed (${response.status}${codeSuffix}, hasToken=${Boolean(token)}): ${targetUrl} -> ${message}`
    );

    const apiError: AdminApiError = new Error(message);
    apiError.status = response.status;
    apiError.code = json.error?.code;
    throw apiError;
  }

  return json.data !== undefined ? json.data : (json as unknown as T);
}

export function getApiAssetUrl(url: string): string {
  if (!url) return "";
  if (url.startsWith("http://") || url.startsWith("https://")) {
    return url;
  }
  return `${API_BASE_URL}${url.startsWith("/") ? "" : "/"}${url}`;
}