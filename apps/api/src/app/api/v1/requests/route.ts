import { NextResponse } from "next/server";
import { ok } from "@/lib/api-response";
import { handleApiError } from "@/lib/error-handler";
import { getSessionContext } from "@/lib/session";
import { createServiceRequest } from "@/modules/requests/request.service";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const sessionContext = await getSessionContext(request);

    const data = await createServiceRequest(
      body,
      sessionContext?.user
    );

    return NextResponse.json(ok(data, "Request created successfully"), {
      status: 201,
    });
  } catch (error) {
    return handleApiError(error);
  }
}