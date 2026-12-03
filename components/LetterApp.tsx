"use client";

import { FormEvent, useState } from "react";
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
      <main className="mx-auto flex min-h-screen w-full max-w-md items-center px-4 py-10">
        <form
          onSubmit={handleLogin}
          className="w-full rounded-2xl border border-[var(--line)] bg-[var(--panel)] p-6 shadow-[0_20px_50px_rgba(28,25,23,0.08)]"
        >
          <p className="text-sm uppercase tracking-[0.18em] text-[var(--muted)]">
            Letter PDF Maker
          </p>
          <h1 className="mt-3 text-3xl leading-tight text-[var(--ink)]">
            Enter the shared password
          </h1>
          <p className="mt-3 text-[var(--muted)]">
            This keeps the translator private while you use a free API key.
          </p>
          <label className="mt-6 block text-sm text-[var(--muted)]" htmlFor="password">
            Password
          </label>
          <input
            id="password"
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            className="mt-2 w-full rounded-xl border border-[var(--line)] bg-white px-4 py-3 outline-none ring-[var(--accent)] focus:ring-2"
            autoComplete="current-password"
            required
          />
          {error ? (
            <p className="mt-4 rounded-xl bg-[var(--danger-soft)] px-3 py-2 text-sm text-[var(--danger)]">
              {error}
            </p>
          ) : null}
          <button
            type="submit"
            disabled={loggingIn}
            className="mt-6 w-full rounded-xl bg-[var(--accent)] px-4 py-3 text-white transition hover:brightness-110"
          >
            {loggingIn ? "Checking…" : "Open app"}
          </button>
        </form>
      </main>
    );
  }

  return (
    <main className="mx-auto min-h-screen w-full max-w-5xl px-4 py-8 sm:py-10">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-sm uppercase tracking-[0.18em] text-[var(--muted)]">
            Letter PDF Maker
          </p>
          <h1 className="mt-2 max-w-2xl text-4xl leading-tight text-[var(--ink)] sm:text-5xl">
            Hindi letter to English PDF
          </h1>
          <p className="mt-3 max-w-2xl text-[var(--muted)]">
            Paste the Hindi letter, translate it, edit the English if needed, then
            download a Times-style A4 PDF.
          </p>
        </div>
        <button
          type="button"
          onClick={handleLogout}
          className="rounded-xl border border-[var(--line)] bg-white/70 px-4 py-2 text-sm text-[var(--muted)]"
        >
          Sign out
        </button>
      </header>

      {(error || info) && (
        <div
          className={`mt-6 rounded-xl px-4 py-3 text-sm ${
            error
              ? "bg-[var(--danger-soft)] text-[var(--danger)]"
              : "bg-[var(--accent-soft)] text-[var(--accent)]"
          }`}
        >
          {error || info}
        </div>
      )}

      <section className="mt-8 grid gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-[var(--line)] bg-[var(--panel)] p-4 sm:p-5">
          <div className="flex items-end justify-between gap-3">
            <div>
              <h2 className="text-xl text-[var(--ink)]">Hindi letter</h2>
              <p className="mt-1 text-sm text-[var(--muted)]">
                Up to {MAX_LETTER_CHARS.toLocaleString()} characters
              </p>
            </div>
            <span className="text-sm text-[var(--muted)]">
              {hindi.length.toLocaleString()}
            </span>
          </div>
          <textarea
            value={hindi}
            onChange={(event) => setHindi(event.target.value)}
            placeholder="यहाँ हिंदी पत्र चिपकाएँ…"
            rows={16}
            className="mt-4 w-full rounded-xl border border-[var(--line)] bg-white px-4 py-3 leading-relaxed outline-none ring-[var(--accent)] focus:ring-2"
          />
          <button
            type="button"
            onClick={handleTranslate}
            disabled={translating || !hindi.trim()}
            className="mt-4 w-full rounded-xl bg-[var(--accent)] px-4 py-3 text-white transition hover:brightness-110 sm:w-auto"
          >
            {translating ? "Translating…" : "Translate to English"}
          </button>
        </div>

        <div className="rounded-2xl border border-[var(--line)] bg-[var(--panel)] p-4 sm:p-5">
          <div>
            <h2 className="text-xl text-[var(--ink)]">English draft</h2>
            <p className="mt-1 text-sm text-[var(--muted)]">
              Edit freely. Download uses this text.
            </p>
          </div>
          <textarea
            value={english}
            onChange={(event) => setEnglish(event.target.value)}
            placeholder="English draft will appear here…"
            rows={16}
            className="mt-4 w-full rounded-xl border border-[var(--line)] bg-white px-4 py-3 leading-relaxed outline-none ring-[var(--accent)] focus:ring-2"
          />
          <button
            type="button"
            onClick={handleDownload}
            disabled={downloading || !english.trim()}
            className="mt-4 w-full rounded-xl border border-[var(--accent)] bg-white px-4 py-3 text-[var(--accent)] transition hover:bg-[var(--accent-soft)] sm:w-auto"
          >
            {downloading ? "Preparing PDF…" : "Download PDF"}
          </button>
        </div>
      </section>
    </main>
  );
}
