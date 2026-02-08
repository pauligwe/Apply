import * as pdfjsLib from "pdfjs-dist";
import mammoth from "mammoth";

try {
  const workerUrl = new URL("pdfjs-dist/build/pdf.worker.mjs", import.meta.url).href;
  pdfjsLib.GlobalWorkerOptions.workerSrc = workerUrl;
} catch {
  // Worker may be set elsewhere or use default
}

const ACCEPT_PDF = ".pdf";
const ACCEPT_DOCX = ".docx";
const ACCEPT_TXT = ".txt";

export const ACCEPT_UPLOAD = `${ACCEPT_PDF},${ACCEPT_DOCX},${ACCEPT_TXT}`;

export function isAcceptedFile(file: File): boolean {
  const name = file.name.toLowerCase();
  return name.endsWith(".pdf") || name.endsWith(".docx") || name.endsWith(".doc") || name.endsWith(".txt");
}

export async function extractTextFromFile(file: File): Promise<string> {
  const name = file.name.toLowerCase();
  if (name.endsWith(".pdf")) {
    return extractTextFromPdf(file);
  }
  if (name.endsWith(".docx") || name.endsWith(".doc")) {
    return extractTextFromDocx(file);
  }
  if (name.endsWith(".txt")) {
    return extractTextFromTxt(file);
  }
  throw new Error(`Unsupported file type: ${file.name}`);
}

async function extractTextFromPdf(file: File): Promise<string> {
  const arrayBuffer = await file.arrayBuffer();
  try {
    const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
    const numPages = pdf.numPages;
    const parts: string[] = [];
    for (let i = 1; i <= numPages; i++) {
      const page = await pdf.getPage(i);
      const content = await page.getTextContent();
      const text = content.items
        .map((item) => ("str" in item ? item.str : ""))
        .join(" ");
      parts.push(text);
    }
    return parts.join("\n\n").trim();
  } catch (e) {
    throw new Error(`Failed to read PDF: ${e instanceof Error ? e.message : "Unknown error"}`);
  }
}

async function extractTextFromDocx(file: File): Promise<string> {
  const arrayBuffer = await file.arrayBuffer();
  try {
    const result = await mammoth.extractRawText({ arrayBuffer });
    return (result.value || "").trim();
  } catch (e) {
    throw new Error(`Failed to read DOCX: ${e instanceof Error ? e.message : "Unknown error"}`);
  }
}

async function extractTextFromTxt(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve((reader.result as string) || "");
    reader.onerror = () => reject(new Error("Failed to read file"));
    reader.readAsText(file);
  });
}
