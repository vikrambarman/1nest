import { cookies } from "next/headers";
import type { AuthUser } from "@/types/auth";

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";

export async function getCurrentUser(): Promise<AuthUser | null> {
  try {
    const cookieStore = await cookies();
    const cookieHeader = cookieStore.toString();

    const response = await fetch(`${API_URL}/api/v1/auth/me`, {
      cache: "no-store",
      headers: {
        cookie: cookieHeader,
      },
    });

    const json = await response.json();

    if (!json.success) {
      return null;
    }

    return json.data.user as AuthUser;
  } catch {
    return null;
  }
}