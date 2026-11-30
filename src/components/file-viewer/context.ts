import { createContext, useContext } from "react";

export type ViewerKind = "pdf" | "image" | "video" | "audio" | "text" | "web" | "pdfNative" | "other";

export type ViewerFile = {
  url: string;
  name: string;
  // The original file name (e.g. "1.2-resource-clean-sheet.pdf"), used to tell what type of file it is.
  fileName?: string;
  // Pass when known (e.g. a lesson's type); otherwise it is worked out from the name or the file itself.
  kind?: ViewerKind;
  // Called once the file is shown, e.g. to record that a library resource was opened.
  onOpened?: () => void;
};

export type FileViewerApi = { open: (file: ViewerFile) => void };

export const FileViewerContext = createContext<FileViewerApi | null>(null);

export function useFileViewer(): FileViewerApi {
  const ctx = useContext(FileViewerContext);
  if (!ctx) throw new Error("useFileViewer must be used inside FileViewerProvider");
  return ctx;
}
