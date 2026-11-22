import { useState } from "react";
import { Link } from "react-router-dom";
import { motion, useReducedMotion } from "motion/react";
import { useMutation, useQuery } from "convex/react";
import { ConvexError } from "convex/values";
import { ArrowRight, Check, Flame, Sparkles, Target, Users } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/convex/_generated/api.js";
import type { Id } from "@/convex/_generated/dataModel.d.ts";
import { Button } from "@/components/ui/button.tsx";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import { Switch } from "@/components/ui/switch.tsx";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty.tsx";
import { cn } from "@/lib/utils.ts";
import { PENNANT, tribeStyle } from "../_lib/tribe-style.ts";

type Tribe = { _id: Id<"tribes">; name: string; sphere: string; description: string; memberCount: number; joined: boolean };

function fail(e: unknown) {
  toast.error(e instanceof ConvexError ? (e.data as { message: string }).message : "Something went wrong");
}

const members = (n: number) => `${n} ${n === 1 ? "member" : "members"}`;

// One banner on its pole. Joined tribes carry a gold finial.
function Standard({ t, selected, size = "md" }: { t: Tribe; selected?: boolean; size?: "sm" | "md" }) {
  const { color, icon: Icon } = tribeStyle(t.sphere);
  const flag = size === "sm" ? "h-9 w-7" : "h-12 w-9 sm:h-14 sm:w-11";
  return (
    <span className="flex flex-col items-center">
      <span className={cn("size-2 rounded-full", t.joined ? "bg-amber-300 shadow-[0_0_10px_2px_rgb(252_211_77/0.8)]" : "bg-white/50")} />
      <span
        className={cn("flex items-start justify-center pt-1.5 text-white transition-transform", flag, selected && "scale-125")}
        style={{ background: `linear-gradient(160deg, ${color}, color-mix(in oklab, ${color} 60%, black))`, clipPath: PENNANT }}
      >
        <Icon className={size === "sm" ? "size-3.5" : "size-4 sm:size-5"} aria-hidden="true" />
      </span>
      <span className={cn("w-0.5 bg-white/40", size === "sm" ? "h-3" : "h-5")} />
    </span>
  );
}

// The ten standards camped in a ring around Purpose, as the tribes camped around the tabernacle.
function Encampment({ tribes, selected, onSelect }: { tribes: Tribe[]; selected: Id<"tribes"> | null; onSelect: (id: Id<"tribes">) => void }) {
  const still = useReducedMotion();
  return (
    <div className="relative mx-auto aspect-square w-full max-w-[25rem]">
      <div className="absolute inset-[14%] rounded-full border border-dashed border-white/15" />
      <div className="absolute left-1/2 top-1/2 flex size-24 -translate-x-1/2 -translate-y-1/2 flex-col items-center justify-center rounded-full bg-[radial-gradient(circle,rgb(252_211_77/0.55),rgb(252_211_77/0)_70%)] text-amber-100">
        <Flame className="size-7" aria-hidden="true" />
        <span className="font-serif text-sm">Purpose</span>
      </div>
      {tribes.map((t, i) => {
        const a = (i / tribes.length) * Math.PI * 2 - Math.PI / 2;
        const left = 50 + Math.cos(a) * 38;
        const top = 50 + Math.sin(a) * 38;
        return (
          <motion.button
            key={t._id}
            type="button"
            onClick={() => onSelect(t._id)}
            aria-pressed={selected === t._id}
            aria-label={`${t.name}, ${members(t.memberCount)}${t.joined ? ", joined" : ""}`}
            title={t.name}
            className="absolute -translate-x-1/2 -translate-y-1/2 cursor-pointer rounded-lg p-1 outline-none focus-visible:ring-2 focus-visible:ring-amber-300"
            style={{ left: `${left}%`, top: `${top}%` }}
            initial={still ? false : { opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.15 + i * 0.06, duration: 0.45, ease: "easeOut" }}
          >
            <Standard t={t} selected={selected === t._id} />
          </motion.button>
        );
      })}
    </div>
  );
}

function TribeBanner({ t, onJoin, onLeave, reason }: { t: Tribe; onJoin: () => void; onLeave: () => void; reason?: string }) {
  const { color, icon: Icon } = tribeStyle(t.sphere);
  const week = useQuery(api.square.tribes.week, { tribeId: t._id });
  return (
    <div className="overflow-hidden rounded-3xl border bg-card">
      <div className="relative flex items-end gap-4 p-5 text-white" style={{ background: `linear-gradient(120deg, ${color}, color-mix(in oklab, ${color} 55%, black))` }}>
        <Icon className="pointer-events-none absolute -right-4 -top-4 size-36 opacity-15" aria-hidden="true" />
        <span className="flex h-16 w-12 shrink-0 items-start justify-center bg-white/20 pt-2" style={{ clipPath: PENNANT }}>
          <Icon className="size-6" aria-hidden="true" />
        </span>
        <div className="min-w-0">
          <p className="text-sm text-white/80">{t.sphere}</p>
          <h3 className="font-serif text-2xl font-semibold leading-tight">{t.name}</h3>
        </div>
      </div>
      <div className="space-y-3 p-5">
        <p className="text-muted-foreground">{t.description}</p>
        {week && (
          <p className="flex items-start gap-2 text-sm">
            <Target className="mt-0.5 size-4 shrink-0" style={{ color }} aria-hidden="true" />
            <span><span className="font-medium">This week:</span> {week.challenge.title} <span className="text-muted-foreground">({week.doneCount} done)</span></span>
          </p>
        )}
        {reason && <p className="text-sm"><Sparkles className="mr-1 inline size-4 text-amber-500" aria-hidden="true" />Your blueprint mentions {reason}</p>}
        <div className="flex flex-wrap items-center gap-2">
          <span className="mr-auto text-sm text-muted-foreground"><Users className="mr-1 inline size-4" aria-hidden="true" />{members(t.memberCount)}</span>
          {t.joined ? (
            <>
              <Button asChild style={{ backgroundColor: color }}><Link to={`/square/tribes/${t._id}`}>Enter tribe <ArrowRight className="size-4" /></Link></Button>
              <Button variant="ghost" onClick={onLeave}>Leave</Button>
            </>
          ) : (
            <Button onClick={onJoin} style={{ backgroundColor: color }}>Join {t.name}</Button>
          )}
        </div>
      </div>
    </div>
  );
}

export default function Tribes() {
  const data = useQuery(api.square.tribes.overview, {});
  const setAutoMatch = useMutation(api.square.tribes.setAutoMatch);
  const join = useMutation(api.square.tribes.join);
  const leave = useMutation(api.square.tribes.leave);
  const joinMatches = useMutation(api.square.tribes.joinMatches);
  const [selected, setSelected] = useState<Id<"tribes"> | null>(null);

  if (data === undefined) return <Skeleton className="h-[28rem] rounded-3xl" />;
  if (data.tribes.length === 0) {
    return (
      <Empty>
        <EmptyHeader>
          <EmptyMedia variant="icon"><Users /></EmptyMedia>
          <EmptyTitle>Tribes are being set up</EmptyTitle>
          <EmptyDescription>Check back soon to find the people who share your calling.</EmptyDescription>
        </EmptyHeader>
      </Empty>
    );
  }

  const byId = new Map(data.tribes.map((t) => [t._id, t]));
  const mine = data.tribes.filter((t) => t.joined);
  const firstMatch = data.matches[0]?.tribeId;
  const current = byId.get(selected ?? firstMatch ?? mine[0]?._id ?? data.tribes[0]._id) ?? data.tribes[0];
  const reasonFor = (id: Id<"tribes">) => data.matches.find((m) => m.tribeId === id)?.words.slice(0, 3).join(", ");
  const doJoin = (id: Id<"tribes">, via: "auto" | "manual") => void join({ tribeId: id, via }).then(() => toast.success(`Welcome to ${byId.get(id)?.name}`)).catch(fail);

  return (
    <div className="space-y-5">
      <section className="overflow-hidden rounded-3xl bg-[linear-gradient(180deg,#1e1b4b,#312e81_60%,#3b0764)] p-5 text-white sm:p-7">
        <div className="grid items-center gap-6 md:grid-cols-[1fr_1.15fr]">
          <div className="space-y-3">
            <h2 className="font-serif text-3xl font-semibold leading-tight sm:text-4xl">Find the people who share your calling</h2>
            <p className="text-white/75">Long ago, every tribe camped under its own standard, all around one centre. Choose a standard to meet the people building in the same field as you.</p>
            {mine.length > 0 && (
              <div className="space-y-2 pt-2">
                <p className="text-sm text-white/70">Your tribes</p>
                <div className="flex flex-wrap gap-2">
                  {mine.map((t) => {
                    const { color, icon: Icon } = tribeStyle(t.sphere);
                    return (
                      <Link key={t._id} to={`/square/tribes/${t._id}`} className="inline-flex items-center gap-2 rounded-full bg-white/10 py-1 pl-1 pr-3 text-sm hover:bg-white/20">
                        <span className="flex size-6 items-center justify-center rounded-full" style={{ backgroundColor: color }}><Icon className="size-3.5" aria-hidden="true" /></span>
                        {t.name}
                      </Link>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
          <Encampment tribes={data.tribes} selected={current._id} onSelect={setSelected} />
        </div>
      </section>

      <TribeBanner key={current._id} t={current} reason={reasonFor(current._id)} onJoin={() => doJoin(current._id, reasonFor(current._id) ? "auto" : "manual")} onLeave={() => void leave({ tribeId: current._id }).catch(fail)} />

      <section className="rounded-3xl border bg-card p-5">
        <div className="flex items-start justify-between gap-4">
          <div>
            <label htmlFor="auto-match" className="font-serif text-xl font-semibold">Let your blueprint find your tribe</label>
            <p className="mt-1 max-w-prose text-sm text-muted-foreground">We read your purpose, calling and assignments and suggest the tribes that fit. Only you see why you were matched, and you can switch this off at any time.</p>
          </div>
          <Switch id="auto-match" checked={data.autoMatch} onCheckedChange={(on) => void setAutoMatch({ autoMatch: on }).catch(fail)} />
        </div>
        {data.autoMatch && !data.hasBlueprint && (
          <p className="mt-3 text-sm">Your matches appear once you have filled in your <Link to="/blueprint" className="font-medium text-primary underline">Prophetic Blueprint</Link>.</p>
        )}
        {data.autoMatch && data.hasBlueprint && data.matches.length === 0 && (
          <p className="mt-3 text-sm text-muted-foreground">No clear match yet. Add more detail to your purpose, calling and assignments, or choose a standard above.</p>
        )}
        {data.matches.length > 0 && (
          <div className="mt-4 space-y-3">
            <div className="grid gap-2 sm:grid-cols-3">
              {data.matches.map((m) => {
                const t = byId.get(m.tribeId);
                if (!t) return null;
                const { color } = tribeStyle(t.sphere);
                return (
                  <button
                    key={m.tribeId}
                    type="button"
                    onClick={() => setSelected(t._id)}
                    className="flex cursor-pointer items-center gap-3 rounded-2xl border p-3 text-left transition-colors hover:bg-muted"
                    style={{ borderColor: `color-mix(in oklab, ${color} 45%, transparent)` }}
                  >
                    <span className="rounded-lg bg-[#1e1b4b] px-1.5 pb-0.5"><Standard t={t} size="sm" /></span>
                    <span className="min-w-0">
                      <span className="block font-medium leading-tight">{t.name}</span>
                      <span className="block truncate text-xs text-muted-foreground">{m.words.slice(0, 3).join(", ")}</span>
                    </span>
                    {t.joined && <Check className="ml-auto size-4 shrink-0 text-chart-2" aria-label="Joined" />}
                  </button>
                );
              })}
            </div>
            {data.matches.some((m) => !byId.get(m.tribeId)?.joined) && (
              <Button variant="secondary" onClick={() => void joinMatches({}).then((n) => toast.success(n ? `Joined ${n} ${n === 1 ? "tribe" : "tribes"}` : "You are already in your matches")).catch(fail)}>
                Join all my matches
              </Button>
            )}
          </div>
        )}
      </section>

      <section className="rounded-3xl border bg-card p-2" aria-label="All tribes">
        <ul>
          {data.tribes.map((t) => {
            const { color, icon: Icon } = tribeStyle(t.sphere);
            return (
              <li key={t._id}>
                <button
                  type="button"
                  onClick={() => { setSelected(t._id); window.scrollTo({ top: 0, behavior: "smooth" }); }}
                  className={cn("flex w-full cursor-pointer items-center gap-3 rounded-2xl p-3 text-left hover:bg-muted", current._id === t._id && "bg-muted")}
                >
                  <span className="flex size-9 shrink-0 items-center justify-center rounded-xl text-white" style={{ backgroundColor: color }}><Icon className="size-4" aria-hidden="true" /></span>
                  <span className="min-w-0 flex-1">
                    <span className="block font-medium">{t.name}</span>
                    <span className="block truncate text-sm text-muted-foreground">{t.description}</span>
                  </span>
                  <span className="shrink-0 text-sm text-muted-foreground">{t.joined ? <span className="text-chart-2">Joined</span> : members(t.memberCount)}</span>
                </button>
              </li>
            );
          })}
        </ul>
      </section>
    </div>
  );
}
