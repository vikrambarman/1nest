import { NextResponse } from "next/server";
import { ok, fail } from "@/lib/api-response";
import { hasAdminAccess } from "@/lib/admin-key";
import { handleApiError } from "@/lib/error-handler";
import { FieldType, prisma } from "@1nest/db";

export const dynamic = "force-dynamic";

type RouteContext = {
  params: Promise<{ id: string }>;
};

function toFieldKey(raw: string) {
  return raw
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");
}

export async function POST(request: Request, context: RouteContext) {
  try {
    if (!hasAdminAccess(request)) {
      return NextResponse.json(
        fail("UNAUTHORIZED", "Admin access denied"),
        { status: 401 }
      );
    }

    const { id: serviceId } = await context.params;
    const body = await request.json();

    const label = String(body?.label ?? "").trim();
    const key = toFieldKey(String(body?.key ?? label));
    const typeRaw = String(body?.type ?? "TEXT").trim().toUpperCase();
    const type = Object.values(FieldType).includes(typeRaw as FieldType)
      ? (typeRaw as FieldType)
      : FieldType.TEXT;
    const required = Boolean(body?.required);
    const sortOrder = Number.isFinite(Number(body?.sortOrder))
      ? Number(body.sortOrder)
      : 0;

    if (!label || !key) {
      return NextResponse.json(
        fail("VALIDATION_ERROR", "Field label and key are required"),
        { status: 400 }
      );
    }

    const service = await prisma.service.findUnique({
      where: { id: serviceId },
      select: { id: true },
    });
    if (!service) {
      return NextResponse.json(fail("NOT_FOUND", "Service not found"), {
        status: 404,
      });
    }

    const field = await prisma.serviceField.upsert({
      where: {
        serviceId_key: {
          serviceId,
          key,
        },
      },
      update: {
        label,
        type,
        required,
        sortOrder,
        isActive: true,
      },
      create: {
        serviceId,
        key,
        label,
        type,
        required,
        sortOrder,
        isActive: true,
      },
      select: {
        id: true,
        serviceId: true,
        key: true,
        label: true,
        type: true,
        required: true,
        sortOrder: true,
        isActive: true,
      },
    });

    return NextResponse.json(ok(field, "Service field saved"), { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}