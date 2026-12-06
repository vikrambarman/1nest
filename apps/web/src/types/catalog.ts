export type ServiceTier = "TIER1" | "TIER2" | "TIER3";

export interface CategoryService {
  id: string;
  slug: string;
  name: string;
  shortDescription: string | null;
  tier: ServiceTier;
  visitFee: string | null;
}

export interface Category {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  services: CategoryService[];
}

export interface ServiceFieldConfig {
  options?: string[];
  min?: number;
  max?: number;
  placeholder?: string;
}

export interface ServiceField {
  id: string;
  key: string;
  label: string;
  type:
    | "TEXT"
    | "TEXTAREA"
    | "NUMBER"
    | "DATE"
    | "TIME"
    | "DROPDOWN"
    | "YES_NO"
    | "PHONE"
    | "EMAIL";
  required: boolean;
  config: ServiceFieldConfig | null;
}

export interface ServiceDetail {
  id: string;
  slug: string;
  name: string;
  shortDescription: string | null;
  description: string | null;
  tier: ServiceTier;
  visitFee: string | null;
  category: {
    slug: string;
    name: string;
  };
  fields: ServiceField[];
}