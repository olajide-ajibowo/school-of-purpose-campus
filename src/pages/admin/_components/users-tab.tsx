import { useMutation, useQuery } from "convex/react";
import { api } from "@/convex/_generated/api.js";
import type { Doc } from "@/convex/_generated/dataModel.d.ts";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select.tsx";
import { useAction } from "@/hooks/use-action.ts";
import { useViewer } from "@/hooks/use-viewer.ts";

const ROLES: Doc<"users">["role"][] = ["student", "lecturer", "admin", "owner"];

function RoleSelect({ user }: { user: Doc<"users"> }) {
  const setRole = useMutation(api.users.setRole);
  const { run } = useAction(async (role: NonNullable<Doc<"users">["role"]>) => setRole({ userId: user._id, role }), "Role updated");
  return (
    <Select value={user.role ?? "student"} onValueChange={(v) => run(v as NonNullable<Doc<"users">["role"]>)}>
      <SelectTrigger className="w-32" aria-label={`Role for ${user.name ?? "user"}`}><SelectValue /></SelectTrigger>
      <SelectContent>
        {ROLES.map((r) => r && <SelectItem key={r} value={r}>{r}</SelectItem>)}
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
          <RoleSelect user={u} />
        </div>
      ))}
    </div>
  );
}
