import * as pdfjs from "pdfjs-dist";
import workerUrl from "pdfjs-dist/build/pdf.worker.min.mjs?url";

pdfjs.GlobalWorkerOptions.workerSrc = workerUrl;

// Reads the text layer of a PDF in the browser. Scanned books without a text layer return little or nothing.
export async function extractPdfText(file: File, onProgress: (page: number, total: number) => void): Promise<string> {
  const doc = await pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()) }).promise;
  const pages: string[] = [];
  for (let i = 1; i <= doc.numPages; i++) {
    const page = await doc.getPage(i);
    const content = await page.getTextContent();
    let line = "";
    let out = "";
    for (const item of content.items) {
      if (!("str" in item)) continue;
      line += item.str;
      if (item.hasEOL) {
        out += line + "\n";
        line = "";
      }
    }
    pages.push((out + line).trim());
    onProgress(i, doc.numPages);
  }
  return pages.join("\n\n");
}
