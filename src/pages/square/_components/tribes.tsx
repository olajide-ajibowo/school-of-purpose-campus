import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useMutation, useQuery } from "convex/react";
import { ConvexError } from "convex/values";
import { Check, Sparkles, Users } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/convex/_generated/api.js";
import type { Id } from "@/convex/_generated/dataModel.d.ts";
import { Badge } from "@/components/ui/badge.tsx";
import { Button } from "@/components/ui/button.tsx";
import { Label } from "@/components/ui/label.tsx";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import { Switch } from "@/components/ui/switch.tsx";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select.tsx";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty.tsx";

const GLASS = "rounded-2xl border border-foreground/10 bg-card/60 p-5 shadow-[0_8px_24px_-10px_rgb(0_0_0/0.2)] backdrop-blur-xl";

function fail(e: unknown) {
  toast.error(e instanceof ConvexError ? (e.data as { message: string }).message : "Something went wrong");
}

export default function Tribes() {
  const data = useQuery(api.square.tribes.overview, {});
  const setAutoMatch = useMutation(api.square.tribes.setAutoMatch);
  const join = useMutation(api.square.tribes.join);
  const leave = useMutation(api.square.tribes.leave);
  const joinMatches = useMutation(api.square.tribes.joinMatches);
  const [sphere, setSphere] = useState<string>("");
  const [pick, setPick] = useState<string>("");

  const spheres = useMemo(() => [...new Set((data?.tribes ?? []).map((t) => t.sphere))], [data]);

  if (data === undefined) return <Skeleton className="h-64 rounded-2xl" />;
  if (data.tribes.length === 0) {
    return (
      <Empty>
        <EmptyHeader>
          <EmptyMedia variant="icon"><Users /></EmptyMedia>
          <EmptyTitle>Tribes are coming soon</EmptyTitle>
          <EmptyDescription>The school is setting up tribes. Check back shortly.</EmptyDescription>
        </EmptyHeader>
      </Empty>
    );
  }

  const byId = new Map(data.tribes.map((t) => [t._id, t]));
  const mine = data.tribes.filter((t) => t.joined);
  const inSphere = data.tribes.filter((t) => t.sphere === sphere);
  const doJoin = async (tribeId: Id<"tribes">, via: "auto" | "manual") => {
    try { await join({ tribeId, via }); toast.success("Welcome to the tribe"); } catch (e) { fail(e); }
  };

  return (
    <div className="space-y-4">
      <div className={GLASS}>
        <h2 className="text-lg font-semibold">Find your tribe</h2>
        <p className="text-sm text-muted-foreground">Tribes bring together people with a similar purpose, calling and assignment, so you can grow and build together.</p>
      </div>

      {mine.length > 0 && (
        <div className={GLASS}>
          <p className="mb-3 font-semibold">My tribes</p>
          <div className="grid gap-2 sm:grid-cols-2">
            {mine.map((t) => (
              <Link key={t._id} to={`/square/tribes/${t._id}`} className="rounded-xl border p-3 transition-colors hover:bg-muted">
                <p className="font-medium">{t.name}</p>
                <p className="text-xs text-muted-foreground">{t.memberCount} {t.memberCount === 1 ? "member" : "members"} · {t.sphere}</p>
              </Link>
            ))}
          </div>
        </div>
      )}

      <div className={GLASS + " space-y-3"}>
        <div className="flex items-start justify-between gap-4">
          <div>
            <Label htmlFor="auto-match" className="flex items-center gap-2 font-semibold"><Sparkles className="size-4 text-primary" /> Match me from my blueprint</Label>
            <p className="mt-1 text-sm text-muted-foreground">With your permission, we read your purpose, calling and assignments to suggest tribes. Nobody else sees your blueprint. You can switch this off at any time.</p>
          </div>
          <Switch id="auto-match" checked={data.autoMatch} onCheckedChange={(on) => void setAutoMatch({ autoMatch: on }).catch(fail)} />
        </div>
        {data.autoMatch && !data.hasBlueprint && (
          <p className="text-sm">Fill in your <Link to="/blueprint" className="font-medium text-primary underline">Prophetic Blueprint</Link> first, then your matches will appear here.</p>
        )}
        {data.autoMatch && data.hasBlueprint && data.matches.length === 0 && (
          <p className="text-sm text-muted-foreground">No clear match yet. Add more detail to your purpose, calling and assignments, or choose a tribe below.</p>
        )}
        {data.matches.length > 0 && (
          <div className="space-y-2">
            {data.matches.map((m) => {
              const t = byId.get(m.tribeId);
              if (!t) return null;
              return (
                <div key={m.tribeId} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border p-3">
                  <div className="min-w-0">
                    <p className="font-medium">{t.name}</p>
                    <p className="text-xs text-muted-foreground">Because your blueprint mentions: {m.words.slice(0, 4).join(", ")}</p>
                  </div>
                  {t.joined ? <Badge variant="secondary"><Check className="size-3" /> Joined</Badge> : <Button size="sm" onClick={() => void doJoin(t._id, "auto")}>Join</Button>}
                </div>
              );
            })}
            {data.matches.some((m) => !byId.get(m.tribeId)?.joined) && (
              <Button variant="secondary" onClick={() => void joinMatches({}).then((n) => toast.success(n ? `Joined ${n} ${n === 1 ? "tribe" : "tribes"}` : "Already in your matches")).catch(fail)}>
                Join all my matches
              </Button>
            )}
          </div>
        )}
      </div>

      <div className={GLASS + " space-y-3"}>
        <p className="font-semibold">Choose a tribe yourself</p>
        <div className="grid gap-2 sm:grid-cols-2">
          <Select value={sphere} onValueChange={(s) => { setSphere(s); setPick(""); }}>
            <SelectTrigger className="w-full" aria-label="Area of purpose"><SelectValue placeholder="Area of purpose" /></SelectTrigger>
            <SelectContent>{spheres.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent>
          </Select>
          <Select value={pick} onValueChange={setPick} disabled={!sphere}>
            <SelectTrigger className="w-full" aria-label="Tribe"><SelectValue placeholder="Tribe" /></SelectTrigger>
            <SelectContent>{inSphere.map((t) => <SelectItem key={t._id} value={t._id}>{t.name}</SelectItem>)}</SelectContent>
          </Select>
        </div>
        {pick && byId.get(pick as Id<"tribes">) && (() => {
          const t = byId.get(pick as Id<"tribes">)!;
          return (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border p-3">
              <div className="min-w-0">
                <p className="font-medium">{t.name}</p>
                <p className="text-sm text-muted-foreground">{t.description}</p>
                <p className="text-xs text-muted-foreground">{t.memberCount} {t.memberCount === 1 ? "member" : "members"}</p>
              </div>
              {t.joined ? (
                <div className="flex gap-2">
                  <Button size="sm" asChild><Link to={`/square/tribes/${t._id}`}>Open</Link></Button>
                  <Button size="sm" variant="ghost" onClick={() => void leave({ tribeId: t._id }).catch(fail)}>Leave</Button>
                </div>
              ) : <Button size="sm" onClick={() => void doJoin(t._id, "manual")}>Join tribe</Button>}
            </div>
          );
        })()}
      </div>

      <div className={GLASS}>
        <p className="mb-3 font-semibold">All tribes</p>
        <div className="grid gap-2 sm:grid-cols-2">
          {data.tribes.map((t) => (
            <Link key={t._id} to={`/square/tribes/${t._id}`} className="rounded-xl border p-3 transition-colors hover:bg-muted">
              <div className="flex items-center justify-between gap-2">
                <p className="font-medium">{t.name}</p>
                {t.joined && <Badge variant="secondary">Joined</Badge>}
              </div>
              <p className="text-xs text-muted-foreground">{t.sphere} · {t.memberCount} {t.memberCount === 1 ? "member" : "members"}</p>
              <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">{t.description}</p>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
