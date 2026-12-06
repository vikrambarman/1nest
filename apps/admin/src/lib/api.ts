const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";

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

  const json = await response.json();

  if (!json.success) {
    throw new Error(json.error?.message ?? "Admin request failed");
  }

  return json.data as T;
}