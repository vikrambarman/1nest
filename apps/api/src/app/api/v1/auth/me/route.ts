import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { ok, fail } from "@/lib/api-response";
import { getSessionContext, requireSessionContext } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { AppError } from "@/lib/errors";
import { handleApiError } from "@/lib/error-handler";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const context = await getSessionContext(request);

  if (!context) {
    return NextResponse.json(
      fail("UNAUTHORIZED", "Not authenticated"),
      { status: 401 }
    );
  }

  return NextResponse.json(
    ok({
      user: {
        id: context.user.id,
        phone: context.user.phone,
        name: context.user.name,
        email: context.user.email,
        role: context.user.role,
        status: context.user.status,
      },
    })
  );
}

const updateProfileSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Name must be at least 2 characters")
    .max(120)
    .optional()
    .or(z.literal("")),
  email: z
    .string()
    .trim()
    .email("Enter a valid email address")
    .max(160)
    .optional()
    .or(z.literal("")),
});

export async function PATCH(request: NextRequest) {
  try {
    const { user } = await requireSessionContext(request);
    const body = await request.json();
    const parsed = updateProfileSchema.parse(body);

    const nextName =
      parsed.name !== undefined ? parsed.name.trim() || null : undefined;
    const nextEmail =
      parsed.email !== undefined
        ? parsed.email.trim().toLowerCase() || null
        : undefined;

    if (nextEmail) {
      const existingEmailUser = await prisma.user.findFirst({
        where: {
          email: nextEmail,
          NOT: { id: user.id },
        },
        select: { id: true },
      });

      if (existingEmailUser) {
        throw new AppError("EMAIL_IN_USE", 409, {
          message: "This email is already linked to another account",
        });
      }
    }

    const updatedUser = await prisma.user.update({
      where: { id: user.id },
      data: {
        ...(nextName !== undefined ? { name: nextName } : {}),
        ...(nextEmail !== undefined ? { email: nextEmail } : {}),
      },
      select: {
        id: true,
        phone: true,
        name: true,
        email: true,
        role: true,
        status: true,
      },
    });

    return NextResponse.json(ok({ user: updatedUser }));
  } catch (error) {
    return handleApiError(error);
  }
}