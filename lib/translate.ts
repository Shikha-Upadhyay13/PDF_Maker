import OpenAI from "openai";
import { MAX_LETTER_CHARS } from "@/lib/constants";

export const GROQ_MODEL = "openai/gpt-oss-120b";
export const GROQ_FALLBACK_MODEL = "openai/gpt-oss-20b";
export { MAX_LETTER_CHARS };

const SYSTEM_PROMPT = `You translate Hindi formal letters into natural formal English.

Rules:
- Keep the letter's shape exactly: dates, To/From lines, subject, salutation, numbered points, body paragraphs, closing, and signature block.
- Preserve blank lines and paragraph breaks.
- Be faithful. Do not add facts, explanations, or commentary.
- Do not drop names, dates, reference numbers, amounts, addresses, or titles.
- Use natural formal English, not word-for-word Hindi.
- Transliterate proper nouns consistently.
- Output only the English letter text. No preface, no quotes, no markdown.`;

export class TranslateError extends Error {
  status: number;

  constructor(message: string, status = 500) {
    super(message);
    this.name = "TranslateError";
    this.status = status;
  }
}

function getClient(): OpenAI {
  const apiKey = process.env.GROQ_API_KEY?.trim();
  if (!apiKey) {
    throw new TranslateError(
      "Translation is not set up yet. Add GROQ_API_KEY to enable it.",
      503,
    );
  }

  return new OpenAI({
    apiKey,
    baseURL: "https://api.groq.com/openai/v1",
    timeout: 45_000,
  });
}

function cleanOutput(text: string): string {
  return text
    .replace(/^```(?:\w+)?\s*/u, "")
    .replace(/\s*```$/u, "")
    .replace(/^(?:here is|here's|english translation|translation)\s*:?\s*/iu, "")
    .trim();
}

async function complete(client: OpenAI, model: string, hindi: string) {
  return client.chat.completions.create({
    model,
    temperature: 0.2,
    max_tokens: 2048,
    messages: [
      { role: "system", content: SYSTEM_PROMPT },
      {
        role: "user",
        content: `Translate this Hindi letter into English. Keep the same structure.\n\n${hindi}`,
      },
    ],
  });
}

export async function translateHindiLetter(hindi: string): Promise<string> {
  const text = hindi.trim();
  if (!text) {
    throw new TranslateError("Paste a Hindi letter first.", 400);
  }
  if (text.length > MAX_LETTER_CHARS) {
    throw new TranslateError(
      `This letter is too long. Keep it under ${MAX_LETTER_CHARS.toLocaleString()} characters.`,
      400,
    );
  }

  const client = getClient();

  try {
    let response;
    try {
      response = await complete(client, GROQ_MODEL, text);
    } catch (primaryError) {
      const status =
        typeof primaryError === "object" &&
        primaryError &&
        "status" in primaryError
          ? Number((primaryError as { status?: number }).status)
          : undefined;

      if (status === 404 || status === 400) {
        response = await complete(client, GROQ_FALLBACK_MODEL, text);
      } else {
        throw primaryError;
      }
    }

    const content = response.choices[0]?.message?.content?.trim();
    if (!content) {
      throw new TranslateError("The translator returned an empty draft.", 502);
    }

    return cleanOutput(content);
  } catch (error) {
    if (error instanceof TranslateError) throw error;

    const status =
      typeof error === "object" && error && "status" in error
        ? Number((error as { status?: number }).status)
        : undefined;
    const message =
      typeof error === "object" &&
      error &&
      "message" in error &&
      typeof (error as { message?: unknown }).message === "string"
        ? (error as { message: string }).message
        : "Translation failed.";

    if (status === 401 || status === 403) {
      throw new TranslateError(
        "The Groq API key was rejected. Check GROQ_API_KEY.",
        502,
      );
    }
    if (status === 429) {
      throw new TranslateError(
        "Too many translation requests. Wait a minute and try again.",
        429,
      );
    }
    if (message.toLowerCase().includes("timeout")) {
      throw new TranslateError(
        "Translation took too long. Please try again.",
        504,
      );
    }

    throw new TranslateError(message, 502);
  }
}
