import { NextResponse } from "next/server";
import { ok, fail } from "@/lib/api-response";
import { hasAdminAccess } from "@/lib/admin-key";
import { handleApiError } from "@/lib/error-handler";
import { prisma } from "@1nest/db";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
    try {
        if (!hasAdminAccess(request)) {
            return NextResponse.json(
                fail("UNAUTHORIZED", "Admin access denied"),
                { status: 401 }
            );
        }

        const url = new URL(request.url);
        const search = url.searchParams.get("search")?.trim() ?? "";

        const customers = await prisma.user.findMany({
            where: {
                role: "CUSTOMER",
                ...(search
                    ? {
                        OR: [
                            { name: { contains: search, mode: "insensitive" } },
                            { phone: { contains: search, mode: "insensitive" } },
                            { email: { contains: search, mode: "insensitive" } },
                        ],
                    }
                    : {}),
            },
            orderBy: { createdAt: "desc" },
            select: {
                id: true,
                name: true,
                phone: true,
                email: true,
                role: true,
                status: true,
                createdAt: true,
                updatedAt: true,
                _count: {
                    select: {
                        requests: true,
                        payments: true,
                    },
                },
                payments: {
                    orderBy: { createdAt: "desc" },
                    select: {
                        id: true,
                        amount: true,
                        status: true,
                        createdAt: true,
                    },
                },
            },
        });

        return NextResponse.json(ok(customers));
    } catch (error) {
        return handleApiError(error);
    }
}

export async function POST(request: Request) {
    try {
        if (!hasAdminAccess(request)) {
            return NextResponse.json(
                fail("UNAUTHORIZED", "Admin access denied"),
                { status: 401 }
            );
        }

        const body = await request.json();
        const phone = String(body?.phone ?? "").trim();
        const name = typeof body?.name === "string" ? body.name.trim() : null;
        const email = typeof body?.email === "string" ? body.email.trim() : null;

        if (!phone || phone.length < 10) {
            return NextResponse.json(
                fail("VALIDATION_ERROR", "Valid phone number is required"),
                { status: 400 }
            );
        }

        const existing = await prisma.user.findFirst({
            where: { phone },
            select: { id: true },
        });

        if (existing) {
            return NextResponse.json(
                fail("CONFLICT", "Customer with this phone already exists"),
                { status: 409 }
            );
        }

        const created = await prisma.user.create({
            data: {
                phone,
                name: name || null,
                email: email || null,
                role: "CUSTOMER",
            },
            select: {
                id: true,
                name: true,
                phone: true,
                email: true,
                role: true,
                status: true,
                createdAt: true,
                updatedAt: true,
            },
        });

        return NextResponse.json(ok(created, "Customer created"), {
            status: 201,
        });
    } catch (error) {
        return handleApiError(error);
    }
}