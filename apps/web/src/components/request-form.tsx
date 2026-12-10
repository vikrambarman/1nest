"use client";

import { useEffect, useState } from "react";
import type { ServiceField } from "@/types/catalog";

type SavedAddressItem = {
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

type RequestFormProps = {
  serviceSlug: string;
  fields: ServiceField[];
  currentUser?: {
    id?: string;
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

  const [addressValue, setAddressValue] = useState("");
  const [latValue, setLatValue] = useState<number | null>(null);
  const [lngValue, setLngValue] = useState<number | null>(null);
  const [selectedSavedAddressId, setSelectedSavedAddressId] = useState("");
  const [savedAddresses, setSavedAddresses] = useState<SavedAddressItem[]>([]);
  const [locating, setLocating] = useState(false);
  const [locationStatus, setLocationStatus] = useState("");
  const [saveNewAddress, setSaveNewAddress] = useState(false);

  const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";
  const whatsappNumber = process.env.NEXT_PUBLIC_WHATSAPP_NUMBER;

  useEffect(() => {
    if (!currentUser) return;
    let active = true;

    fetch(`${apiUrl}/api/v1/customer/addresses`, {
      credentials: "include",
      cache: "no-store",
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => {
        if (!active || !json?.success || !Array.isArray(json.data)) return;
        const list = json.data as SavedAddressItem[];
        setSavedAddresses(list);
        const def = list.find((item) => item.isDefault) ?? list[0];
        if (def && !addressValue) {
          setSelectedSavedAddressId(def.id);
          setAddressValue(
            [def.addressLine, def.landmark, def.city, def.pincode]
              .filter(Boolean)
              .join(", ")
          );
          if (typeof def.lat === "number") setLatValue(def.lat);
          if (typeof def.lng === "number") setLngValue(def.lng);
        }
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, [apiUrl, currentUser]);

  async function handleUseCurrentLocation() {
    if (typeof window === "undefined" || !navigator.geolocation) {
      setLocationStatus("Browser geolocation is not supported on this device.");
      return;
    }

    setLocating(true);
    setLocationStatus("");
    setSelectedSavedAddressId("");

    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const lat = pos.coords.latitude;
        const lng = pos.coords.longitude;
        setLatValue(lat);
        setLngValue(lng);

        try {
          const res = await fetch(
            `${apiUrl}/api/v1/geo/reverse?lat=${encodeURIComponent(
              lat
            )}&lng=${encodeURIComponent(lng)}`,
            { cache: "no-store" }
          );
          const json = await res.json();
          if (json?.success && json.data?.formattedAddress) {
            setAddressValue(String(json.data.formattedAddress));
            setLocationStatus("Current GPS location detected.");
          } else {
            setLocationStatus(`Coordinates captured (${lat.toFixed(5)}, ${lng.toFixed(5)}).`);
          }
        } catch {
          setLocationStatus(`Coordinates captured (${lat.toFixed(5)}, ${lng.toFixed(5)}).`);
        } finally {
          setLocating(false);
        }
      },
      (err) => {
        setLocating(false);
        setLocationStatus(err.message || "Location permission denied.");
      },
      { enableHighAccuracy: true, timeout: 12000, maximumAge: 10000 }
    );
  }

  function handleSelectSavedAddress(addrId: string) {
    setSelectedSavedAddressId(addrId);
    const found = savedAddresses.find((a) => a.id === addrId);
    if (!found) return;
    setAddressValue(
      [found.addressLine, found.landmark, found.city, found.pincode]
        .filter(Boolean)
        .join(", ")
    );
    setLatValue(typeof found.lat === "number" ? found.lat : null);
    setLngValue(typeof found.lng === "number" ? found.lng : null);
    setLocationStatus(`Selected saved address: ${found.label}`);
  }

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

    const finalAddress = addressValue.trim() || String(formData.get("address") ?? "").trim();

    if (currentUser && saveNewAddress && finalAddress) {
      await fetch(`${apiUrl}/api/v1/customer/addresses`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          label: "Saved Location",
          addressLine: finalAddress,
          city: "Ambikapur",
          lat: latValue,
          lng: lngValue,
          isDefault: savedAddresses.length === 0,
        }),
      }).catch(() => {});
    }

    const payload = {
      serviceSlug,
      source: "WEB",
      customer: {
        name: String(formData.get("name") ?? ""),
        phone: currentUser?.phone ?? String(formData.get("phone") ?? ""),
        address: finalAddress || undefined,
        lat: latValue,
        lng: lngValue,
        savedAddressId: selectedSavedAddressId || undefined,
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

      <div className="space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <label className="block text-sm font-medium text-gray-800">
            Address
          </label>
          <button
            type="button"
            onClick={handleUseCurrentLocation}
            disabled={locating}
            className="rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-100 disabled:opacity-60"
          >
            {locating ? "Detecting location..." : "Use My Current Location"}
          </button>
        </div>

        {savedAddresses.length > 0 ? (
          <div>
            <select
              value={selectedSavedAddressId}
              onChange={(e) => handleSelectSavedAddress(e.target.value)}
              className="w-full rounded-xl border border-gray-300 bg-white px-4 py-2.5 text-sm text-gray-800"
            >
              <option value="">Choose from Saved Addresses...</option>
              {savedAddresses.map((addr) => (
                <option key={addr.id} value={addr.id}>
                  {addr.label} — {addr.addressLine} ({addr.city})
                </option>
              ))}
            </select>
          </div>
        ) : null}

        <input
          name="address"
          maxLength={500}
          value={addressValue}
          onChange={(e) => {
            setAddressValue(e.target.value);
            setSelectedSavedAddressId("");
          }}
          className="w-full rounded-xl border border-gray-300 px-4 py-3"
          placeholder="House, street, landmark, Ambikapur"
        />

        {locationStatus ? (
          <p className="text-xs font-medium text-indigo-700">{locationStatus}</p>
        ) : null}

        {currentUser ? (
          <label className="flex items-center gap-2 text-xs text-gray-600">
            <input
              type="checkbox"
              checked={saveNewAddress}
              onChange={(e) => setSaveNewAddress(e.target.checked)}
              className="rounded border-gray-300"
            />
            <span>Save this address to my account</span>
          </label>
        ) : null}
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