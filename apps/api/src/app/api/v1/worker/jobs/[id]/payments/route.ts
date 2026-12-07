import { NextResponse } from "next/server";
import { ok } from "@/lib/api-response";
import { handleApiError } from "@/lib/error-handler";
import { requireWorkerContext } from "@/lib/session";
import { workerCollectionSchema } from "@/modules/payments/collection.schema";
import { createWorkerCollectionPayment } from "@/modules/payments/payment.service";

export const dynamic = "force-dynamic";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function POST(request: Request, context: RouteContext) {
  try {
    const { user } = await requireWorkerContext(request);
    const { id: jobId } = await context.params;

    const body = await request.json();
    const input = workerCollectionSchema.parse(body);

    const payment = await createWorkerCollectionPayment({
      workerId: user.id,
      jobId,
      amount: input.amount,
      method: input.method,
      note: input.note,
    });

    return NextResponse.json(ok(payment, "Payment collected"), {
      status: 201,
    });
  } catch (error) {
    return handleApiError(error);
  }
}