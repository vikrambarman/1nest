const API_BASE_URL =
    process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";
const ADMIN_KEY =
    process.env.NEXT_PUBLIC_ADMIN_KEY ?? "dev_admin_key_123";

type ApiEnvelope<T> = {
    success: boolean;
    data: T;
    error?: {
        message?: string;
    };
};

export async function adminOpsRequest<T>(
    path: string,
    options: {
        method?: "GET" | "POST" | "PATCH";
        body?: unknown;
    } = {}
): Promise<T> {
    const response = await fetch(`${API_BASE_URL}${path}`, {
        method: options.method ?? "GET",
        cache: "no-store",
        headers: {
            "Content-Type": "application/json",
            "x-admin-key": ADMIN_KEY,
        },
        body: options.body ? JSON.stringify(options.body) : undefined,
    });

    const json = (await response.json()) as ApiEnvelope<T>;

    if (!response.ok || !json.success) {
        throw new Error(json.error?.message ?? "Admin request failed");
    }

    return json.data;
}

export function getApiAssetUrl(url: string): string {
    if (url.startsWith("http://") || url.startsWith("https://")) {
        return url;
    }
    return `${API_BASE_URL}${url.startsWith("/") ? "" : "/"}${url}`;
}