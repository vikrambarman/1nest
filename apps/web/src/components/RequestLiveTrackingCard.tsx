"use client";

import { useCallback, useEffect, useState } from "react";

type TrackingData = {
  requestId: string;
  reference: string;
  requestStatus: string;
  trackingFeatureEnabled: boolean;
  job: {
    id: string;
    jobNumber: string;
    status: string;
    scheduledAt: string | null;
    startedAt: string | null;
    arrivedAt: string | null;
    completedAt: string | null;
    worker: {
      id: string;
      name: string | null;
      phone: string;
    } | null;
    liveLocation: {
      lat: number;
      lng: number;
      lastLocationAt: string | null;
      mapUrl: string | null;
    } | null;
  } | null;
};

const ACTIVE_STATUSES = new Set([
  "ASSIGNED",
  "ON_THE_WAY",
  "ARRIVED",
  "IN_PROGRESS",
]);

export function RequestLiveTrackingCard({ requestId }: { requestId: string }) {
  const [tracking, setTracking] = useState<TrackingData | null>(null);
  const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";

  const fetchTracking = useCallback(async () => {
    try {
      const res = await fetch(
        `${apiUrl}/api/v1/customer/requests/${encodeURIComponent(requestId)}/tracking`,
        { credentials: "include", cache: "no-store" }
      );
      if (!res.ok) return;
      const json = await res.json();
      if (json?.success && json.data) {
        setTracking(json.data as TrackingData);
      }
    } catch {
      // Ignore transient polling failure
    }
  }, [apiUrl, requestId]);

  useEffect(() => {
    fetchTracking();
  }, [fetchTracking]);

  useEffect(() => {
    const status = tracking?.job?.status ?? "";
    if (!ACTIVE_STATUSES.has(status)) return;
    const interval = setInterval(fetchTracking, 15000);
    return () => clearInterval(interval);
  }, [tracking?.job?.status, fetchTracking]);

  if (!tracking?.job) return null;

  const { job } = tracking;
  const live = job.liveLocation;

  return (
    <div className="mt-6 rounded-2xl border border-indigo-100 bg-indigo-50/60 p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-indigo-600">
            Assigned Job & Tracking
          </p>
          <p className="mt-0.5 text-base font-bold text-gray-900">
            {job.jobNumber} • {job.status.replaceAll("_", " ")}
          </p>
        </div>
        {job.worker ? (
          <div className="text-right text-sm text-gray-700">
            <p className="font-semibold text-gray-900">
              {job.worker.name || "1nest Partner"}
            </p>
            <p className="text-xs text-gray-600">{job.worker.phone}</p>
          </div>
        ) : null}
      </div>

      {live ? (
        <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 p-4">
          <div className="flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
            <p className="text-sm font-semibold text-emerald-900">
              Partner Live Location Active
            </p>
          </div>
          <p className="mt-1 text-xs text-emerald-800">
            GPS: {live.lat.toFixed(5)}, {live.lng.toFixed(5)}
            {live.lastLocationAt
              ? ` • Updated ${new Date(live.lastLocationAt).toLocaleTimeString()}`
              : ""}
          </p>
          {live.mapUrl ? (
            <a
              href={live.mapUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-3 inline-flex rounded-lg bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
            >
              Open Live Location on Map →
            </a>
          ) : null}
        </div>
      ) : ACTIVE_STATUSES.has(job.status) ? (
        <p className="mt-3 text-xs text-gray-600">
          Live GPS tracking appears automatically when the assigned partner
          enables location sharing en route.
        </p>
      ) : null}
    </div>
  );
}