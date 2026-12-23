import { useMutation, useQuery } from "convex/react";
import { api } from "@/convex/_generated/api.js";
import type { Doc } from "@/convex/_generated/dataModel.d.ts";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select.tsx";
import { useAction } from "@/hooks/use-action.ts";
import { useViewer } from "@/hooks/use-viewer.ts";

type Role = NonNullable<Doc<"users">["role"]>;
type Choice = Role | "chapelLeader";

// "Chapel Leader" is a student who can also post, edit and remove Chapel posts.
const CHOICES: { value: Choice; label: string }[] = [
  { value: "student", label: "Student" },
  { value: "chapelLeader", label: "Chapel Leader" },
  { value: "lecturer", label: "Lecturer" },
  { value: "admin", label: "Admin" },
  { value: "owner", label: "Owner" },
];

function currentChoice(user: Doc<"users">): Choice {
  const role = user.role ?? "student";
  return role === "student" && user.chapelLeader === true ? "chapelLeader" : role;
}

function RoleSelect({ user }: { user: Doc<"users"> }) {
  const setRole = useMutation(api.users.setRole);
  const setChapelLeader = useMutation(api.users.setChapelLeader);
  const { run } = useAction(async (choice: Choice) => {
    const role: Role = choice === "chapelLeader" ? "student" : choice;
    if ((user.role ?? "student") !== role) await setRole({ userId: user._id, role });
    const leader = choice === "chapelLeader";
    if ((user.chapelLeader === true) !== leader) await setChapelLeader({ userId: user._id, on: leader });
  }, "Role updated");
  return (
    <Select value={currentChoice(user)} onValueChange={(v) => run(v as Choice)}>
      <SelectTrigger className="w-36" aria-label={`Role for ${user.name ?? "user"}`}><SelectValue /></SelectTrigger>
      <SelectContent>
        {CHOICES.map((c) => <SelectItem key={c.value} value={c.value}>{c.label}</SelectItem>)}
      </SelectContent>
    </Select>
  );
}

export default function UsersTab() {
  const { isAdmin } = useViewer();
  const users = useQuery(api.users.listUsers, isAdmin ? {} : "skip");
  if (!isAdmin) return <p className="text-muted-foreground">Admin access required.</p>;
  if (users === undefined) return <Skeleton className="h-24 w-full" />;
  return (
    <div className="space-y-2">
      {users.map((u) => (
        <div key={u._id} className="flex items-center justify-between gap-3 rounded-xl border border-foreground/10 bg-card/60 shadow-[0_1px_2px_rgb(0_0_0/0.05),0_8px_24px_-10px_rgb(0_0_0/0.2),0_28px_56px_-28px_rgb(0_0_0/0.25)] backdrop-blur-xl p-3">
          <div>
            <p className="font-medium">{u.name ?? "Unnamed"}</p>
            <p className="text-xs text-muted-foreground">{u.email}</p>
          </div>
          <div className="flex flex-wrap items-center justify-end gap-3">
            <RoleSelect user={u} />
          </div>
        </div>
      ))}
    </div>
  );
}
