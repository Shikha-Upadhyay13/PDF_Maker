import { NextRequest, NextResponse } from "next/server";
import { isAuthenticated, unauthorizedResponse } from "@/lib/auth";
import { TranslateError, translateHindiLetter } from "@/lib/translate";

export const maxDuration = 60;

export async function POST(request: NextRequest) {
  if (!(await isAuthenticated())) {
    return unauthorizedResponse();
  }

  let body: { text?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  try {
    const english = await translateHindiLetter(body.text ?? "");
    return NextResponse.json({ english });
  } catch (error) {
    if (error instanceof TranslateError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.status },
      );
    }
    return NextResponse.json(
      { error: "Translation failed unexpectedly." },
      { status: 500 },
    );
  }
}
