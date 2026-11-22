import { useMutation, useQuery } from "convex/react";
import { toast } from "sonner";
import { api } from "@/convex/_generated/api.js";
import type { Id } from "@/convex/_generated/dataModel.d.ts";
import { Input } from "@/components/ui/input.tsx";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import { useViewer } from "@/hooks/use-viewer.ts";

type Status = "present" | "late" | "absent" | "excused";
const STATUSES: Status[] = ["present", "late", "absent", "excused"];

function RegisterList({ sessionId }: { sessionId: Id<"sessions"> }) {
  const rows = useQuery(api.live.sessions.register, { sessionId });
  const mark = useMutation(api.live.sessions.markAttendance);
  if (rows === undefined) return <Skeleton className="h-24 w-full" />;
  if (rows.length === 0) return <p className="text-sm text-muted-foreground">No active students in this cohort yet.</p>;

  const save = async (userId: Id<"users">, status: Status, participation: number | null) => {
    try {
      await mark({ sessionId, userId, status, participation: participation ?? undefined });
    } catch {
      toast.error("Could not save. Check that participation is 0 to 100.");
    }
  };

  return (
    <ul className="divide-y">
      {rows.map((r) => (
        <li key={r.userId} className="flex flex-wrap items-center gap-2 py-2">
          <span className="min-w-0 flex-1 truncate text-sm font-medium">{r.name}</span>
          <select
            className="cursor-pointer rounded-md border bg-background px-2 py-1 text-sm"
            value={r.status ?? "absent"}
            onChange={(e) => save(r.userId, e.target.value as Status, r.participation)}
            aria-label={`Attendance for ${r.name}`}
          >
            {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
          <Input
            key={`${r.userId}-${r.participation}`}
            type="number"
            min={0}
            max={100}
            className="h-8 w-24"
            placeholder="Particip. %"
            defaultValue={r.participation ?? ""}
            onBlur={(e) => {
              if (e.target.value === "") return;
              void save(r.userId, (r.status ?? "present") as Status, Number(e.target.value));
            }}
            aria-label={`Participation for ${r.name}`}
          />
        </li>
      ))}
    </ul>
  );
}

// Lecturer register: marks attendance and participation that feed every student's GPA.
export default function Register({ sessionId }: { sessionId: Id<"sessions"> }) {
  const { isStaff } = useViewer();
  if (!isStaff) return null;
  return (
    <div className="space-y-3 rounded-2xl border bg-card/60 p-6">
      <div>
        <p className="font-semibold">Class register</p>
        <p className="text-xs text-muted-foreground">Mark attendance and rate participation (0 to 100). Students who never joined default to absent. These feed each student's GPA.</p>
      </div>
      <RegisterList sessionId={sessionId} />
    </div>
  );
}
