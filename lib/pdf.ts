import { existsSync } from "fs";
import { join } from "path";
import PDFDocument from "pdfkit";

const FONT_DIR = join(process.cwd(), "fonts");
const FONT_REGULAR = join(FONT_DIR, "Tinos-Regular.ttf");
const FONT_BOLD = join(FONT_DIR, "Tinos-Bold.ttf");
const FONT_ITALIC = join(FONT_DIR, "Tinos-Italic.ttf");

const A4_WIDTH = 595.28;
const A4_HEIGHT = 841.89;
const MARGIN = 72;
const FONT_SIZE = 12;
const LINE_GAP = 4;

function assertFonts() {
  for (const file of [FONT_REGULAR, FONT_BOLD, FONT_ITALIC]) {
    if (!existsSync(file)) {
      throw new Error(`Missing font file: ${file}`);
    }
  }
}

function sanitizeForFont(text: string): string {
  return text
    .replace(/\r\n/g, "\n")
    .replace(/\r/g, "\n")
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, "");
}

function collectPdfBuffer(doc: PDFKit.PDFDocument): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    doc.on("data", (chunk: Buffer) => chunks.push(chunk));
    doc.on("end", () => resolve(Buffer.concat(chunks)));
    doc.on("error", reject);
  });
}

export async function buildLetterPdf(english: string): Promise<Buffer> {
  const body = sanitizeForFont(english).trim();
  if (!body) {
    throw new Error("Paste English text before downloading a PDF.");
  }

  assertFonts();

  const doc = new PDFDocument({
    size: "A4",
    bufferPages: true,
    margins: {
      top: MARGIN,
      bottom: MARGIN,
      left: MARGIN,
      right: MARGIN,
    },
    info: {
      Title: "Letter",
      Author: "PDF Maker",
    },
  });

  const done = collectPdfBuffer(doc);

  doc.registerFont("Tinos", FONT_REGULAR);
  doc.registerFont("Tinos-Bold", FONT_BOLD);
  doc.registerFont("Tinos-Italic", FONT_ITALIC);
  doc.font("Tinos").fontSize(FONT_SIZE).fillColor("#111111");

  const contentWidth = A4_WIDTH - MARGIN * 2;
  const lines = body.split("\n");

  for (const line of lines) {
    if (line.trim() === "") {
      doc.moveDown(0.7);
      continue;
    }

    doc.text(line, {
      width: contentWidth,
      align: "justify",
      lineGap: LINE_GAP,
      paragraphGap: 0,
    });
  }

  const range = doc.bufferedPageRange();
  for (let i = 0; i < range.count; i++) {
    doc.switchToPage(range.start + i);
    doc.save();
    doc
      .font("Tinos")
      .fontSize(9)
      .fillColor("#666666")
      .text(`Page ${i + 1} of ${range.count}`, MARGIN, A4_HEIGHT - 48, {
        width: contentWidth,
        align: "center",
        lineBreak: false,
      });
    doc.restore();
  }

  doc.end();
  return done;
}
