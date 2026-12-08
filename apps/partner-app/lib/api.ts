import Constants from "expo-constants";

type ApiErrorShape = {
  code?: string;
  message?: string;
  details?: unknown;
};

type ApiEnvelope<T> = {
  ok?: boolean;
  data?: T;
  error?: ApiErrorShape;
};

function getBaseUrl(): string {
  const extraUrl =
    Constants.expoConfig?.extra?.apiUrl ??
    (Constants.manifest2 as { extra?: { expoClient?: { extra?: { apiUrl?: string } } } } | null)
      ?.extra?.expoClient?.extra?.apiUrl;

  const envUrl = process.env.EXPO_PUBLIC_API_URL;
  const raw = envUrl || extraUrl || "http://localhost:3000";
  return raw.replace(/\/+$/, "");
}

export async function apiRequest<T>(
  path: string,
  options: {
    method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
    token?: string;
    body?: unknown;
  } = {}
): Promise<T> {
  const baseUrl = getBaseUrl();
  const url = `${baseUrl}${path.startsWith("/") ? path : `/${path}`}`;

  const headers: Record<string, string> = {
    Accept: "application/json",
  };

  if (options.body !== undefined) {
    headers["Content-Type"] = "application/json";
  }

  if (options.token) {
    headers.Authorization = `Bearer ${options.token}`;
  }

  const res = await fetch(url, {
    method: options.method ?? "GET",
    headers,
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
  });

  const text = await res.text();
  let json: ApiEnvelope<T> = {};

  if (text) {
    try {
      json = JSON.parse(text) as ApiEnvelope<T>;
    } catch {
      throw new Error(`Invalid server response (${res.status})`);
    }
  }

  if (!res.ok || json.ok === false) {
    const code = json.error?.code ? `[${json.error.code}] ` : "";
    const msg = json.error?.message ?? `Request failed (${res.status})`;
    const details =
      json.error?.details !== undefined
        ? ` — ${JSON.stringify(json.error.details)}`
        : "";
    throw new Error(`${code}${msg}${details}`);
  }

  return (json.data !== undefined ? json.data : (json as unknown as T));
}