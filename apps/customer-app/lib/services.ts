import { apiRequest } from "@/lib/api";

export type ServiceCategoryItem = {
  id: string;
  name: string;
  slug?: string | null;
};

export type ServiceCatalogItem = {
  id: string;
  name: string;
  slug?: string | null;
  description?: string | null;
  basePrice?: string | number | null;
  price?: string | number | null;
  category?: {
    id?: string;
    name?: string | null;
    slug?: string | null;
  } | null;
  categoryId?: string | null;
};

export type CreateServiceRequestInput = {
  serviceId: string;
  serviceSlug?: string | null;
  customerName: string;
  customerPhone: string;
  customerAddress?: string;
  notes?: string;
};

function extractList<T>(raw: unknown, keys: string[]): T[] {
  if (Array.isArray(raw)) return raw as T[];
  if (raw && typeof raw === "object") {
    const obj = raw as Record<string, unknown>;
    for (const key of keys) {
      if (Array.isArray(obj[key])) return obj[key] as T[];
    }
    if (obj.data && typeof obj.data === "object") {
      const dataObj = obj.data as Record<string, unknown>;
      for (const key of keys) {
        if (Array.isArray(dataObj[key])) return dataObj[key] as T[];
      }
      if (Array.isArray(obj.data)) return obj.data as T[];
    }
  }
  return [];
}

export async function fetchCategories(
  token?: string | null
): Promise<ServiceCategoryItem[]> {
  const res = await apiRequest<unknown>("/api/v1/categories", {
    token: token ?? undefined,
  });
  return extractList<ServiceCategoryItem>(res, ["categories", "items"]);
}

export async function fetchServices(params?: {
  token?: string | null;
  category?: string;
  q?: string;
}): Promise<ServiceCatalogItem[]> {
  const search = new URLSearchParams();
  if (params?.category && params.category !== "ALL") {
    search.set("category", params.category);
  }
  if (params?.q && params.q.trim()) {
    search.set("q", params.q.trim());
  }
  const suffix = search.toString() ? `?${search.toString()}` : "";  const res = await apiRequest<unknown>(`/api/v1/services${suffix}`, {
    token: params?.token ?? undefined,
  });
  return extractList<ServiceCatalogItem>(res, ["services", "items"]);
}

export async function createServiceBookingRequest(
  input: CreateServiceRequestInput,
  token?: string | null
): Promise<unknown> {
  return apiRequest<unknown>("/api/v1/requests", {
    method: "POST",
    token: token ?? undefined,
    body: {
      serviceId: input.serviceId,
      serviceSlug: input.serviceSlug ?? undefined,
      customerName: input.customerName,
      customerPhone: input.customerPhone,
      customerAddress: input.customerAddress || undefined,
      notes: input.notes || undefined,
    },
  });
}