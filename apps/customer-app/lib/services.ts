import { apiRequest } from "@/lib/api";

export type ServiceCategoryItem = {
  id: string;
  name: string;
  slug?: string | null;
};

export type ServiceFieldType =
  | "TEXT"
  | "TEXTAREA"
  | "NUMBER"
  | "DROPDOWN"
  | "YES_NO"
  | "DATE"
  | "TIME"
  | "EMAIL"
  | "PHONE"
  | string;

export type ServiceFieldConfig = {
  options?: string[];
  min?: number;
  max?: number;
  placeholder?: string;
};

export type ServiceDynamicField = {
  id: string;
  key: string;
  label: string;
  type: ServiceFieldType;
  required?: boolean;
  sortOrder?: number;
  config?: ServiceFieldConfig | null;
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
  fields?: ServiceDynamicField[] | null;
};

export type SavedAddressItem = {
  id: string;
  label: string;
  addressLine: string;
  landmark?: string | null;
  city: string;
  pincode?: string | null;
  lat?: number | null;
  lng?: number | null;
  isDefault: boolean;
};

export type ReverseGeocodeResponse = {
  formattedAddress: string;
  city: string | null;
  pincode: string | null;
  landmark: string | null;
  lat: number;
  lng: number;
};

export type CreateServiceRequestInput = {
  serviceId: string;
  serviceSlug?: string | null;
  customerName: string;
  customerPhone: string;
  customerAddress?: string;
  customerLat?: number | null;
  customerLng?: number | null;
  savedAddressId?: string | null;
  notes?: string;
  formData?: Record<string, unknown>;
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

function extractServiceDetail(raw: unknown): ServiceCatalogItem | null {
  if (!raw || typeof raw !== "object") return null;
  const obj = raw as Record<string, unknown>;
  if (obj.service && typeof obj.service === "object") {
    return obj.service as ServiceCatalogItem;
  }
  if (obj.data && typeof obj.data === "object") {
    const dataObj = obj.data as Record<string, unknown>;
    if (dataObj.service && typeof dataObj.service === "object") {
      return dataObj.service as ServiceCatalogItem;
    }
    if ("id" in dataObj || "slug" in dataObj) {
      return dataObj as ServiceCatalogItem;
    }
  }
  if ("id" in obj || "slug" in obj) {
    return obj as ServiceCatalogItem;
  }
  return null;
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
  const suffix = search.toString() ? `?${search.toString()}` : "";
  const res = await apiRequest<unknown>(`/api/v1/services${suffix}`, {
    token: params?.token ?? undefined,
  });
  return extractList<ServiceCatalogItem>(res, ["services", "items"]);
}

export async function fetchServiceBySlug(
  slug: string,
  token?: string | null
): Promise<ServiceCatalogItem | null> {
  const res = await apiRequest<unknown>(
    `/api/v1/services/${encodeURIComponent(slug)}`,
    {
      token: token ?? undefined,
    }
  );
  return extractServiceDetail(res);
}

export async function reverseGeocodeLocation(
  lat: number,
  lng: number,
  token?: string | null
): Promise<ReverseGeocodeResponse> {
  const res = await apiRequest<unknown>(
    `/api/v1/geo/reverse?lat=${encodeURIComponent(lat)}&lng=${encodeURIComponent(lng)}`,
    { token: token ?? undefined }
  );
  const obj =
    res && typeof res === "object" && "data" in res && (res as { data?: unknown }).data
      ? ((res as { data: ReverseGeocodeResponse }).data)
      : (res as ReverseGeocodeResponse);
  return obj;
}

export async function fetchSavedAddresses(
  token: string
): Promise<SavedAddressItem[]> {
  const res = await apiRequest<unknown>("/api/v1/customer/addresses", {
    token,
  });
  return extractList<SavedAddressItem>(res, ["addresses", "items"]);
}

export async function createSavedAddress(
  token: string,
  payload: {
    label: string;
    addressLine: string;
    landmark?: string;
    city?: string;
    pincode?: string;
    lat?: number | null;
    lng?: number | null;
    isDefault?: boolean;
  }
): Promise<SavedAddressItem> {
  const res = await apiRequest<unknown>("/api/v1/customer/addresses", {
    method: "POST",
    token,
    body: payload,
  });
  if (res && typeof res === "object" && "data" in res && (res as { data?: unknown }).data) {
    return (res as { data: SavedAddressItem }).data;
  }
  return res as SavedAddressItem;
}

export async function deleteSavedAddress(
  token: string,
  addressId: string
): Promise<void> {
  await apiRequest<unknown>(
    `/api/v1/customer/addresses/${encodeURIComponent(addressId)}`,
    {
      method: "DELETE",
      token,
    }
  );
}

export async function createServiceBookingRequest(
  input: CreateServiceRequestInput,
  token?: string | null
): Promise<unknown> {
  const slug = (input.serviceSlug || input.serviceId || "").trim();

  return apiRequest<unknown>("/api/v1/requests", {
    method: "POST",
    token: token ?? undefined,
    body: {
      serviceSlug: slug,
      source: "APP",
      customer: {
        name: input.customerName.trim(),
        phone: input.customerPhone.trim(),
        address: input.customerAddress?.trim() || "",
        lat: input.customerLat ?? null,
        lng: input.customerLng ?? null,
        savedAddressId: input.savedAddressId || undefined,
      },
      notes: input.notes?.trim() || "",
      formData: input.formData ?? {},
    },
  });
}

export type CategoryVisualMeta = {
  icon: string;
  accentBg: string;
  accentText: string;
};

export function getCategoryVisualMeta(
  nameOrSlug?: string | null
): CategoryVisualMeta {
  const key = (nameOrSlug ?? "").toLowerCase();

  if (key.includes("clean") || key.includes("home") || key.includes("maid")) {
    return { icon: "✦", accentBg: "#ecfdf5", accentText: "#059669" };
  }
  if (key.includes("electr") || key.includes("ac") || key.includes("repair")) {
    return { icon: "⚡", accentBg: "#fef3c7", accentText: "#d97706" };
  }
  if (key.includes("plumb") || key.includes("water")) {
    return { icon: "💧", accentBg: "#eff6ff", accentText: "#2563eb" };
  }
  if (key.includes("food") || key.includes("tiffin") || key.includes("kitchen")) {
    return { icon: "🍽", accentBg: "#fff1f2", accentText: "#e11d48" };
  }
  if (key.includes("educat") || key.includes("tutor") || key.includes("skill")) {
    return { icon: "🎓", accentBg: "#eef2ff", accentText: "#4f46e5" };
  }
  if (key.includes("health") || key.includes("care") || key.includes("salon")) {
    return { icon: "❋", accentBg: "#fdf4ff", accentText: "#a21caf" };
  }

  return { icon: "◈", accentBg: "#eef2ff", accentText: "#4f46e5" };
}

export function getTrendingServices(
  services: ServiceCatalogItem[],
  limit = 5
): ServiceCatalogItem[] {
  if (!Array.isArray(services) || services.length === 0) return [];

  const scored = [...services].sort((a, b) => {
    const aHasPrice = a.basePrice != null || a.price != null ? 1 : 0;
    const bHasPrice = b.basePrice != null || b.price != null ? 1 : 0;
    if (bHasPrice !== aHasPrice) return bHasPrice - aHasPrice;

    const aFields = Array.isArray(a.fields) ? a.fields.length : 0;
    const bFields = Array.isArray(b.fields) ? b.fields.length : 0;
    return bFields - aFields;
  });

  return scored.slice(0, limit);
}