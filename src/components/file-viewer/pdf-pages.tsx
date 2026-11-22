import { useEffect, useRef, useState } from "react";
import * as pdfjs from "pdfjs-dist";
import type { PDFDocumentProxy } from "pdfjs-dist";
import workerUrl from "pdfjs-dist/build/pdf.worker.min.mjs?url";
import { Skeleton } from "@/components/ui/skeleton.tsx";

pdfjs.GlobalWorkerOptions.workerSrc = workerUrl;

// Draws one page only when it scrolls near the screen, so long PDFs stay light on phones.
function Page({ doc, number, width }: { doc: PDFDocumentProxy; number: number; width: number }) {
  const holder = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [visible, setVisible] = useState(false);
  const [ratio, setRatio] = useState(1.414);

  useEffect(() => {
    const el = holder.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => { if (e?.isIntersecting) setVisible(true); }, { rootMargin: "800px 0px" });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (!visible || !canvas.current || width <= 0) return;
    let cancelled = false;
    let task: ReturnType<Awaited<ReturnType<PDFDocumentProxy["getPage"]>>["render"]> | null = null;
    const draw = async () => {
      const page = await doc.getPage(number);
      if (cancelled || !canvas.current) return;
      const base = page.getViewport({ scale: 1 });
      setRatio(base.height / base.width);
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const viewport = page.getViewport({ scale: (width / base.width) * dpr });
      const c = canvas.current;
      c.width = Math.floor(viewport.width);
      c.height = Math.floor(viewport.height);
      task = page.render({ canvas: c, viewport });
      await task.promise.catch(() => undefined);
    };
    void draw();
    return () => { cancelled = true; task?.cancel(); };
  }, [visible, doc, number, width]);

  return (
    <div ref={holder} className="mx-auto overflow-hidden rounded-md bg-white shadow-md" style={{ width, height: width * ratio }}>
      <canvas ref={canvas} className="block size-full" aria-label={`Page ${number}`} />
    </div>
  );
}

export default function PdfPages({ url, zoom, onError }: { url: string; zoom: number; onError: () => void }) {
  const box = useRef<HTMLDivElement>(null);
  const [doc, setDoc] = useState<PDFDocumentProxy | null>(null);
  const [boxWidth, setBoxWidth] = useState(0);

  useEffect(() => {
    const task = pdfjs.getDocument({ url });
    task.promise.then(setDoc, onError);
    return () => { void task.destroy(); };
  }, [url, onError]);

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setBoxWidth(e?.contentRect.width ?? 0));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Fit the page to the screen, capped so desktop pages stay a comfortable reading size.
  const width = Math.max(200, Math.min(boxWidth - 16, 900) * zoom);

  return (
    <div ref={box} className="w-full">
      {!doc ? (
        <div className="mx-auto max-w-[900px] space-y-3 p-2">
          <Skeleton className="aspect-[1/1.414] w-full" />
        </div>
      ) : (
        <div className="space-y-3 p-2">
          {Array.from({ length: doc.numPages }, (_, i) => <Page key={i} doc={doc} number={i + 1} width={width} />)}
        </div>
      )}
    </div>
  );
}
