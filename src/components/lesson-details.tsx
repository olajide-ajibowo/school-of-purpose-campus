import { BookMarked, ExternalLink, ScrollText, Target } from "lucide-react";
import type { Doc } from "@/convex/_generated/dataModel.d.ts";
import { cn } from "@/lib/utils.ts";

type Unit = Pick<Doc<"units">, "learn" | "books" | "scriptures">;
type Book = Pick<Doc<"books">, "abbr" | "title" | "url">;

function Block({ icon: Icon, label, children, className }: { icon: typeof Target; label: string; children: React.ReactNode; className?: string }) {
  return (
    <div className={cn("min-w-0 space-y-2 rounded-xl border border-border/70 bg-card p-4", className)}>
      <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-primary">
        <span className="grid size-6 place-items-center rounded-md bg-primary/10">
          <Icon className="size-3.5" aria-hidden="true" />
        </span>
        {label}
      </p>
      <div className="break-words text-[15px] leading-relaxed">{children}</div>
    </div>
  );
}

// The three study fields for a coded lesson. Book abbreviations are always shown as full titles.
// `showPending` is for staff only: it marks verses the school has not approved yet.
export default function LessonDetails({
  unit,
  books,
  showPending = false,
  hideLearn = false,
  className,
}: {
  unit: Unit;
  books: Book[];
  showPending?: boolean;
  hideLearn?: boolean;
  className?: string;
}) {
  const byAbbr = new Map(books.map((b) => [b.abbr, b]));
  const scriptures = showPending ? unit.scriptures : unit.scriptures.filter((s) => !s.pending);
  const learn = hideLearn ? undefined : unit.learn;
  if (!learn && unit.books.length === 0 && scriptures.length === 0) return null;
  return (
    <div className={cn("grid gap-3 sm:grid-cols-2", className)}>
      {learn && (
        <Block icon={Target} label="What you'll learn" className="sm:col-span-2">
          {learn}
        </Block>
      )}
      {unit.books.length > 0 && (
        <Block icon={BookMarked} label="From the books">
          <ul className="space-y-2">
            {unit.books.map((b, i) => {
              const book = b.book ? byAbbr.get(b.book) : undefined;
              const title = book?.title ?? b.book;
              return (
                <li key={i} className="flex gap-2">
                  <span className="mt-2 size-1.5 shrink-0 rounded-full bg-accent" aria-hidden="true" />
                  <span className="min-w-0">
                    {title &&
                      (book?.url ? (
                        <a href={book.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 font-medium text-primary underline-offset-2 hover:underline">
                          <em>{title}</em> <ExternalLink className="size-3" aria-hidden="true" />
                        </a>
                      ) : (
                        <em className="font-medium">{title}</em>
                      ))}
                    {b.ref && <span className="text-muted-foreground">{title ? ", " : ""}{b.ref}</span>}
                  </span>
                </li>
              );
            })}
          </ul>
        </Block>
      )}
      {scriptures.length > 0 && (
        <Block icon={ScrollText} label="Key scriptures" className={unit.books.length === 0 ? "sm:col-span-2" : undefined}>
          <div className="flex flex-wrap gap-1.5">
            {scriptures.map((s, i) => (
              <span key={i} className="rounded-full bg-secondary px-2.5 py-1 text-sm font-medium text-secondary-foreground">
                {s.ref}
                {s.pending && (
                  <span className="text-destructive" title="Not yet approved. Students do not see this verse.">*</span>
                )}
              </span>
            ))}
          </div>
          {showPending && scriptures.some((s) => s.pending) && (
            <p className="pt-1 text-xs text-muted-foreground">* Not yet approved. Hidden from students.</p>
          )}
        </Block>
      )}
    </div>
  );
}
