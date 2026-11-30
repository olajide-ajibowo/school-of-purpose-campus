import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Dialog as DialogPrimitive } from "radix-ui";
import { Download, FileQuestion, X, ZoomIn, ZoomOut } from "lucide-react";
import { Button } from "@/components/ui/button.tsx";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import { FileViewerContext, type ViewerFile, type ViewerKind } from "./context.ts";
import { detectKind } from "./detect-kind.ts";

// The PDF reader is large, so it downloads only the first time someone opens a PDF.
const PdfPages = lazy(() => import("./pdf-pages.tsx"));

const ZOOMS = [0.6, 0.8, 1, 1.25, 1.5, 2];

function TextFile({ url }: { url: string }) {
  const [text, setText] = useState<string | null>(null);
  useEffect(() => {
    const ctrl = new AbortController();
    fetch(url, { signal: ctrl.signal }).then((r) => r.text()).then(setText, () => setText(""));
    return () => ctrl.abort();
  }, [url]);
  if (text === null) return <Skeleton className="mx-auto h-96 w-full max-w-3xl" />;
  return <pre className="mx-auto max-w-3xl whitespace-pre-wrap break-words rounded-xl bg-card p-5 font-sans text-base leading-7 shadow-sm">{text}</pre>;
}

function Fallback({ file }: { file: ViewerFile }) {
  return (
    <div className="mx-auto flex max-w-sm flex-col items-center gap-3 rounded-2xl bg-card p-8 text-center shadow-sm">
      <FileQuestion className="size-10 text-primary" />
      <p className="font-semibold">This file can't be shown here</p>
      <p className="text-sm text-muted-foreground">Download it to open it with an app on your device.</p>
      <Button asChild><a href={file.url} download={file.name}><Download className="size-4" /> Download</a></Button>
    </div>
  );
}

function Body({ file, kind, zoom, onPdfError }: { file: ViewerFile; kind: ViewerKind; zoom: number; onPdfError: () => void }): ReactNode {
  switch (kind) {
    case "pdf":
      return <Suspense fallback={<Skeleton className="mx-auto aspect-[1/1.414] w-full max-w-[900px]" />}><PdfPages url={file.url} zoom={zoom} onError={onPdfError} /></Suspense>;
    case "image":
      return <img src={file.url} alt={file.name} className="mx-auto max-h-full rounded-lg object-contain shadow-md" style={{ width: `${zoom * 100}%`, maxWidth: zoom * 900 }} />;
    case "video":
      return <video src={file.url} controls autoPlay playsInline preload="metadata" className="mx-auto max-h-full w-full max-w-5xl rounded-lg bg-black" />;
    case "audio":
      return <div className="mx-auto max-w-xl rounded-2xl bg-card p-6 shadow-sm"><audio src={file.url} controls autoPlay className="w-full" /></div>;
    case "text":
      return <TextFile url={file.url} />;
    case "web":
      return <iframe src={file.url} title={file.name} className="mx-auto size-full max-w-6xl rounded-lg border bg-white" />;
    case "pdfNative":
      // Backup when the built-in PDF reader cannot load: the browser's own PDF viewer.
      return (
        <div className="mx-auto flex size-full max-w-6xl flex-col gap-2">
          <object data={file.url} type="application/pdf" aria-label={file.name} className="min-h-[70vh] w-full flex-1 rounded-lg border bg-white">
            <Fallback file={file} />
          </object>
        </div>
      );
    case "other":
      return <Fallback file={file} />;
  }
}

export default function FileViewerProvider({ children }: { children: ReactNode }) {
  const [file, setFile] = useState<ViewerFile | null>(null);
  const [kind, setKind] = useState<ViewerKind | null>(null);
  const [zoom, setZoom] = useState(1);
  const pending = useRef<AbortController | null>(null);

  const open = useCallback((f: ViewerFile) => {
    pending.current?.abort();
    const ctrl = new AbortController();
    pending.current = ctrl;
    setZoom(1);
    setFile(f);
    setKind(f.kind ?? null);
    if (!f.kind) void detectKind(f.url, [f.fileName ?? "", f.name], ctrl.signal).then((k) => { if (!ctrl.signal.aborted) setKind(k); });
    f.onOpened?.();
  }, []);
  const close = useCallback(() => { pending.current?.abort(); setFile(null); }, []);
  const api = useMemo(() => ({ open }), [open]);
  const onPdfError = useCallback(() => setKind("pdfNative"), []);
  const zoomIndex = ZOOMS.indexOf(zoom);
  const zoomable = kind === "pdf" || kind === "image";

  return (
    <FileViewerContext.Provider value={api}>
      {children}
      <DialogPrimitive.Root open={file !== null} onOpenChange={(o) => { if (!o) close(); }}>
        <DialogPrimitive.Portal>
          <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm" />
          <DialogPrimitive.Content
            aria-describedby={undefined}
            className="fixed inset-0 z-50 flex flex-col bg-muted outline-none sm:inset-4 sm:overflow-hidden sm:rounded-2xl sm:border sm:shadow-2xl"
          >
            <header className="flex items-center gap-2 border-b bg-background px-3 py-2 pt-[max(0.5rem,env(safe-area-inset-top))] sm:px-4">
              <DialogPrimitive.Title className="min-w-0 flex-1 truncate font-sans text-sm font-semibold sm:text-base">{file?.name}</DialogPrimitive.Title>
              {zoomable && (
                <div className="flex items-center">
                  <Button size="icon" variant="ghost" aria-label="Zoom out" disabled={zoomIndex <= 0} onClick={() => setZoom(ZOOMS[zoomIndex - 1] ?? zoom)}><ZoomOut className="size-4" /></Button>
                  <span className="hidden w-12 text-center text-xs tabular-nums text-muted-foreground sm:inline">{Math.round(zoom * 100)}%</span>
                  <Button size="icon" variant="ghost" aria-label="Zoom in" disabled={zoomIndex >= ZOOMS.length - 1} onClick={() => setZoom(ZOOMS[zoomIndex + 1] ?? zoom)}><ZoomIn className="size-4" /></Button>
                </div>
              )}
              {file && (
                <Button size="icon" variant="ghost" asChild aria-label="Download">
                  <a href={file.url} download={file.fileName ?? file.name}><Download className="size-4" /></a>
                </Button>
              )}
              <DialogPrimitive.Close asChild>
                <Button size="icon" variant="secondary" aria-label="Close"><X className="size-4" /></Button>
              </DialogPrimitive.Close>
            </header>
            <div className="min-h-0 flex-1 overflow-auto overscroll-contain p-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] sm:p-4">
              {file && (kind ? <Body file={file} kind={kind} zoom={zoom} onPdfError={onPdfError} /> : <Skeleton className="mx-auto aspect-[1/1.414] w-full max-w-[900px]" />)}
            </div>
          </DialogPrimitive.Content>
        </DialogPrimitive.Portal>
      </DialogPrimitive.Root>
    </FileViewerContext.Provider>
  );
}
