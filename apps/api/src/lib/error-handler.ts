import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { fail } from "@/lib/api-response";
import { AppError } from "@/lib/errors";

export function handleApiError(error: unknown) {
  if (error instanceof AppError) {
    return NextResponse.json(
      fail(error.code, error.message, error.details),
      { status: error.status }
    );
  }

  if (error instanceof ZodError) {
    return NextResponse.json(
      fail("VALIDATION_ERROR", "Invalid input data", error.flatten()),
      { status: 400 }
    );
  }

  console.error(error);

  return NextResponse.json(
    fail("INTERNAL_ERROR", "Something went wrong"),
    { status: 500 }
  );
}