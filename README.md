# Letter PDF Maker

Paste a Hindi letter, translate it into English with Groq’s free API, edit the draft, and download a Times-style A4 PDF.

Live app: [https://pdf-maker-bay.vercel.app](https://pdf-maker-bay.vercel.app)

## Setup

1. Install dependencies:

```bash
npm install
```

2. Copy env values:

```bash
cp .env.example .env.local
```

3. Set:

- `SITE_PASSWORD` — shared password for the app (required)
- `GROQ_API_KEY` — free key from [console.groq.com](https://console.groq.com) (optional until you want translation)

4. Run locally:

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Notes

- Without `GROQ_API_KEY`, Translate shows a setup message. You can still paste English into the draft box and download a PDF.
- PDF uses the bundled [Tinos](https://fonts.google.com/specimen/Tinos) font (Times-compatible, free to embed).
- Deploy on Vercel’s free Hobby plan and set the same env vars there.
