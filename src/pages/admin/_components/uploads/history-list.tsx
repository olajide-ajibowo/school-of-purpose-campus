import { useMutation } from "convex/react";
import { format } from "date-fns";
import { History, Undo2 } from "lucide-react";
import { api } from "@/convex/_generated/api.js";
import type { Id } from "@/convex/_generated/dataModel.d.ts";
import { Button } from "@/components/ui/button.tsx";
import { Badge } from "@/components/ui/badge.tsx";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card.tsx";
import { useAction } from "@/hooks/use-action.ts";
import { KIND_LABEL } from "@/convex/lib/uploadNames.ts";
import { formatSize, type Board } from "./_lib/use-uploader.ts";

export default function HistoryList({ history }: { history: Board["history"] }) {
  const undo = useMutation(api.academics.uploads.undo);
  const { run, pending } = useAction((versionId: Id<"uploadVersions">) => undo({ versionId }), "Change undone");
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-lg"><History className="size-5" /> Version history</CardTitle>
      </CardHeader>
      <CardContent>
        {history.length === 0 ? (
          <p className="text-sm text-muted-foreground">Confirmed uploads appear here. Each one can be undone.</p>
        ) : (
          <div className="divide-y">
            {history.map((h) => (
              <div key={h._id} className="flex flex-wrap items-center gap-x-3 gap-y-1 py-2.5">
                <span className="w-12 font-mono text-sm text-muted-foreground">{h.code}</span>
                <div className="min-w-0 flex-1 basis-48">
                  <p className="truncate text-sm font-medium">{h.fileName}</p>
                  <p className="text-xs text-muted-foreground">
                    {KIND_LABEL[h.kind]} · {formatSize(h.size)} · {format(new Date(h.createdAt), "d MMM yyyy, HH:mm")}
                  </p>
                </div>
                {h.undoneAt ? (
                  <Badge variant="secondary">Undone</Badge>
                ) : (
                  <Button size="sm" variant="ghost" disabled={pending} onClick={() => void run(h._id)}><Undo2 /> Undo</Button>
                )}
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
