const API_URL = process.env.EXPO_PUBLIC_API_URL ?? "http://10.0.2.2:4000";

type ApiRequestOptions = {
  method?: "GET" | "POST" | "PATCH";
  body?: unknown;
  token?: string | null;
};

export async function apiRequest<T>(
  path: string,
  options: ApiRequestOptions = {}
): Promise<T> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };

  if (options.token) {
    headers.Authorization = `Bearer ${options.token}`;
  }

  const response = await fetch(`${API_URL}${path}`, {
    method: options.method ?? "GET",
    headers,
    body: options.body ? JSON.stringify(options.body) : undefined,
  });

  const json = await response.json();

  if (!json.success) {
    const detailsText = json.error?.details
      ? ` — ${JSON.stringify(json.error.details)}`
      : "";
    console.error("API Error:", json.error);
    throw new Error(`${json.error?.message ?? "Request failed"}${detailsText}`);
  }

  return json.data as T;
}