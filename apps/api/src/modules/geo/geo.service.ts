import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { AppError } from "@/lib/errors";
import { getMapProvider } from "@/modules/geo/map-provider";
import { JobStatus } from "@1nest/db";

const latSchema = z.coerce.number().min(-90).max(90);
const lngSchema = z.coerce.number().min(-180).max(180);

export const savedAddressSchema = z.object({
  label: z.string().trim().min(1).max(40).default("Home"),
  addressLine: z.string().trim().min(4, "Enter complete address").max(500),
  landmark: z.string().trim().max(160).optional().or(z.literal("")),
  city: z.string().trim().min(2).max(80).default("Ambikapur"),
  pincode: z.string().trim().max(12).optional().or(z.literal("")),
  lat: latSchema.optional().nullable(),
  lng: lngSchema.optional().nullable(),
  isDefault: z.boolean().optional().default(false),
});

export const workerLocationPingSchema = z.object({
  lat: latSchema,
  lng: lngSchema,
  accuracy: z.number().min(0).max(5000).optional(),
  speed: z.number().min(0).max(200).optional(),
  battery: z.number().int().min(0).max(100).optional(),
});

export async function reverseGeocodeCoords(rawLat: unknown, rawLng: unknown) {
  const lat = latSchema.parse(rawLat);
  const lng = lngSchema.parse(rawLng);
  const provider = getMapProvider();
  return provider.reverseGeocode(lat, lng);
}

export async function listCustomerAddresses(userId: string) {
  return prisma.savedAddress.findMany({
    where: { userId },
    orderBy: [{ isDefault: "desc" }, { updatedAt: "desc" }],
  });
}

export async function createCustomerAddress(userId: string, body: unknown) {
  const input = savedAddressSchema.parse(body);

  const count = await prisma.savedAddress.count({ where: { userId } });
  const shouldBeDefault = input.isDefault || count === 0;

  return prisma.$transaction(async (tx) => {
    if (shouldBeDefault) {
      await tx.savedAddress.updateMany({
        where: { userId, isDefault: true },
        data: { isDefault: false },
      });
    }

    return tx.savedAddress.create({
      data: {
        userId,
        label: input.label,
        addressLine: input.addressLine,
        landmark: input.landmark || null,
        city: input.city,
        pincode: input.pincode || null,
        lat: input.lat ?? null,
        lng: input.lng ?? null,
        isDefault: shouldBeDefault,
      },
    });
  });
}

export async function updateCustomerAddress(
  userId: string,
  addressId: string,
  body: unknown
) {
  const existing = await prisma.savedAddress.findFirst({
    where: { id: addressId, userId },
  });

  if (!existing) {
    throw new AppError("ADDRESS_NOT_FOUND", 404);
  }

  const input = savedAddressSchema.partial().parse(body);

  return prisma.$transaction(async (tx) => {
    if (input.isDefault) {
      await tx.savedAddress.updateMany({
        where: { userId, isDefault: true, NOT: { id: addressId } },
        data: { isDefault: false },
      });
    }

    return tx.savedAddress.update({
      where: { id: addressId },
      data: {
        ...(input.label !== undefined ? { label: input.label } : {}),
        ...(input.addressLine !== undefined
          ? { addressLine: input.addressLine }
          : {}),
        ...(input.landmark !== undefined
          ? { landmark: input.landmark || null }
          : {}),
        ...(input.city !== undefined ? { city: input.city } : {}),
        ...(input.pincode !== undefined
          ? { pincode: input.pincode || null }
          : {}),
        ...(input.lat !== undefined ? { lat: input.lat } : {}),
        ...(input.lng !== undefined ? { lng: input.lng } : {}),
        ...(input.isDefault !== undefined
          ? { isDefault: input.isDefault }
          : {}),
      },
    });
  });
}

export async function deleteCustomerAddress(userId: string, addressId: string) {
  const existing = await prisma.savedAddress.findFirst({
    where: { id: addressId, userId },
  });

  if (!existing) {
    throw new AppError("ADDRESS_NOT_FOUND", 404);
  }

  await prisma.savedAddress.delete({ where: { id: addressId } });

  if (existing.isDefault) {
    const nextDefault = await prisma.savedAddress.findFirst({
      where: { userId },
      orderBy: { updatedAt: "desc" },
    });
    if (nextDefault) {
      await prisma.savedAddress.update({
        where: { id: nextDefault.id },
        data: { isDefault: true },
      });
    }
  }

  return { id: addressId };
}

export async function toggleWorkerJobLocationSharing(
  jobId: string,
  workerId: string,
  enabled: boolean
) {
  const job = await prisma.job.findFirst({
    where: { id: jobId, workerId },
  });

  if (!job) {
    throw new AppError("JOB_NOT_FOUND", 404);
  }

  if (
    enabled &&
    (job.status === JobStatus.COMPLETED || job.status === JobStatus.CANCELLED)
  ) {
    throw new AppError("JOB_ALREADY_FINALIZED", 400);
  }

  return prisma.job.update({
    where: { id: jobId },
    data: {
      locationSharingEnabled: enabled,
    },
    select: {
      id: true,
      jobNumber: true,
      status: true,
      locationSharingEnabled: true,
      currentLat: true,
      currentLng: true,
      lastLocationAt: true,
    },
  });
}

export async function recordWorkerJobLocation(
  jobId: string,
  workerId: string,
  body: unknown
) {
  const input = workerLocationPingSchema.parse(body);

  const job = await prisma.job.findFirst({
    where: { id: jobId, workerId },
  });

  if (!job) {
    throw new AppError("JOB_NOT_FOUND", 404);
  }

  if (
    job.status === JobStatus.COMPLETED ||
    job.status === JobStatus.CANCELLED ||
    job.status === JobStatus.UNASSIGNED
  ) {
    throw new AppError("JOB_NOT_ACTIVE_FOR_TRACKING", 400);
  }

  const now = new Date();

  const updated = await prisma.$transaction(async (tx) => {
    await tx.jobLocationUpdate.create({
      data: {
        jobId,
        workerId,
        lat: input.lat,
        lng: input.lng,
        accuracy: input.accuracy ?? null,
        speed: input.speed ?? null,
        battery: input.battery ?? null,
      },
    });

    return tx.job.update({
      where: { id: jobId },
      data: {
        locationSharingEnabled: true,
        currentLat: input.lat,
        currentLng: input.lng,
        lastLocationAt: now,
      },
      select: {
        id: true,
        jobNumber: true,
        status: true,
        locationSharingEnabled: true,
        currentLat: true,
        currentLng: true,
        lastLocationAt: true,
      },
    });
  });

  return updated;
}

export async function isLocationTrackingFeatureEnabled(): Promise<boolean> {
  const flag = await prisma.featureFlag.findUnique({
    where: { key: "FEATURE_LOCATION_TRACKING" },
  });
  if (flag) return flag.enabled;
  return process.env.FEATURE_LOCATION_TRACKING === "true";
}

export async function getCustomerRequestTracking(
  requestId: string,
  userId: string
) {
  const serviceRequest = await prisma.serviceRequest.findFirst({
    where: { id: requestId, userId },
    select: {
      id: true,
      reference: true,
      status: true,
      customerAddress: true,
      customerLat: true,
      customerLng: true,
      jobs: {
        where: { status: { not: JobStatus.CANCELLED } },
        orderBy: { createdAt: "desc" },
        take: 1,
        select: {
          id: true,
          jobNumber: true,
          status: true,
          scheduledAt: true,
          startedAt: true,
          arrivedAt: true,
          completedAt: true,
          locationSharingEnabled: true,
          currentLat: true,
          currentLng: true,
          lastLocationAt: true,
          worker: {
            select: {
              id: true,
              name: true,
              phone: true,
            },
          },
        },
      },
    },
  });

  if (!serviceRequest) {
    throw new AppError("REQUEST_NOT_FOUND", 404);
  }

  const featureEnabled = await isLocationTrackingFeatureEnabled();
  const activeJob = serviceRequest.jobs[0] ?? null;
  const mapProvider = getMapProvider();

  const canShareLiveCoords =
    featureEnabled &&
    Boolean(activeJob) &&
    activeJob.locationSharingEnabled &&
    (activeJob.status === JobStatus.ON_THE_WAY ||
      activeJob.status === JobStatus.ARRIVED ||
      activeJob.status === JobStatus.IN_PROGRESS) &&
    typeof activeJob.currentLat === "number" &&
    typeof activeJob.currentLng === "number";

  const liveMapUrl = canShareLiveCoords
    ? mapProvider.getDirectionsUrl({
        destinationLat: activeJob.currentLat,
        destinationLng: activeJob.currentLng,
      })
    : null;

  return {
    requestId: serviceRequest.id,
    reference: serviceRequest.reference,
    requestStatus: serviceRequest.status,
    trackingFeatureEnabled: featureEnabled,
    destination: {
      address: serviceRequest.customerAddress,
      lat: serviceRequest.customerLat,
      lng: serviceRequest.customerLng,
    },
    job: activeJob
      ? {
          id: activeJob.id,
          jobNumber: activeJob.jobNumber,
          status: activeJob.status,
          scheduledAt: activeJob.scheduledAt,
          startedAt: activeJob.startedAt,
          arrivedAt: activeJob.arrivedAt,
          completedAt: activeJob.completedAt,
          worker: activeJob.worker,
          liveLocation: canShareLiveCoords
            ? {
                lat: activeJob.currentLat,
                lng: activeJob.currentLng,
                lastLocationAt: activeJob.lastLocationAt,
                mapUrl: liveMapUrl,
              }
            : null,
        }
      : null,
  };
}