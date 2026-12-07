import { NextResponse } from "next/server";
import { z } from "zod";
import { ok } from "@/lib/api-response";
import { handleApiError } from "@/lib/error-handler";
import { requireWorkerContext } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { AppError } from "@/lib/errors";
import { getStorageProvider } from "@/lib/storage";
import { validateJobPhotoFile } from "@/lib/uploads";
import { PhotoType } from "@1nest/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const photoSchema = z.object({
  type: z.enum(["BEFORE", "DURING", "AFTER", "PROOF"]),
  caption: z.string().trim().max(500).optional(),
});

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function POST(request: Request, context: RouteContext) {
  try {
    const { user } = await requireWorkerContext(request);
    const { id: jobId } = await context.params;

    const job = await prisma.job.findFirst({
      where: {
        id: jobId,
        workerId: user.id,
      },
    });

    if (!job) {
      throw new AppError("JOB_NOT_FOUND", 404);
    }

    const formData = await request.formData();

    const file = formData.get("file");
    const type = formData.get("type");
    const caption = formData.get("caption");

    if (!(file instanceof File)) {
      throw new AppError("FILE_REQUIRED", 400);
    }

    const parsed = photoSchema.parse({
      type,
      caption: typeof caption === "string" ? caption : undefined,
    });

    const extension = validateJobPhotoFile(file);

    const buffer = Buffer.from(await file.arrayBuffer());

    const storage = getStorageProvider();

    const storedFile = await storage.saveJobPhoto({
      buffer,
      extension,
      jobId: job.id,
    });

    const photo = await prisma.jobPhoto.create({
      data: {
        jobId: job.id,
        type: parsed.type as PhotoType,
        url: storedFile.url,
        caption: parsed.caption || null,
        uploadedById: user.id,
      },
    });

    return NextResponse.json(ok(photo, "Photo uploaded"), {
      status: 201,
    });
  } catch (error) {
    return handleApiError(error);
  }
}