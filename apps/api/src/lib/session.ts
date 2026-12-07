import { prisma } from "@/lib/prisma";
import { verifySessionToken } from "@/lib/jwt";
import { AppError } from "@/lib/errors";

export function extractToken(request: Request): string | null {
  const authorization = request.headers.get("authorization");

  if (authorization?.startsWith("Bearer ")) {
    return authorization.slice(7);
  }

  const cookieHeader = request.headers.get("cookie");

  if (!cookieHeader) {
    return null;
  }

  const match = cookieHeader.match(/onenest_session=([^;]+)/);

  return match?.[1] ?? null;
}

export async function getSessionContext(request: Request) {
  const token = extractToken(request);

  if (!token) {
    return null;
  }

  try {
    const payload = await verifySessionToken(token);

    if (!payload.userId || !payload.sessionId) {
      return null;
    }

    const session = await prisma.userSession.findUnique({
      where: { id: payload.sessionId },
      include: { user: true },
    });

    if (!session) {
      return null;
    }

    if (session.revokedAt) {
      return null;
    }

    if (session.expiresAt < new Date()) {
      return null;
    }

    return {
      session,
      user: session.user,
    };
  } catch {
    return null;
  }
}

export async function requireSessionContext(request: Request) {
  const context = await getSessionContext(request);

  if (!context) {
    throw new AppError("UNAUTHORIZED", 401);
  }

  return context;
}


export async function requireWorkerContext(request: Request) {
  const context = await getSessionContext(request);

  if (!context) {
    throw new AppError("UNAUTHORIZED", 401);
  }

  if (
    context.user.role !== "WORKER" &&
    context.user.role !== "ADMIN"
  ) {
    throw new AppError("FORBIDDEN", 403);
  }

  return context;
}