import { useState } from "react";
import { Link } from "react-router-dom";
import { useMutation, useQuery } from "convex/react";
import { ConvexError } from "convex/values";
import { ArrowLeft, BedDouble } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/convex/_generated/api.js";
import { Badge } from "@/components/ui/badge.tsx";
import { Button } from "@/components/ui/button.tsx";
import { Input } from "@/components/ui/input.tsx";
import { Textarea } from "@/components/ui/textarea.tsx";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty.tsx";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog.tsx";
import { useViewer } from "@/hooks/use-viewer.ts";

const GLASS = "rounded-2xl border border-foreground/10 bg-card/60 p-5 shadow-[0_8px_24px_-10px_rgb(0_0_0/0.2)] backdrop-blur-xl";

function fail(e: unknown) {
  toast.error(e instanceof ConvexError ? (e.data as { message: string }).message : "Something went wrong");
}

function SubmitDialog() {
  const submit = useMutation(api.campus.accommodation.submit);
  const [open, setOpen] = useState(false);
  const [f, setF] = useState({ title: "", description: "", location: "", price: "", contact: "" });
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setF({ ...f, [k]: e.target.value });
  const send = async () => {
    try {
      await submit(f);
      toast.success("Sent for review. It will appear once an administrator approves it.");
      setOpen(false);
      setF({ title: "", description: "", location: "", price: "", contact: "" });
    } catch (e) { fail(e); }
  };
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild><Button>List accommodation</Button></DialogTrigger>
      <DialogContent>
        <DialogHeader><DialogTitle>List accommodation</DialogTitle></DialogHeader>
        <div className="space-y-2">
          <Input value={f.title} onChange={set("title")} placeholder="Title" />
          <Input value={f.location} onChange={set("location")} placeholder="Location" />
          <Input value={f.price} onChange={set("price")} placeholder="Price (optional, as you want it shown)" />
          <Input value={f.contact} onChange={set("contact")} placeholder="How students should contact you" />
          <Textarea value={f.description} onChange={set("description")} placeholder="Description" />
          <Button onClick={send}>Submit for review</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function Pending() {
  const pending = useQuery(api.campus.accommodation.pending, {});
  const review = useMutation(api.campus.accommodation.review);
  if (!pending || pending.length === 0) return null;
  return (
    <div className="space-y-3">
      <h2 className="text-xl font-semibold">Waiting for your review</h2>
      {pending.map((l) => (
        <div key={l._id} className={GLASS}>
          <p className="font-semibold">{l.title} <span className="font-normal text-muted-foreground">- {l.location}</span></p>
          <p className="text-sm text-muted-foreground">{l.description}</p>
          <p className="text-sm">Price: {l.price || "Not stated"} | Contact: {l.contact}</p>
          <div className="mt-2 flex gap-2">
            <Button onClick={() => review({ listingId: l._id, approve: true })}>Approve</Button>
            <Button variant="destructive" onClick={() => review({ listingId: l._id, approve: false })}>Reject</Button>
          </div>
        </div>
      ))}
    </div>
  );
}

export default function AccommodationPage() {
  const listings = useQuery(api.campus.accommodation.approved, {});
  const mine = useQuery(api.campus.accommodation.mine, {});
  const remove = useMutation(api.campus.accommodation.remove);
  const { isAdmin } = useViewer();
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <Link to="/campus/hostels" className="mb-2 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
            <ArrowLeft className="size-4" /> Hostels
          </Link>
          <h1 className="text-3xl font-semibold">Virtual Accommodation</h1>
          <p className="text-muted-foreground">Places to stay, listed by members and approved by the school.</p>
        </div>
        <SubmitDialog />
      </div>
      {isAdmin && <Pending />}
      {listings === undefined ? <Skeleton className="h-32" /> : listings.length === 0 ? (
        <Empty>
          <EmptyHeader>
            <EmptyMedia variant="icon"><BedDouble /></EmptyMedia>
            <EmptyTitle>No approved listings yet</EmptyTitle>
            <EmptyDescription>Listings appear here after an administrator approves them.</EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {listings.map((l) => (
            <div key={l._id} className={GLASS}>
              <p className="text-lg font-semibold">{l.title}</p>
              <p className="text-sm text-muted-foreground">{l.location}</p>
              <p className="mt-2 text-sm">{l.description}</p>
              <p className="mt-2 text-sm"><span className="font-semibold">Price:</span> {l.price || "Ask the owner"}</p>
              <p className="text-sm"><span className="font-semibold">Contact:</span> {l.contact}</p>
            </div>
          ))}
        </div>
      )}
      {mine && mine.length > 0 && (
        <div className="space-y-2">
          <h2 className="text-xl font-semibold">My listings</h2>
          {mine.map((l) => (
            <div key={l._id} className={`${GLASS} flex items-center justify-between gap-3`}>
              <div className="min-w-0">
                <p className="truncate font-medium">{l.title}</p>
                <Badge variant={l.status === "approved" ? "default" : "secondary"}>{l.status}</Badge>
              </div>
              <Button variant="ghost" size="sm" onClick={() => remove({ listingId: l._id })}>Delete</Button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
