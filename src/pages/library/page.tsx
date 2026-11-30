import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useQuery } from "convex/react";
import { Library, Search } from "lucide-react";
import { api } from "@/convex/_generated/api.js";
import { useViewer } from "@/hooks/use-viewer.ts";
import { useDebounce } from "@/hooks/use-debounce.ts";
import { Input } from "@/components/ui/input.tsx";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group.tsx";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty.tsx";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select.tsx";
import RequireAuth from "@/components/require-auth.tsx";
import ResourceCard from "./_components/resource-card.tsx";
import ResourceDialog from "./_components/add-resource-dialog.tsx";
import { KINDS, type Kind } from "./_lib/kinds.ts";
import HandbookCard from "@/components/handbook-card.tsx";

function Library_() {
  const { isStaff } = useViewer();
  const [params] = useSearchParams();
  // Global search links here with ?q= so the chosen item is already filtered.
  const [search, setSearch] = useState(params.get("q") ?? "");
  const [debounced] = useDebounce(search, 300);
  const [kind, setKind] = useState<Kind | "all">("all");
  const [saved, setSaved] = useState(false);
  const [reading, setReading] = useState(false);
  const [category, setCategory] = useState("all");
  const categories = useQuery(api.library.resources.categories, {});
  const all = useQuery(api.library.resources.list, {
    search: debounced,
    kind: kind === "all" ? undefined : kind,
    category: category === "all" ? undefined : category,
    onlyBookmarked: saved,
  });

  const items = reading ? all?.filter((r) => r.lastOpenedAt !== null).sort((a, b) => (b.lastOpenedAt ?? "").localeCompare(a.lastOpenedAt ?? "")) : all;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-3xl font-semibold">Library</h1>
          <p className="text-muted-foreground">Books, notes, articles and teaching materials.</p>
        </div>
        {isStaff && <ResourceDialog />}
      </div>
      <HandbookCard />
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative min-w-60 flex-1">
          <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input className="pl-9" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search title, author, category or keyword" />
        </div>
        <ToggleGroup
          type="single"
          aria-label="Filter resources"
          value={reading ? "reading" : saved ? "saved" : kind}
          onValueChange={(val) => {
            if (val === "saved") { setSaved(true); setReading(false); setKind("all"); return; }
            if (val === "reading") { setReading(true); setSaved(false); setKind("all"); return; }
            setSaved(false);
            setReading(false);
            setKind((val || "all") as Kind | "all");
          }}
          className="flex-wrap"
        >
          <ToggleGroupItem value="all">All</ToggleGroupItem>
          {KINDS.map((k) => <ToggleGroupItem key={k.value} value={k.value}>{k.label}</ToggleGroupItem>)}
          <ToggleGroupItem value="saved">Saved</ToggleGroupItem>
          <ToggleGroupItem value="reading">My reading</ToggleGroupItem>
        </ToggleGroup>
      </div>
      {categories && categories.length > 1 && (
        <Select value={category} onValueChange={setCategory}>
          <SelectTrigger className="max-w-xs" aria-label="Category"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All categories</SelectItem>
            {categories.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}
          </SelectContent>
        </Select>
      )}
      {items === undefined ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[0, 1, 2].map((i) => <Skeleton key={i} className="h-48" />)}
        </div>
      ) : items.length === 0 ? (
        <Empty>
          <EmptyHeader>
            <EmptyMedia variant="icon"><Library /></EmptyMedia>
            <EmptyTitle>Nothing here yet</EmptyTitle>
            <EmptyDescription>
              {isStaff ? "Add the first resource to build the library." : "New resources will appear here once published."}
            </EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((r) => <ResourceCard key={r._id} r={r} isStaff={isStaff} />)}
        </div>
      )}
    </div>
  );
}

export default function LibraryPage() {
  return <RequireAuth><Library_ /></RequireAuth>;
}
