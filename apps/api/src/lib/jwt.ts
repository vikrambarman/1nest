import { SignJWT, jwtVerify } from "jose";

function getSecret() {
  const secret = process.env.JWT_SECRET;

  if (!secret) {
    throw new Error("JWT_SECRET is not configured");
  }

  return new TextEncoder().encode(secret);
}

export async function signSessionToken(input: {
  userId: string;
  sessionId: string;
  role: string;
}): Promise<string> {
  return new SignJWT({
    sid: input.sessionId,
    role: input.role,
  })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(input.userId)
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(getSecret());
}

export async function verifySessionToken(token: string): Promise<{
  userId?: string;
  sessionId?: string;
  role?: string;
}> {
  const { payload } = await jwtVerify(token, getSecret());

  return {
    userId: payload.sub,
    sessionId: typeof payload.sid === "string" ? payload.sid : undefined,
    role: typeof payload.role === "string" ? payload.role : undefined,
  };
}