"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { adminOpsRequest, getApiAssetUrl } from "@/lib/ops-api";

type JobPhotoItem = {
  id: string;
  type: string;
  url: string;
  caption: string | null;
  createdAt: string;
};

type JobHistoryItem = {
  id: string;
  fromStatus: string | null;
  toStatus: string;
  note: string | null;
  createdAt: string;
};

type JobDetailData = {
  id: string;
  jobNumber: string;
  status: string;
  notes: string | null;
  request: {
    reference: string;
    customerName: string;
    customerPhone: string;
    customerAddress: string | null;
    service?: { name: string } | null;
  };
  worker: {
    name: string | null;
    phone: string;
  } | null;
  history: JobHistoryItem[];
  photos?: JobPhotoItem[];
};

export default function AdminJobDetailPage() {
  const params = useParams<{ id: string }>();
  const jobId = params?.id ?? "";
  const [job, setJob] = useState<JobDetailData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!jobId) return;
    let active = true;
    setLoading(true);
    adminOpsRequest<JobDetailData>(`/api/v1/admin/jobs/${jobId}`)
      .then((data) => {
        if (active) setJob(data);
      })
      .catch((err) => {
        if (active) {
          setError(err instanceof Error ? err.message : "Unable to load job");
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [jobId]);

  const history = Array.isArray(job?.history) ? job.history : [];
  const photos = Array.isArray(job?.photos) ? job.photos : [];

  return (
    <main className="p-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">
          {job ? job.jobNumber : "Job Detail"}
        </h1>
        <Link href="/jobs" className="text-sm text-indigo-600 hover:underline">
          Back to Jobs
        </Link>
      </div>

      {loading ? (
        <p className="mt-6 text-sm text-gray-600">Loading job detail...</p>
      ) : error || !job ? (
        <div className="mt-4 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error || "Job not found"}
        </div>
      ) : (
        <div className="mt-6 space-y-6">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="rounded-xl border border-gray-200 p-4 text-sm space-y-1.5">
              <h2 className="font-semibold text-gray-900">Job & Customer</h2>
              <p>Status: {job.status}</p>
              <p>
                Worker:{" "}
                {job.worker ? `${job.worker.name ?? job.worker.phone}` : "-"}
              </p>
              <p>Reference: {job.request.reference}</p>
              <p>Service: {job.request.service?.name ?? "-"}</p>
              <p>Customer: {job.request.customerName}</p>
              <p>Phone: {job.request.customerPhone}</p>
              <p>Address: {job.request.customerAddress ?? "-"}</p>
              {job.notes ? <p>Notes: {job.notes}</p> : null}
            </div>

            <div className="rounded-xl border border-gray-200 p-4 text-sm space-y-2">
              <h2 className="font-semibold text-gray-900">Status History</h2>
              {history.length === 0 ? (
                <p className="text-gray-600">No status history recorded.</p>
              ) : (
                history.map((item) => (
                  <div
                    key={item.id}
                    className="border-t border-gray-200 pt-2 first:border-t-0 first:pt-0"
                  >
                    <p className="font-medium">
                      {item.fromStatus ? `${item.fromStatus} -> ` : ""}
                      {item.toStatus}
                    </p>
                    {item.note ? (
                      <p className="text-xs text-gray-600">{item.note}</p>
                    ) : null}
                    <p className="text-xs text-gray-500">
                      {new Date(item.createdAt).toLocaleString()}
                    </p>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="rounded-xl border border-gray-200 p-4">
            <h2 className="text-sm font-semibold text-gray-900">Job Photos</h2>
            {photos.length === 0 ? (
              <p className="mt-2 text-sm text-gray-600">
                No photos uploaded for this job.
              </p>
            ) : (
              <div className="mt-4 grid grid-cols-2 gap-4 md:grid-cols-4">
                {photos.map((photo) => (
                  <div
                    key={photo.id}
                    className="rounded-xl border border-gray-200 p-2"
                  >
                    <img
                      src={getApiAssetUrl(photo.url)}
                      alt={photo.type}
                      className="h-36 w-full rounded-lg object-cover"
                    />
                    <p className="mt-2 text-xs font-medium">{photo.type}</p>
                    {photo.caption ? (
                      <p className="text-xs text-gray-600">{photo.caption}</p>
                    ) : null}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </main>
  );
}