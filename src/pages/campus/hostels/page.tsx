import { useState } from "react";
import { Link } from "react-router-dom";
import { useMutation, useQuery } from "convex/react";
import { ConvexError } from "convex/values";
import { ArrowLeft, BedDouble, Plus, Users } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/convex/_generated/api.js";
import type { Id } from "@/convex/_generated/dataModel.d.ts";
import { Button } from "@/components/ui/button.tsx";
import { Input } from "@/components/ui/input.tsx";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty.tsx";

function errorMessage(e: unknown): string {
  return e instanceof ConvexError ? (e.data as { message: string }).message : "Something went wrong";
}

function CheckIns({ hostelId }: { hostelId: Id<"hostels"> }) {
  const posts = useQuery(api.campus.hostels.posts, { hostelId });
  const post = useMutation(api.campus.hostels.post);
  const [text, setText] = useState("");
  const send = async () => {
    try {
      await post({ hostelId, text });
      setText("");
    } catch (e) {
      toast.error(errorMessage(e));
    }
  };
  return (
    <div className="mt-3 space-y-3 border-t pt-3">
      <div className="flex gap-2">
        <Input placeholder="Share a check-in with your group" value={text} onChange={(e) => setText(e.target.value)} />
        <Button onClick={send}>Post</Button>
      </div>
      {posts === undefined ? (
        <Skeleton className="h-10 w-full" />
      ) : posts.length === 0 ? (
        <p className="text-sm text-muted-foreground">No check-ins yet. Be the first.</p>
      ) : (
        <ul className="space-y-2">
          {posts.map((p) => (
            <li key={p._id} className="text-sm">
              <span className="font-medium">{p.authorName}</span>{" "}
              <span className="text-xs text-muted-foreground">{new Date(p.createdAt).toLocaleString([], { dateStyle: "medium", timeStyle: "short" })}</span>
              <p>{p.text}</p>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function NewHostel() {
  const create = useMutation(api.campus.hostels.create);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const submit = async () => {
    try {
      await create({ name, description });
      setName(""); setDescription("");
    } catch (e) {
      toast.error(errorMessage(e));
    }
  };
  return (
    <div className="space-y-2 rounded-2xl border border-foreground/10 bg-card/60 shadow-[0_1px_2px_rgb(0_0_0/0.05),0_8px_24px_-10px_rgb(0_0_0/0.2),0_28px_56px_-28px_rgb(0_0_0/0.25)] backdrop-blur-xl p-5">
      <h2 className="font-semibold">Start an accountability group</h2>
      <Input placeholder="Group name" value={name} onChange={(e) => setName(e.target.value)} />
      <Input placeholder="What is this group about?" value={description} onChange={(e) => setDescription(e.target.value)} />
      <Button onClick={submit}><Plus className="size-4" /> Create hostel</Button>
    </div>
  );
}

export default function HostelsPage() {
  const hostels = useQuery(api.campus.hostels.list, {});
  const join = useMutation(api.campus.hostels.join);
  const leave = useMutation(api.campus.hostels.leave);
  return (
    <div className="space-y-6">
      <div>
        <Link to="/campus" className="mb-2 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
          <ArrowLeft className="size-4" /> Campus
        </Link>
        <h1 className="text-3xl font-semibold">Hostels</h1>
        <p className="text-muted-foreground">Accountability groups to keep you growing.</p>
      </div>
      <NewHostel />
      {hostels === undefined ? (
        <Skeleton className="h-40 w-full" />
      ) : hostels.length === 0 ? (
        <Empty>
          <EmptyHeader>
            <EmptyMedia variant="icon"><BedDouble /></EmptyMedia>
            <EmptyTitle>No hostels yet</EmptyTitle>
            <EmptyDescription>Create the first group above.</EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : (
        <div className="space-y-4">
          {hostels.map((h) => (
            <div key={h._id} className="rounded-2xl border border-foreground/10 bg-card/60 shadow-[0_1px_2px_rgb(0_0_0/0.05),0_8px_24px_-10px_rgb(0_0_0/0.2),0_28px_56px_-28px_rgb(0_0_0/0.25)] backdrop-blur-xl p-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="font-serif text-lg font-semibold">{h.name}</p>
                  <p className="text-sm text-muted-foreground">{h.description}</p>
                  <p className="mt-1 flex items-center gap-1 text-xs text-muted-foreground"><Users className="size-3" /> {h.memberCount} members</p>
                </div>
                {h.isMember ? (
                  <Button variant="secondary" onClick={() => leave({ hostelId: h._id })}>Leave</Button>
                ) : (
                  <Button onClick={() => join({ hostelId: h._id })}>Join</Button>
                )}
              </div>
              {h.isMember && <CheckIns hostelId={h._id} />}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
