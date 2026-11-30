import { useQuery } from "convex/react";
import { BookMarked, Download } from "lucide-react";
import { api } from "@/convex/_generated/api.js";
import { Button } from "@/components/ui/button.tsx";
import FileLink from "@/components/file-viewer/file-link.tsx";

// The student handbook, for students with final admission. Shows nothing to anyone else,
// or while the school has not uploaded one.
export default function HandbookCard({ className }: { className?: string }) {
  const h = useQuery(api.handbook.mine, {});
  if (!h || h.status !== "ready") return null;
  const updated = h.updatedAt ? new Date(h.updatedAt).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" }) : "";
  return (
    <section className={["flex flex-col gap-4 rounded-2xl border bg-card p-5 shadow-sm sm:flex-row sm:items-center", className].filter(Boolean).join(" ")}>
      <div className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary"><BookMarked className="size-6" aria-hidden="true" /></div>
      <div className="min-w-0 flex-1">
        <h2 className="text-lg font-semibold">Student handbook</h2>
        <p className="text-sm text-muted-foreground">The school's rules, rhythms and what to expect as a student. Please read it before your classes begin.{updated && ` Updated ${updated}.`}</p>
      </div>
      <div className="flex gap-2">
        <Button asChild><FileLink url={h.url} name="Student handbook" fileName={h.fileName} kind="pdf">Read it</FileLink></Button>
        <Button asChild variant="outline"><a href={h.url} download={h.fileName}><Download className="size-4" /> Download</a></Button>
      </div>
    </section>
  );
}
