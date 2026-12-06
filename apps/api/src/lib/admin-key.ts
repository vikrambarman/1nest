export function hasAdminAccess(request: Request): boolean {
  const adminKey = process.env.ADMIN_API_KEY;

  if (!adminKey) {
    return false;
  }

  return request.headers.get("x-admin-key") === adminKey;
}