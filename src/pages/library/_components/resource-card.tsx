import type { FunctionReturnType } from "convex/server";
import { useConvex, useMutation } from "convex/react";
import { Archive, ArchiveRestore, Bookmark, BookmarkCheck, BookOpen, EyeOff, Lock, Trash2 } from "lucide-react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import { api } from "@/convex/_generated/api.js";
import { Badge } from "@/components/ui/badge.tsx";
import { Button } from "@/components/ui/button.tsx";
import { Slider } from "@/components/ui/slider.tsx";
import { useFileViewer, type ViewerKind } from "@/components/file-viewer/context.ts";
import { kindLabel, type Kind } from "../_lib/kinds.ts";
import ResourceDialog from "./add-resource-dialog.tsx";

// Books, notes and links are left to be detected, since they may be PDFs, pages or other files.
const VIEWER_KIND: Partial<Record<Kind, ViewerKind>> = { pdf: "pdf", video: "video", audio: "audio" };

export type Resource = FunctionReturnType<typeof api.library.resources.list>[number];

export default function ResourceCard({ r, isStaff }: { r: Resource; isStaff: boolean }) {
  const convex = useConvex();
  const bookmark = useMutation(api.library.resources.toggleBookmark);
  const setProgress = useMutation(api.library.resources.setProgress);
  const markOpened = useMutation(api.library.resources.markOpened);
  const setPublished = useMutation(api.library.resources.setPublished);
  const setArchived = useMutation(api.library.resources.setArchived);
  const remove = useMutation(api.library.resources.remove);

  const viewer = useFileViewer();
  const open = async () => {
    const url = await convex.query(api.library.resources.openUrl, { resourceId: r._id });
    if (!url) return toast.error("This resource is not available to you");
    viewer.open({ url, name: r.title, kind: VIEWER_KIND[r.kind], onOpened: () => void markOpened({ resourceId: r._id }) });
  };

  return (
    <div className="flex flex-col overflow-hidden rounded-2xl border bg-card shadow-sm">
      <div className="brand-surface relative flex h-40 items-center justify-center bg-gradient-to-br from-primary/90 to-primary/60">
        {r.locked && (
          <div className="absolute inset-0 z-10 flex items-center justify-center bg-black/45">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-background/90 px-3 py-1 text-xs font-medium"><Lock className="size-3.5" /> Campus Pass</span>
          </div>
        )}
        {r.coverUrl ? (
          <img src={r.coverUrl} alt={`Cover of ${r.title}`} width={300} height={400} className="size-full object-cover" loading="lazy" />
        ) : (
          <BookOpen className="size-12 text-primary-foreground/70" />
        )}
      </div>
      <div className="flex flex-1 flex-col gap-3 p-4">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <div className="mb-1 flex flex-wrap gap-1">
              <Badge variant="secondary">{kindLabel(r.kind)}</Badge>
              <Badge variant="secondary">{r.category}</Badge>
              {!r.published && <Badge variant="destructive">Draft</Badge>}
              {r.archived && <Badge variant="destructive">Archived</Badge>}
              {(r.access ?? "members") === "members" && <Badge className="bg-accent text-accent-foreground">Free</Badge>}
              {r.access && r.access !== "members" && <Badge>{r.access === "staff" ? "Staff only" : r.access === "pass" ? "Campus Pass" : "Enrolled"}</Badge>}
            </div>
            <h3 className="text-lg font-semibold leading-tight">{r.title}</h3>
            {r.author && <p className="text-sm text-muted-foreground">by {r.author}</p>}
          </div>
          <Button size="icon" variant="ghost" aria-label={r.bookmarked ? "Remove bookmark" : "Bookmark"} onClick={() => bookmark({ resourceId: r._id })}>
            {r.bookmarked ? <BookmarkCheck className="size-5 text-primary" /> : <Bookmark className="size-5" />}
          </Button>
        </div>
        {r.description && <p className="line-clamp-3 text-sm text-muted-foreground">{r.description}</p>}
        {!r.locked && <div className="space-y-1">
          <p className="text-xs text-muted-foreground">{r.percent >= 100 ? "Finished" : `Where I stopped: ${r.percent}%`} - move the slider to save your place</p>
          <Slider value={[r.percent]} max={100} step={5} onValueCommit={(val) => setProgress({ resourceId: r._id, percent: val[0] ?? 0 })} aria-label="Reading progress" />
        </div>}
        <div className="mt-auto flex flex-wrap items-center gap-2">
          {r.locked ? (
            <Button asChild><Link to="/payments"><Lock className="size-4" /> Unlock with Campus Pass</Link></Button>
          ) : (
            <Button onClick={open}><BookOpen className="size-4" /> {r.percent > 0 && r.percent < 100 ? "Continue" : "Open"}</Button>
          )}
          {!r.locked && r.percent < 100 && (
            <Button variant="secondary" onClick={() => setProgress({ resourceId: r._id, percent: 100 })}>Mark finished</Button>
          )}
          {isStaff && (
            <>
              <ResourceDialog resource={r} />
              <Button variant="ghost" size="icon" aria-label={r.published ? "Unpublish" : "Publish"} onClick={() => setPublished({ resourceId: r._id, published: !r.published })}>
                <EyeOff className="size-4" />
              </Button>
              <Button variant="ghost" size="icon" aria-label={r.archived ? "Restore" : "Archive"} onClick={() => setArchived({ resourceId: r._id, archived: !r.archived })}>
                {r.archived ? <ArchiveRestore className="size-4" /> : <Archive className="size-4" />}
              </Button>
              <Button variant="ghost" size="icon" aria-label="Delete" onClick={() => { if (window.confirm("Delete this resource and its files?")) remove({ resourceId: r._id }); }}>
                <Trash2 className="size-4" />
              </Button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
