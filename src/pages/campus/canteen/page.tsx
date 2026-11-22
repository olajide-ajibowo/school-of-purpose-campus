import { Link } from "react-router-dom";
import { useMutation, useQuery } from "convex/react";
import { ConvexError } from "convex/values";
import { ArrowLeft, Utensils } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/convex/_generated/api.js";
import { Button } from "@/components/ui/button.tsx";
import NoticeBoard from "./_components/notice-board.tsx";
import { Skeleton } from "@/components/ui/skeleton.tsx";

export default function CanteenPage() {
  const table = useQuery(api.campus.canteen.myTable, {});
  const join = useMutation(api.campus.canteen.join);
  const leave = useMutation(api.campus.canteen.leave);

  const run = async (fn: () => Promise<unknown>) => {
    try {
      await fn();
    } catch (e) {
      toast.error(e instanceof ConvexError ? (e.data as { message: string }).message : "Something went wrong");
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <Link to="/campus" className="mb-2 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
          <ArrowLeft className="size-4" /> Campus
        </Link>
        <h1 className="text-3xl font-semibold">Canteen</h1>
        <p className="text-muted-foreground">Share a lunch table with a fellow student each week.</p>
      </div>
      {table === undefined ? (
        <Skeleton className="h-40 w-full" />
      ) : (
        <div className="space-y-3 rounded-2xl border border-foreground/10 bg-card/60 shadow-[0_1px_2px_rgb(0_0_0/0.05),0_8px_24px_-10px_rgb(0_0_0/0.2),0_28px_56px_-28px_rgb(0_0_0/0.25)] backdrop-blur-xl p-6">
          <Utensils className="size-8 text-primary" />
          {table.status === "none" && (
            <>
              <p>Take a seat to be paired with another student for the week of {table.weekKey}.</p>
              <Button onClick={() => run(() => join({}))}>Take a seat</Button>
            </>
          )}
          {table.status === "waiting" && (
            <>
              <p>You have a seat. Waiting for someone to join your table...</p>
              <Button variant="secondary" onClick={() => run(() => leave({}))}>Leave table</Button>
            </>
          )}
          {table.status === "paired" && (
            <>
              <p>
                This week you are sharing lunch with{" "}
                <span className="font-serif text-xl font-semibold">{table.partnerName ?? "a fellow student"}</span>.
              </p>
              <p className="text-sm text-muted-foreground">Say hello and share what you are learning.</p>
              <Button variant="secondary" onClick={() => run(() => leave({}))}>Leave table</Button>
            </>
          )}
        </div>
      )}
      <NoticeBoard />
    </div>
  );
}
