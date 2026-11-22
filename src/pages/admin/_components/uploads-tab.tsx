import { useQuery } from "convex/react";
import { api } from "@/convex/_generated/api.js";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import { useUploader } from "./uploads/_lib/use-uploader.ts";
import UploadPanel from "./uploads/upload-panel.tsx";
import ProgressBoard from "./uploads/progress-board.tsx";
import HistoryList from "./uploads/history-list.tsx";

export default function UploadsTab() {
  const board = useQuery(api.academics.uploads.board, {});
  const uploader = useUploader(board);
  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-2xl font-semibold">Curriculum uploads</h2>
        <p className="text-sm text-muted-foreground">Upload lesson videos, notes and course resources. Everything is saved as Draft until you publish it.</p>
      </div>
      <UploadPanel uploader={uploader} />
      {board === undefined ? (
        <div className="space-y-3">{Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-40 w-full" />)}</div>
      ) : (
        <>
          <ProgressBoard board={board} />
          <HistoryList history={board.history} />
        </>
      )}
    </div>
  );
}
