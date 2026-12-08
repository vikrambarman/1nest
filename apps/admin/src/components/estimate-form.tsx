"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { createEstimateAction } from "@/app/estimates/actions";

type ItemFormState = {
  key: string;
  name: string;
  description: string;
  type: "MATERIAL" | "LABOR" | "SERVICE" | "ADJUSTMENT";
  quantity: string;
  unitPrice: string;
};

type EstimateFormProps = {
  requestId: string;
};

function createEmptyItem(): ItemFormState {
  return {
    key: Math.random().toString(36).slice(2),
    name: "",
    description: "",
    type: "SERVICE",
    quantity: "1",
    unitPrice: "",
  };
}

export function EstimateForm({ requestId }: EstimateFormProps) {
  const router = useRouter();

  const [items, setItems] = useState<ItemFormState[]>([createEmptyItem()]);
  const [discountAmount, setDiscountAmount] = useState("0");
  const [taxRate, setTaxRate] = useState("0");
  const [customerNote, setCustomerNote] = useState("");
  const [adminNote, setAdminNote] = useState("");
  const [validUntil, setValidUntil] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const totals = useMemo(() => {
    const subtotal = items.reduce((sum, item) => {
      const qty = Number(item.quantity || 0);
      const price = Number(item.unitPrice || 0);
      return sum + (Number.isFinite(qty) && Number.isFinite(price) ? qty * price : 0);
    }, 0);
    const discount = Math.max(0, Number(discountAmount || 0));
    const taxable = Math.max(0, subtotal - discount);
    const rate = Math.max(0, Number(taxRate || 0));
    const tax = (taxable * rate) / 100;
    const total = taxable + tax;
    return { subtotal, discount, tax, total };
  }, [items, discountAmount, taxRate]);

  function updateItem(
    key: string,
    field: keyof ItemFormState,
    value: string
  ) {
    setItems((current) =>
      current.map((item) =>
        item.key === key ? { ...item, [field]: value } : item
      )
    );
  }

  function addItem() {
    setItems((current) => [...current, createEmptyItem()]);
  }

  function removeItem(key: string) {
    setItems((current) =>
      current.length > 1 ? current.filter((item) => item.key !== key) : current
    );
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError("");

    const payload = {
      requestId,
      discountAmount: Number(discountAmount || 0),
      taxRate: Number(taxRate || 0),
      customerNote: customerNote.trim() || undefined,
      adminNote: adminNote.trim() || undefined,
      validUntil: validUntil || undefined,
      items: items.map((item) => ({
        name: item.name.trim(),
        description: item.description.trim() || undefined,
        type: item.type,
        quantity: Number(item.quantity || 1),
        unitPrice: Number(item.unitPrice || 0),
      })),
    };

    try {
      const result = await createEstimateAction(payload);
      if (!result.success || !result.id) {
        setError(result.error ?? "Unable to create estimate");
        setLoading(false);
        return;
      }

      router.push(`/estimates/${result.id}`);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to create estimate");
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <section className="rounded-2xl border border-gray-200 p-6">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold">Estimate Items</h2>

          <button
            type="button"
            onClick={addItem}
            className="rounded-xl border border-indigo-600 px-4 py-2 text-sm font-semibold text-indigo-600 hover:bg-indigo-50"
          >
            Add Item
          </button>
        </div>

        <div className="mt-4 space-y-4">
          {items.map((item) => (
            <div
              key={item.key}
              className="rounded-2xl border border-gray-100 p-4"
            >
              <div className="grid gap-4 md:grid-cols-4">
                <div className="md:col-span-2">
                  <label className="mb-1 block text-sm font-medium">
                    Item Name
                  </label>
                  <input
                    value={item.name}
                    onChange={(event) =>
                      updateItem(item.key, "name", event.target.value)
                    }
                    required
                    className="w-full rounded-xl border border-gray-300 px-4 py-3"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-sm font-medium">
                    Type
                  </label>
                  <select
                    value={item.type}
                    onChange={(event) =>
                      updateItem(
                        item.key,
                        "type",
                        event.target.value as ItemFormState["type"]
                      )
                    }
                    className="w-full rounded-xl border border-gray-300 bg-white px-4 py-3"
                  >
                    <option value="SERVICE">Service</option>
                    <option value="MATERIAL">Material</option>
                    <option value="LABOR">Labor</option>
                    <option value="ADJUSTMENT">Adjustment</option>
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-sm font-medium">
                    Quantity
                  </label>
                  <input
                    type="number"
                    min="0.01"
                    step="0.01"
                    value={item.quantity}
                    onChange={(event) =>
                      updateItem(item.key, "quantity", event.target.value)
                    }
                    required
                    className="w-full rounded-xl border border-gray-300 px-4 py-3"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-sm font-medium">
                    Unit Price
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={item.unitPrice}
                    onChange={(event) =>
                      updateItem(item.key, "unitPrice", event.target.value)
                    }
                    required
                    className="w-full rounded-xl border border-gray-300 px-4 py-3"
                  />
                </div>

                <div className="md:col-span-2">
                  <label className="mb-1 block text-sm font-medium">
                    Description
                  </label>
                  <input
                    value={item.description}
                    onChange={(event) =>
                      updateItem(item.key, "description", event.target.value)
                    }
                    className="w-full rounded-xl border border-gray-300 px-4 py-3"
                  />
                </div>

                <div className="flex items-end">
                  <button
                    type="button"
                    disabled={items.length <= 1}
                    onClick={() => removeItem(item.key)}
                    className="rounded-xl border border-red-300 px-4 py-3 text-sm font-semibold text-red-600 hover:bg-red-50 disabled:opacity-40"
                  >
                    Remove
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="rounded-2xl border border-gray-200 p-6">
        <h2 className="text-lg font-semibold">Estimate Settings</h2>

        <div className="mt-4 grid gap-4 md:grid-cols-3">
          <div>
            <label className="mb-1 block text-sm font-medium">
              Discount Amount
            </label>
            <input
              type="number"
              min="0"
              step="0.01"
              value={discountAmount}
              onChange={(event) => setDiscountAmount(event.target.value)}
              className="w-full rounded-xl border border-gray-300 px-4 py-3"
            />
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium">
              Tax Rate %
            </label>
            <input
              type="number"
              min="0"
              max="28"
              step="0.01"
              value={taxRate}
              onChange={(event) => setTaxRate(event.target.value)}
              className="w-full rounded-xl border border-gray-300 px-4 py-3"
            />
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium">
              Valid Until
            </label>
            <input
              type="date"
              value={validUntil}
              onChange={(event) => setValidUntil(event.target.value)}
              className="w-full rounded-xl border border-gray-300 px-4 py-3"
            />
          </div>
        </div>

        <div className="mt-4 grid gap-4 md:grid-cols-2">
          <div>
            <label className="mb-1 block text-sm font-medium">
              Customer Note
            </label>
            <textarea
              rows={3}
              value={customerNote}
              onChange={(event) => setCustomerNote(event.target.value)}
              className="w-full rounded-xl border border-gray-300 px-4 py-3"
            />
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium">
              Internal Admin Note
            </label>
            <textarea
              rows={3}
              value={adminNote}
              onChange={(event) => setAdminNote(event.target.value)}
              className="w-full rounded-xl border border-gray-300 px-4 py-3"
            />
          </div>
        </div>

        <div className="mt-6 rounded-xl bg-gray-50 p-4 text-sm space-y-1">
          <div className="flex justify-between">
            <span className="text-gray-600">Subtotal</span>
            <span className="font-medium">₹{totals.subtotal.toFixed(2)}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-gray-600">Discount</span>
            <span className="font-medium">-₹{totals.discount.toFixed(2)}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-gray-600">Tax ({taxRate || 0}%)</span>
            <span className="font-medium">₹{totals.tax.toFixed(2)}</span>
          </div>
          <div className="flex justify-between border-t border-gray-200 pt-2 text-base font-semibold">
            <span>Estimated Total</span>
            <span>₹{totals.total.toFixed(2)}</span>
          </div>
        </div>
      </section>

      {error ? (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-red-700">
          {error}
        </div>
      ) : null}

      <button
        type="submit"
        disabled={loading}
        className="rounded-xl bg-indigo-600 px-6 py-3 font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
      >
        {loading ? "Creating..." : "Create Estimate"}
      </button>
    </form>
  );
}