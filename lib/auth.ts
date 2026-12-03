import { cookies } from "next/headers";

export const AUTH_COOKIE = "letter_auth";

export function getSitePassword(): string | null {
  const password = process.env.SITE_PASSWORD?.trim();
  return password || null;
}

export function isValidPassword(candidate: string): boolean {
  const expected = getSitePassword();
  if (!expected) return false;
  return candidate === expected;
}

export async function isAuthenticated(): Promise<boolean> {
  const expected = getSitePassword();
  if (!expected) return false;
  const jar = await cookies();
  return jar.get(AUTH_COOKIE)?.value === expected;
}

export function unauthorizedResponse(message = "Unauthorized") {
  return Response.json({ error: message }, { status: 401 });
}
