/** Reads the text of a résumé in the browser. The file itself is never uploaded. */
import type { TextItem } from "pdfjs-dist/types/src/display/api";

const MAX_BYTES = 10 * 1024 * 1024;
const MAX_PAGES = 8;
/** The server accepts the same number of characters. */
export const MAX_TEXT = 16_000;

export async function readResume(file: File): Promise<string> {
  if (file.size > MAX_BYTES) throw new Error("Choose a file under 10 MB.");
  const isPdf = /\.pdf$/i.test(file.name);
  const text = isPdf ? await readPdf(file) : await file.text();
  const clean = text.trim().slice(0, MAX_TEXT);
  if (!clean)
    throw new Error("We found no text in that file. Paste your résumé below.");
  return clean;
}

async function readPdf(file: File) {
  // Loaded only when someone picks a PDF, because the reader is large.
  const pdf = await import("pdfjs-dist");
  const worker = await import("pdfjs-dist/build/pdf.worker.min.mjs?url");
  pdf.GlobalWorkerOptions.workerSrc = worker.default;
  const loading = pdf.getDocument({ data: await file.arrayBuffer() });
  try {
    const doc = await loading.promise;
    const pages: string[] = [];
    for (let n = 1; n <= Math.min(doc.numPages, MAX_PAGES); n++) {
      const { items } = await (await doc.getPage(n)).getTextContent();
      const words = items.filter((item): item is TextItem => "str" in item);
      pages.push(words.map((w) => w.str + (w.hasEOL ? "\n" : " ")).join(""));
    }
    return pages.join("\n");
  } catch {
    throw new Error("We couldn't read that PDF. Paste your résumé below.");
  } finally {
    await loading.destroy();
  }
}

/** Skills other people on the site list that also appear in this text, longest first. */
export function findSkills(text: string, known: string[]) {
  const plain = (s: string) =>
    s
      .toLowerCase()
      .replace(/[^\p{L}\p{N}+#]+/gu, " ")
      .trim();
  const words = ` ${plain(text)} `;
  return [...new Set(known)]
    .filter((skill) => plain(skill) && words.includes(` ${plain(skill)} `))
    .sort((a, b) => b.length - a.length)
    .slice(0, 8);
}
