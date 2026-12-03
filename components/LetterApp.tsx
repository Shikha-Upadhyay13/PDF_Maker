"use client";

import { FormEvent, useMemo, useState } from "react";
import { MAX_LETTER_CHARS } from "@/lib/constants";

type LetterAppProps = {
  initiallyAuthed: boolean;
};

export default function LetterApp({ initiallyAuthed }: LetterAppProps) {
  const [authed, setAuthed] = useState(initiallyAuthed);
  const [password, setPassword] = useState("");
  const [hindi, setHindi] = useState("");
  const [english, setEnglish] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [translating, setTranslating] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [loggingIn, setLoggingIn] = useState(false);

  const step = useMemo(() => {
    if (!english.trim()) return 1;
    return 2;
  }, [english]);

  async function handleLogin(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setLoggingIn(true);
    try {
      const response = await fetch("/api/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(data.error || "Could not sign in.");
      }
      setAuthed(true);
      setPassword("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not sign in.");
    } finally {
      setLoggingIn(false);
    }
  }

  async function handleLogout() {
    setError(null);
    await fetch("/api/logout", { method: "POST" });
    setAuthed(false);
  }

  async function handleTranslate() {
    setError(null);
    setInfo(null);
    setTranslating(true);
    try {
      const response = await fetch("/api/translate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: hindi }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(data.error || "Translation failed.");
      }
      setEnglish(data.english ?? "");
      setInfo("English draft ready. Edit if needed, then download the PDF.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Translation failed.");
    } finally {
      setTranslating(false);
    }
  }

  async function handleDownload() {
    setError(null);
    setInfo(null);
    setDownloading(true);
    try {
      const response = await fetch("/api/pdf", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: english }),
      });

      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        throw new Error(data.error || "Could not create the PDF.");
      }

      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = "letter.pdf";
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      URL.revokeObjectURL(url);
      setInfo("PDF downloaded.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not create the PDF.");
    } finally {
      setDownloading(false);
    }
  }

  if (!authed) {
    return (
      <main className="relative mx-auto flex min-h-screen w-full max-w-lg items-center px-4 py-12">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-x-0 top-10 mx-auto h-64 w-64 rounded-full bg-[radial-gradient(circle,rgba(13,110,110,0.22),transparent_70%)] blur-2xl"
        />
        <form
          onSubmit={handleLogin}
          className="fade-up relative w-full border border-[var(--line)] bg-[var(--sheet)]/90 p-7 backdrop-blur-sm sm:p-9"
          style={{ borderRadius: "var(--radius-lg)", boxShadow: "var(--shadow)" }}
        >
          <p className="brand-mark text-4xl text-[var(--ink)] sm:text-5xl">Patra</p>
          <p className="mt-2 text-sm tracking-[0.2em] text-[var(--muted)] uppercase">
            Letter desk
          </p>
          <h1 className="mt-6 text-2xl leading-snug text-[var(--ink-soft)] sm:text-[1.7rem]">
            Enter the shared password to open the letter desk.
          </h1>
          <label className="mt-8 block text-sm text-[var(--muted)]" htmlFor="password">
            Password
          </label>
          <input
            id="password"
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            className="mt-2 w-full border border-[var(--line)] bg-[var(--panel)] px-4 py-3.5 outline-none transition focus:border-[var(--accent)]"
            style={{ borderRadius: "var(--radius-md)" }}
            autoComplete="current-password"
            required
          />
          {error ? (
            <p
              className="mt-4 px-3 py-2 text-sm text-[var(--danger)]"
              style={{
                borderRadius: "var(--radius-md)",
                background: "var(--danger-soft)",
              }}
            >
              {error}
            </p>
          ) : null}
          <button
            type="submit"
            disabled={loggingIn}
            className="mt-7 w-full bg-[var(--accent)] px-4 py-3.5 text-white transition hover:bg-[var(--accent-deep)]"
            style={{ borderRadius: "var(--radius-md)" }}
          >
            {loggingIn ? "Opening…" : "Open Patra"}
          </button>
        </form>
      </main>
    );
  }

  return (
    <main className="mx-auto min-h-screen w-full max-w-6xl px-4 py-7 sm:px-6 sm:py-10">
      <header className="fade-up flex flex-wrap items-end justify-between gap-5 border-b border-[var(--line)] pb-6">
        <div>
          <p className="brand-mark text-4xl text-[var(--ink)] sm:text-5xl">Patra</p>
          <p className="mt-2 max-w-xl text-[var(--muted)]">
            Paste Hindi, shape the English draft, download a Times-style A4 PDF.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <div className="hidden items-center gap-2 text-sm text-[var(--muted)] sm:flex">
            <span className={step >= 1 ? "text-[var(--accent)]" : ""}>Translate</span>
            <span aria-hidden>→</span>
            <span className={step >= 2 ? "text-[var(--accent)]" : ""}>PDF</span>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="border border-[var(--line)] bg-[var(--sheet)]/80 px-4 py-2 text-sm text-[var(--muted)] transition hover:border-[var(--accent)] hover:text-[var(--ink)]"
            style={{ borderRadius: "var(--radius-md)" }}
          >
            Sign out
          </button>
        </div>
      </header>

      {(error || info) && (
        <div
          className="fade-up mt-5 px-4 py-3 text-sm"
          style={{
            borderRadius: "var(--radius-md)",
            background: error ? "var(--danger-soft)" : "var(--accent-soft)",
            color: error ? "var(--danger)" : "var(--accent-deep)",
          }}
        >
          {error || info}
        </div>
      )}

      <section className="fade-up-delay mt-7 grid gap-5 lg:grid-cols-[1fr_auto_1fr] lg:items-stretch">
        <div
          className="flex min-h-[28rem] flex-col border border-[var(--line)] bg-[var(--sheet)] p-4 sm:p-5"
          style={{ borderRadius: "var(--radius-lg)", boxShadow: "var(--shadow)" }}
        >
          <div className="flex items-end justify-between gap-3">
            <div>
              <h2 className="brand-mark text-2xl text-[var(--ink)]">Hindi</h2>
              <p className="mt-1 text-sm text-[var(--muted)]">Source letter</p>
            </div>
            <span className="text-sm text-[var(--muted)]">
              {hindi.length.toLocaleString()} / {MAX_LETTER_CHARS.toLocaleString()}
            </span>
          </div>
          <textarea
            value={hindi}
            onChange={(event) => setHindi(event.target.value)}
            placeholder="यहाँ हिंदी पत्र चिपकाएँ…"
            className="hindi-field sheet mt-4 min-h-[18rem] flex-1 w-full border border-[var(--line)] px-4 py-4 text-[1.05rem] leading-8 outline-none transition focus:border-[var(--accent)]"
            style={{ borderRadius: "var(--radius-md)" }}
          />
          <button
            type="button"
            onClick={handleTranslate}
            disabled={translating || !hindi.trim()}
            className="mt-4 w-full bg-[var(--accent)] px-4 py-3.5 text-white transition hover:bg-[var(--accent-deep)] sm:w-auto"
            style={{ borderRadius: "var(--radius-md)" }}
          >
            {translating ? (
              <span className="pulse-soft inline-flex items-center gap-2">
                Translating…
              </span>
            ) : (
              "Translate to English"
            )}
          </button>
        </div>

        <div className="hidden items-center justify-center lg:flex">
          <div
            className={`flex h-12 w-12 items-center justify-center border text-lg ${
              translating
                ? "border-[var(--accent)] text-[var(--accent)] pulse-soft"
                : "border-[var(--line)] text-[var(--muted)]"
            }`}
            style={{ borderRadius: "999px", background: "var(--sheet)" }}
            aria-hidden
          >
            →
          </div>
        </div>

        <div
          className="flex min-h-[28rem] flex-col border border-[var(--line)] bg-[var(--sheet)] p-4 sm:p-5"
          style={{ borderRadius: "var(--radius-lg)", boxShadow: "var(--shadow)" }}
        >
          <div className="flex items-end justify-between gap-3">
            <div>
              <h2 className="brand-mark text-2xl text-[var(--ink)]">English</h2>
              <p className="mt-1 text-sm text-[var(--muted)]">
                Editable draft for the PDF
              </p>
            </div>
            {english.trim() ? (
              <span className="text-sm text-[var(--accent)]">Ready</span>
            ) : (
              <span className="text-sm text-[var(--muted)]">Waiting</span>
            )}
          </div>
          <textarea
            value={english}
            onChange={(event) => setEnglish(event.target.value)}
            placeholder="English draft will appear here…"
            className="sheet mt-4 min-h-[18rem] flex-1 w-full border border-[var(--line)] px-4 py-4 text-[1.05rem] leading-8 outline-none transition focus:border-[var(--accent)]"
            style={{ borderRadius: "var(--radius-md)" }}
          />
          <button
            type="button"
            onClick={handleDownload}
            disabled={downloading || !english.trim()}
            className="mt-4 w-full border border-[var(--accent)] bg-[var(--accent-soft)] px-4 py-3.5 text-[var(--accent-deep)] transition hover:bg-[var(--accent)] hover:text-white sm:w-auto"
            style={{ borderRadius: "var(--radius-md)" }}
          >
            {downloading ? (
              <span className="pulse-soft inline-flex items-center gap-2">
                Preparing PDF…
              </span>
            ) : (
              "Download PDF"
            )}
          </button>
        </div>
      </section>
    </main>
  );
}
