import { AppError } from "@/lib/errors";
import { toPaise, paiseToDecimalString } from "@/lib/money";
import type { CreateEstimateInput } from "@/modules/estimates/estimate.schema";

export type CalculatedEstimateItem = {
  name: string;
  description?: string;
  type: "MATERIAL" | "LABOR" | "SERVICE" | "ADJUSTMENT";
  quantity: string;
  unitPrice: string;
  amount: string;
  sortOrder: number;
};

export type CalculatedEstimate = {
  items: CalculatedEstimateItem[];
  subtotal: string;
  discountAmount: string;
  taxRate: string;
  taxAmount: string;
  totalAmount: string;
};

export function calculateEstimate(
  input: CreateEstimateInput
): CalculatedEstimate {
  let subtotalPaise = 0;

  const items: CalculatedEstimateItem[] = input.items.map((item, index) => {
    const unitPricePaise = toPaise(item.unitPrice);
    const amountPaise = Math.round(unitPricePaise * item.quantity);

    subtotalPaise += amountPaise;

    return {
      name: item.name,
      description: item.description || undefined,
      type: item.type,
      quantity: item.quantity.toFixed(2),
      unitPrice: paiseToDecimalString(unitPricePaise),
      amount: paiseToDecimalString(amountPaise),
      sortOrder: index + 1,
    };
  });

  if (subtotalPaise < 0) {
    throw new AppError("INVALID_ESTIMATE_TOTAL", 400, {
      message: "Estimate subtotal cannot be negative",
    });
  }

  const discountPaise = toPaise(input.discountAmount);

  if (discountPaise > subtotalPaise) {
    throw new AppError("INVALID_DISCOUNT", 400, {
      message: "Discount cannot be greater than subtotal",
    });
  }

  const taxablePaise = subtotalPaise - discountPaise;
  const taxPaise = Math.round((taxablePaise * input.taxRate) / 100);
  const totalPaise = taxablePaise + taxPaise;

  return {
    items,
    subtotal: paiseToDecimalString(subtotalPaise),
    discountAmount: paiseToDecimalString(discountPaise),
    taxRate: input.taxRate.toFixed(2),
    taxAmount: paiseToDecimalString(taxPaise),
    totalAmount: paiseToDecimalString(totalPaise),
  };
}