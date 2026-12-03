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
const FOOTER_ROOM = 36;
const FONT_SIZE = 12;
const LINE_GAP = 3;
const BLANK_LINE_HEIGHT = 14;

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
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, "")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function collectPdfBuffer(doc: PDFKit.PDFDocument): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    doc.on("data", (chunk: Buffer) => chunks.push(chunk));
    doc.on("end", () => resolve(Buffer.concat(chunks)));
    doc.on("error", reject);
  });
}

function contentBottom(doc: PDFKit.PDFDocument) {
  return doc.page.height - doc.page.margins.bottom;
}

function writeBlankLine(doc: PDFKit.PDFDocument) {
  const nextY = doc.y + BLANK_LINE_HEIGHT;
  if (nextY > contentBottom(doc)) {
    doc.addPage();
    return;
  }
  doc.y = nextY;
}

function writeFooter(
  doc: PDFKit.PDFDocument,
  pageIndex: number,
  pageCount: number,
  contentWidth: number,
) {
  const previousBottom = doc.page.margins.bottom;
  // Footers sit in the reserved bottom band. Zero the margin so PDFKit
  // does not invent a new blank page when drawing there.
  doc.page.margins.bottom = 0;

  doc
    .font("Tinos")
    .fontSize(9)
    .fillColor("#666666")
    .text(
      `Page ${pageIndex + 1} of ${pageCount}`,
      MARGIN,
      A4_HEIGHT - 40,
      {
        width: contentWidth,
        align: "center",
        lineBreak: false,
      },
    );

  doc.page.margins.bottom = previousBottom;
}

export async function buildLetterPdf(english: string): Promise<Buffer> {
  const body = sanitizeForFont(english);
  if (!body) {
    throw new Error("Paste English text before downloading a PDF.");
  }

  assertFonts();

  const doc = new PDFDocument({
    size: "A4",
    bufferPages: true,
    autoFirstPage: true,
    margins: {
      top: MARGIN,
      bottom: MARGIN + FOOTER_ROOM,
      left: MARGIN,
      right: MARGIN,
    },
    info: {
      Title: "Letter",
      Author: "Patra",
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
      writeBlankLine(doc);
      continue;
    }

    // Short lines (dates, salutations, closings) look better left-aligned.
    // Justify only longer paragraph lines.
    const align = line.trim().length < 48 ? "left" : "justify";

    doc.text(line, {
      width: contentWidth,
      align,
      lineGap: LINE_GAP,
      paragraphGap: 0,
    });
  }

  const range = doc.bufferedPageRange();
  for (let i = 0; i < range.count; i++) {
    doc.switchToPage(range.start + i);
    writeFooter(doc, i, range.count, contentWidth);
  }

  doc.end();
  return done;
}
