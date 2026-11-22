import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useMutation, useQuery } from "convex/react";
import { ConvexError } from "convex/values";
import { ArrowLeft, Download, NotebookPen, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/convex/_generated/api.js";
import RequireAuth from "@/components/require-auth.tsx";
import { Button } from "@/components/ui/button.tsx";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import { Textarea } from "@/components/ui/textarea.tsx";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs.tsx";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty.tsx";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select.tsx";
import ProfileItem from "../_components/profile-item.tsx";
import ReferralTab from "../_components/referral-tab.tsx";
import { SECTIONS, type SectionId } from "../_lib/sections.ts";
import { downloadText, profileAsText } from "../_lib/export.ts";

function Profile() {
  const data = useQuery(api.bowo.profile.mine, {});
  const add = useMutation(api.bowo.profile.add);
  const wipe = useMutation(api.bowo.profile.removeAll);
  const [params, setParams] = useSearchParams();
  const tab = ["profile", "reflections", "lecturer"].includes(params.get("tab") ?? "") ? (params.get("tab") as string) : "profile";
  const [note, setNote] = useState("");
  const [section, setSection] = useState<SectionId>("experiences");

  if (data === undefined) return <Skeleton className="h-96 w-full rounded-3xl" />;
  if (data === null) return null;

  const saveNote = async () => {
    try {
      await add({ section, text: note, origin: "user", sensitive: false });
      setNote("");
    } catch (e) {
      toast.error(e instanceof ConvexError ? (e.data as { message: string }).message : "Could not save");
    }
  };

  const clear = async () => {
    if (!window.confirm("Delete your whole profile and journey progress? Your conversations are not affected. This cannot be undone.")) return;
    while ((await wipe({})) === "more") { /* repeat until empty */ }
    toast.success("Profile deleted");
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="space-y-1">
          <Button asChild variant="ghost" size="sm" className="-ml-3"><Link to="/bowo"><ArrowLeft className="size-4" /> BOWO AI</Link></Button>
          <h1 className="text-3xl font-semibold">My Discovery Profile</h1>
          <p className="max-w-xl text-sm text-muted-foreground">A living record of what you choose to keep. It describes your reflections for now, not a permanent identity. Only you can see it.</p>
        </div>
        <div className="flex gap-2">
          <Button variant="secondary" disabled={data.items.length === 0} onClick={() => downloadText("my-discovery-profile.txt", profileAsText(data.items))}><Download className="size-4" /> Export</Button>
          <Button variant="ghost" disabled={data.items.length === 0 && data.stages.length === 0} onClick={clear}><Trash2 className="size-4" /> Delete all</Button>
        </div>
      </div>

      <Tabs value={tab} onValueChange={(t) => setParams({ tab: t }, { replace: true })}>
        <TabsList>
          <TabsTrigger value="profile">Profile</TabsTrigger>
          <TabsTrigger value="reflections">Reflections</TabsTrigger>
          <TabsTrigger value="lecturer">Lecturer</TabsTrigger>
        </TabsList>

        <TabsContent value="profile" className="space-y-5">
          {data.items.length === 0 ? (
            <Empty>
              <EmptyHeader>
                <EmptyMedia variant="icon"><NotebookPen /></EmptyMedia>
                <EmptyTitle>Your profile is empty</EmptyTitle>
                <EmptyDescription>During a conversation, tap "Save to my profile" under anything you want to keep. Nothing is saved without your say-so.</EmptyDescription>
              </EmptyHeader>
              <Button asChild size="sm"><Link to="/bowo">Go to BOWO AI</Link></Button>
            </Empty>
          ) : (
            SECTIONS.map((s) => {
              const rows = data.items.filter((i) => i.section === s.id);
              return (
                <section key={s.id} className="space-y-2">
                  <h2 className="text-lg font-semibold">{s.label}</h2>
                  {rows.length === 0 ? <p className="text-sm text-muted-foreground">Nothing saved here yet.</p> : <ul className="space-y-2">{rows.map((r) => <ProfileItem key={r._id} item={r} />)}</ul>}
                </section>
              );
            })
          )}
        </TabsContent>


        <TabsContent value="reflections" className="space-y-4">
          <div className="space-y-2 rounded-2xl border bg-card p-4">
            <p className="font-semibold">Write a reflection</p>
            <Textarea rows={3} value={note} maxLength={1000} onChange={(e) => setNote(e.target.value)} placeholder="A thought, a question, a lesson, an impression to discern later..." aria-label="New reflection" />
            <div className="flex flex-wrap items-center gap-2">
              <Select value={section} onValueChange={(x) => setSection(x as SectionId)}>
                <SelectTrigger className="w-full sm:w-72" aria-label="Profile section"><SelectValue /></SelectTrigger>
                <SelectContent>{SECTIONS.map((s) => <SelectItem key={s.id} value={s.id}>{s.label}</SelectItem>)}</SelectContent>
              </Select>
              <Button disabled={!note.trim()} onClick={saveNote}>Save reflection</Button>
            </div>
          </div>
          {data.items.length === 0 ? <p className="text-sm text-muted-foreground">No reflections yet.</p> : <ul className="space-y-2">{data.items.map((r) => <ProfileItem key={r._id} item={r} showSection />)}</ul>}
        </TabsContent>
        <TabsContent value="lecturer"><ReferralTab items={data.items} /></TabsContent>
      </Tabs>
    </div>
  );
}

export default function BowoProfilePage() {
  return <RequireAuth><Profile /></RequireAuth>;
}
