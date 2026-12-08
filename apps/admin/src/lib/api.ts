const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";

type ApiEnvelope<T> = {
  success?: boolean;
  ok?: boolean;
  data?: T;
  error?: {
    code?: string;
    message?: string;
  };
};

export async function adminApiFetch<T>(
  path: string,
  init?: RequestInit
): Promise<T> {
  const response = await fetch(`${API_URL}${path}`, {
    cache: "no-store",
    ...init,
    headers: {
      "Content-Type": "application/json",
      "x-admin-key": process.env.ADMIN_API_KEY ?? "",
      ...init?.headers,
    },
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