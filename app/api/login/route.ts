import { NextRequest, NextResponse } from "next/server";
import { AUTH_COOKIE, getSitePassword, isValidPassword } from "@/lib/auth";

export async function POST(request: NextRequest) {
  if (!getSitePassword()) {
    return NextResponse.json(
      { error: "SITE_PASSWORD is not configured on the server." },
      { status: 503 },
    );
  }

  let body: { password?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  const password = body.password?.trim() ?? "";
  if (!isValidPassword(password)) {
    return NextResponse.json({ error: "Wrong password." }, { status: 401 });
  }

  const response = NextResponse.json({ ok: true });
  response.cookies.set(AUTH_COOKIE, password, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });
  return response;
}
