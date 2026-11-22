import { Download, PenLine, Printer } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button.tsx";
import { BLUEPRINT_ITEMS } from "../_lib/items.ts";
import { downloadBlueprintText, printBlueprintDocument } from "../_lib/print.ts";

const STATUS: Record<string, string> = {
  draft: "Draft, still being written",
  submitted: "Submitted for review",
  under_review: "Being reviewed by a lecturer",
  returned: "Returned with feedback",
  approved: "Approved",
};

// The student's blueprint as a finished, framed document.
export default function BlueprintDocument({ items, name, status, reviewerName, onEdit }: { items: Record<string, string>; name: string; status: string; reviewerName?: string; onEdit: () => void }) {
  const purpose = items.purpose?.trim();
  const written = BLUEPRINT_ITEMS.filter((b) => items[b.key]?.trim()).length;
  const footer = `${STATUS[status] ?? status}${status === "approved" && reviewerName ? ` by ${reviewerName}` : ""} · ${written} of ${BLUEPRINT_ITEMS.length} written`;
  return (
    <div className="space-y-4">
      <article className="relative rounded-[1.75rem] bg-card p-2 shadow-[0_24px_60px_-28px_rgb(0_0_0/0.45)]">
        <div className="rounded-[1.4rem] border-[3px] border-double border-primary p-1.5">
          <div className="rounded-[1.1rem] border border-accent px-5 py-8 sm:px-10 sm:py-12">
            <header className="text-center">
              <p className="text-sm text-primary/80">School of Purpose</p>
              <h2 className="mt-2 font-serif text-3xl font-semibold tracking-tight sm:text-4xl">The Prophetic Blueprint</h2>
              <p className="mt-1 font-serif text-xl italic text-primary">of {name || "you"}</p>
            </header>

            <blockquote className="mx-auto my-8 max-w-2xl border-y border-primary/20 py-6 text-center">
              <p className="mb-2 text-sm font-medium text-chart-2">My purpose</p>
              <p className="whitespace-pre-wrap text-balance font-serif text-xl italic leading-relaxed sm:text-2xl">
                {purpose ? `“${purpose}”` : <span className="text-muted-foreground">Your purpose statement will appear here once you write it.</span>}
              </p>
            </blockquote>

            <div className="gap-8 sm:columns-2">
              {BLUEPRINT_ITEMS.filter((b) => b.key !== "purpose").map((b) => {
                const text = items[b.key]?.trim();
                return (
                  <section key={b.key} className="mb-6 break-inside-avoid">
                    <h3 className="text-sm font-semibold text-chart-2">{b.title}</h3>
                    <p className={text ? "whitespace-pre-wrap font-serif leading-relaxed" : "font-serif italic text-muted-foreground"}>{text || "To be written"}</p>
                  </section>
                );
              })}
            </div>

            <footer className="mt-4 border-t border-primary/15 pt-4 text-center text-sm text-muted-foreground">{footer}</footer>
          </div>
        </div>
      </article>
      <div className="flex flex-wrap justify-center gap-2">
        <Button className="rounded-full" onClick={() => { if (!printBlueprintDocument(items, name, footer)) toast.error("Allow pop-ups to print"); }}><Printer className="size-4" /> Print or save as PDF</Button>
        <Button variant="secondary" className="rounded-full" onClick={() => downloadBlueprintText(items)}><Download className="size-4" /> Download text</Button>
        <Button variant="ghost" className="rounded-full" onClick={onEdit}><PenLine className="size-4" /> Keep writing</Button>
      </div>
    </div>
  );
}
