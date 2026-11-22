import { useQuery } from "convex/react";
import { api } from "@/convex/_generated/api.js";
import RequireAuth from "@/components/require-auth.tsx";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs.tsx";
import Feed from "./_components/feed.tsx";
import Messages from "./_components/messages.tsx";

function Square() {
  const unread = useQuery(api.square.messages.unreadCount, {});
  return (
    <div className="mx-auto max-w-3xl space-y-6 px-4 py-8">
      <div>
        <h1 className="text-3xl font-semibold">Student Square</h1>
        <p className="text-muted-foreground">Share, encourage and connect with fellow students.</p>
      </div>
      <Tabs defaultValue="feed">
        <TabsList>
          <TabsTrigger value="feed">Community</TabsTrigger>
          <TabsTrigger value="messages">Messages{unread ? ` (${unread})` : ""}</TabsTrigger>
        </TabsList>
        <TabsContent value="feed"><Feed /></TabsContent>
        <TabsContent value="messages"><Messages /></TabsContent>
      </Tabs>
    </div>
  );
}

export default function SquarePage() {
  return <RequireAuth><Square /></RequireAuth>;
}
