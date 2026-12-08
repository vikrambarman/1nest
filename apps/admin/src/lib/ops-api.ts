const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";
const ADMIN_KEY =
  process.env.NEXT_PUBLIC_ADMIN_KEY ?? "";

type ApiEnvelope<T> = {
  success?: boolean;
  ok?: boolean;
  data?: T;
  error?: {
    code?: string;
    message?: string;
  };
};

export async function adminOpsRequest<T>(
  path: string,
  options: {
    method?: "GET" | "POST" | "PATCH" | "PUT" | "DELETE";
    body?: unknown;
  } = {}
): Promise<T> {
  const headers: Record<string, string> = {
    Accept: "application/json",
  };

  if (ADMIN_KEY) {
    headers["x-admin-key"] = ADMIN_KEY;
  }

  if (options.body !== undefined) {
    headers["Content-Type"] = "application/json";
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    method: options.method ?? "GET",
    cache: "no-store",
    headers,
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
  });

  const text = await response.text();
  let json: ApiEnvelope<T> = {};

  if (text) {
    try {
      json = JSON.parse(text) as ApiEnvelope<T>;
    } catch {
      throw new Error(`Invalid server response (${response.status})`);
    }
  }

  const isSuccess = json.success ?? json.ok ?? response.ok;
  if (!response.ok || !isSuccess) {
    throw new Error(
      json.error?.message ?? `Admin request failed (${response.status})`
    );
  }

  return (json.data !== undefined ? json.data : (json as unknown as T));
}

export function getApiAssetUrl(url: string): string {
  if (!url) return "";
  if (url.startsWith("http://") || url.startsWith("https://")) {
    return url;
  }
  return `${API_BASE_URL.replace(/\/+$/, "")}${url.startsWith("/") ? "" : "/"}${url}`;
}