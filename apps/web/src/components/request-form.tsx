"use client";

import { useState } from "react";
import type { ServiceField } from "@/types/catalog";

type RequestFormProps = {
  serviceSlug: string;
  fields: ServiceField[];
  currentUser?: {
    name: string | null;
    phone: string;
  } | null;
};

type SubmitStatus = "idle" | "submitting" | "success" | "error";

export function RequestForm({
  serviceSlug,
  fields,
  currentUser,
}: RequestFormProps) {
  const [status, setStatus] = useState<SubmitStatus>("idle");
  const [reference, setReference] = useState("");
  const [errorMessage, setErrorMessage] = useState("");

  const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";
  const whatsappNumber = process.env.NEXT_PUBLIC_WHATSAPP_NUMBER;

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setStatus("submitting");
    setErrorMessage("");

    const form = event.currentTarget;
    const formData = new FormData(form);

    const dynamicData: Record<string, string> = {};

    for (const field of fields) {
      const value = formData.get(field.key);
      dynamicData[field.key] = typeof value === "string" ? value : "";
    }

    const payload = {
      serviceSlug,
      source: "WEB",
      customer: {
        name: String(formData.get("name") ?? ""),
        phone: currentUser?.phone ?? String(formData.get("phone") ?? ""),
        address: String(formData.get("address") ?? "") || undefined,
      },
      notes: String(formData.get("notes") ?? "") || undefined,
      formData: dynamicData,
    };

    try {
      const response = await fetch(`${apiUrl}/api/v1/requests`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "include",
        body: JSON.stringify(payload),
      });


      const json = await response.json();

      if (!json.success) {
        throw new Error(json.error?.message ?? "Unable to submit request");
      }

      setReference(json.data.reference);
      setStatus("success");
      form.reset();
    } catch (error) {
      setStatus("error");
      setErrorMessage(
        error instanceof Error ? error.message : "Unable to submit request"
      );
    }
  }

  if (status === "success") {
    const whatsappMessage = encodeURIComponent(
      `Hi 1nest, I submitted a service request. Reference: ${reference}`
    );

    return (
      <div className="rounded-2xl border border-green-200 bg-green-50 p-6">
        <h3 className="text-lg font-semibold text-green-900">
          Request Submitted Successfully
        </h3>

        <p className="mt-2 text-sm text-green-800">
          Your request reference is:{" "}
          <span className="font-semibold">{reference}</span>
        </p>

        <p className="mt-1 text-sm text-green-800">
          Our team will contact you soon.
        </p>

        {whatsappNumber ? (
          <a
            href={`https://wa.me/${whatsappNumber}?text=${whatsappMessage}`}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-4 inline-flex rounded-xl bg-green-600 px-5 py-3 text-sm font-semibold text-white hover:bg-green-700"
          >
            Continue on WhatsApp
          </a>
        ) : null}
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <div className="grid gap-4 md:grid-cols-2">
        <div>
          <label className="mb-1 block text-sm font-medium text-gray-800">
            Your Name *
          </label>
          <input
            name="name"
            required
            minLength={2}
            maxLength={120}
            defaultValue={currentUser?.name ?? ""}
            className="w-full rounded-xl border border-gray-300 px-4 py-3"
            placeholder="Enter your name"
          />
        </div>

        <div>
          <label className="mb-1 block text-sm font-medium text-gray-800">
            Mobile Number *
          </label>
          <input
            name="phone"
            required
            inputMode="numeric"
            defaultValue={currentUser?.phone ?? ""}
            readOnly={Boolean(currentUser)}
            className="w-full rounded-xl border border-gray-300 px-4 py-3 read-only:bg-gray-100"
            placeholder="9876543210"
          />
          {!currentUser ? (
            <p className="mt-1 text-xs text-gray-500">
              Login karne par aapke purane requests automatically link ho jayenge.
            </p>
          ) : null}
        </div>
      </div>

      <div>
        <label className="mb-1 block text-sm font-medium text-gray-800">
          Address
        </label>
        <input
          name="address"
          maxLength={500}
          className="w-full rounded-xl border border-gray-300 px-4 py-3"
          placeholder="House, street, landmark, Ambikapur"
        />
      </div>

      {fields.map((field) => {
        const options = field.config?.options ?? [];

        return (
          <div key={field.id}>
            <label className="mb-1 block text-sm font-medium text-gray-800">
              {field.label}
              {field.required ? " *" : ""}
            </label>

            {field.type === "TEXTAREA" ? (
              <textarea
                name={field.key}
                required={field.required}
                rows={4}
                maxLength={2000}
                className="w-full rounded-xl border border-gray-300 px-4 py-3"
              />
            ) : field.type === "DROPDOWN" ? (
              <select
                name={field.key}
                required={field.required}
                className="w-full rounded-xl border border-gray-300 px-4 py-3"
                defaultValue=""
              >
                <option value="" disabled>
                  Select
                </option>
                {options.map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </select>
            ) : field.type === "YES_NO" ? (
              <select
                name={field.key}
                required={field.required}
                className="w-full rounded-xl border border-gray-300 px-4 py-3"
                defaultValue=""
              >
                <option value="" disabled>
                  Select
                </option>
                <option value="YES">Yes</option>
                <option value="NO">No</option>
              </select>
            ) : (
              <input
                name={field.key}
                required={field.required}
                type={
                  field.type === "NUMBER"
                    ? "number"
                    : field.type === "DATE"
                      ? "date"
                      : field.type === "TIME"
                        ? "time"
                        : field.type === "EMAIL"
                          ? "email"
                          : field.type === "PHONE"
                            ? "tel"
                            : "text"
                }
                min={field.config?.min}
                max={field.config?.max}
                placeholder={field.config?.placeholder}
                className="w-full rounded-xl border border-gray-300 px-4 py-3"
              />
            )}
          </div>
        );
      })}

      <div>
        <label className="mb-1 block text-sm font-medium text-gray-800">
          Additional Notes
        </label>
        <textarea
          name="notes"
          rows={3}
          maxLength={2000}
          className="w-full rounded-xl border border-gray-300 px-4 py-3"
          placeholder="Any extra details..."
        />
      </div>

      {status === "error" ? (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {errorMessage}
        </div>
      ) : null}

      <button
        type="submit"
        disabled={status === "submitting"}
        className="rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-6 py-3 font-semibold text-white hover:opacity-95 disabled:opacity-60"
      >
        {status === "submitting" ? "Submitting..." : "Submit Request"}
      </button>
    </form>
  );
}