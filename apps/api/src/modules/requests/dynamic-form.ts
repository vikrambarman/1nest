import { z } from "zod";
import type { ServiceField } from "@1nest/db";

type FieldConfig = {
  options?: string[];
  min?: number;
  max?: number;
  placeholder?: string;
};

function getFieldConfig(field: ServiceField): FieldConfig {
  return (field.config as FieldConfig) ?? {};
}

function createStringSchema(field: ServiceField) {
  let schema = z.string().trim();

  if (field.type === "TEXTAREA") {
    schema = schema.max(2000, `${field.label} must be under 2000 characters`);
  } else {
    schema = schema.max(255, `${field.label} must be under 255 characters`);
  }

  if (field.type === "EMAIL") {
    schema = schema.email(`${field.label} must be a valid email`);
  }

  if (field.type === "PHONE") {
    schema = schema.regex(
      /^[6-9]\d{9}$/,
      `${field.label} must be a valid Indian mobile number`
    );
  }

  return schema;
}

export function buildFormDataSchema(fields: ServiceField[]) {
  const shape: Record<string, z.ZodTypeAny> = {};

  for (const field of fields) {
    const config = getFieldConfig(field);
    let base: z.ZodTypeAny;

    if (field.type === "NUMBER") {
      base = z
        .union([
          z.number(),
          z.string().regex(/^-?\d+(\.\d+)?$/, `${field.label} must be a number`),
        ])
        .transform((value) =>
          typeof value === "number" ? value : Number(value)
        );

      if (typeof config.min === "number") {
        base = base.refine(
          (value) => typeof value === "number" && value >= (config.min as number),
          {
            message: `${field.label} must be at least ${config.min}`,
          }
        );
      }

      if (typeof config.max === "number") {
        base = base.refine(
          (value) => typeof value === "number" && value <= (config.max as number),
          {
            message: `${field.label} must be at most ${config.max}`,
          }
        );
      }
    } else if (field.type === "DROPDOWN") {
      base =
        config.options && config.options.length > 0
          ? z.enum(config.options as [string, ...string[]])
          : z.string();
    } else if (field.type === "YES_NO") {
      base = z.enum(["YES", "NO"]);
    } else {
      base = createStringSchema(field);
    }

    if (field.required) {
      if (
        ["TEXT", "TEXTAREA", "DATE", "TIME", "EMAIL", "PHONE"].includes(
          field.type
        )
      ) {
        base = (base as z.ZodString).min(1, `${field.label} is required`);
      }

      shape[field.key] = base;
    } else {
      shape[field.key] = z.preprocess((value) => {
        if (value === "" || value === null || value === undefined) {
          return undefined;
        }
        return value;
      }, base.optional());
    }
  }

  return z.object(shape);
}