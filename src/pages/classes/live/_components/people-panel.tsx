import type { Participant } from "livekit-client";
import { Hand, MicOff, VideoOff } from "lucide-react";
import { cn } from "@/lib/utils.ts";
import { handUp, isLecturer } from "../_lib/participants.ts";

export default function PeoplePanel({ people }: { people: Participant[] }) {
  // Raised hands first, in the order they were raised, then lecturers, then everyone else.
  const sorted = [...people].sort((a, b) => {
    if (handUp(a) !== handUp(b)) return handUp(a) ? -1 : 1;
    if (handUp(a)) return Number(a.attributes.handAt ?? 0) - Number(b.attributes.handAt ?? 0);
    if (isLecturer(a) !== isLecturer(b)) return isLecturer(a) ? -1 : 1;
    return (a.name ?? "").localeCompare(b.name ?? "");
  });
  return (
    <ul className="space-y-1 overflow-y-auto p-3">
      {sorted.map((p) => (
        <li key={p.identity} className={cn("flex items-center gap-3 rounded-xl px-3 py-2 text-sm", handUp(p) ? "bg-amber-400/15" : "hover:bg-white/5")}>
          <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-white/10 text-xs font-semibold uppercase">{(p.name ?? "?").slice(0, 2)}</span>
          <span className="min-w-0 flex-1">
            <span className="block truncate font-medium">{p.name || "Student"}{p.isLocal && " (you)"}</span>
            {isLecturer(p) && <span className="block text-xs text-emerald-300">Lecturer</span>}
          </span>
          {handUp(p) && <Hand className="size-4 text-amber-300" aria-label="Hand raised" />}
          {!p.isMicrophoneEnabled && <MicOff className="size-4 text-white/40" aria-label="Muted" />}
          {!p.isCameraEnabled && <VideoOff className="size-4 text-white/40" aria-label="Camera off" />}
        </li>
      ))}
    </ul>
  );
}
