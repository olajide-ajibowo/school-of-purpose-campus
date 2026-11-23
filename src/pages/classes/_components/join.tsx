import { useState } from "react";
import { useMutation } from "convex/react";
import { CalendarPlus, ExternalLink } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/convex/_generated/api.js";
import type { Id } from "@/convex/_generated/dataModel.d.ts";
import { meetingProvider } from "@/convex/live/meetingLink.ts";
import { Button } from "@/components/ui/button.tsx";
import { Spinner } from "@/components/ui/spinner.tsx";
import { errorMessage } from "@/hooks/use-action.ts";
import { cn } from "@/lib/utils.ts";

export type ClassTiming = { startsAt: string; durationMin: number };

// Students can join from 15 minutes before the start until the class ends.
export function classState(c: ClassTiming, now = Date.now()): "upcoming" | "open" | "ended" {
  const start = new Date(c.startsAt).getTime();
  if (now < start - 15 * 60_000) return "upcoming";
  if (now <= start + c.durationMin * 60_000) return "open";
  return "ended";
}

export function countdown(startsAt: string, now = Date.now()): string {
  const mins = Math.max(0, Math.round((new Date(startsAt).getTime() - now) / 60_000));
  if (mins < 60) return `in ${mins} min`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `in ${hrs} h ${mins % 60} min`;
  const days = Math.floor(hrs / 24);
  return `in ${days} ${days === 1 ? "day" : "days"}`;
}

// Opens the class's meeting link and notes attendance.
export function JoinButton({ sessionId, meetingUrl, open, className, size = "lg" }: { sessionId: Id<"sessions">; meetingUrl?: string; open: boolean; className?: string; size?: "lg" | "default" }) {
  const recordJoin = useMutation(api.live.sessions.recordLinkJoin);
  const [joining, setJoining] = useState(false);
  if (!meetingUrl) return <Button size={size} disabled className={className}>Link coming soon</Button>;
  const provider = meetingProvider(meetingUrl);
  const join = async () => {
    // Open the tab straight away so phone browsers do not block it as a pop-up.
    const tab = window.open("about:blank", "_blank");
    setJoining(true);
    try {
      const url = await recordJoin({ sessionId });
      if (tab) { tab.opener = null; tab.location.href = url; } else window.location.href = url;
    } catch (e) {
      tab?.close();
      toast.error(errorMessage(e));
    } finally {
      setJoining(false);
    }
  };
  return (
    <Button size={size} disabled={!open || joining} onClick={() => void join()} className={cn(open && "bg-accent text-accent-foreground hover:bg-accent/90", className)}>
      {joining ? <Spinner /> : <ExternalLink className="size-4" />} {open ? `Join on ${provider}` : `Join opens 15 min before`}
    </Button>
  );
}

// Downloads a calendar file so the class lands in the student's phone calendar.
export function CalendarButton({ title, startsAt, durationMin, meetingUrl, className }: { title: string; startsAt: string; durationMin: number; meetingUrl?: string; className?: string }) {
  const stamp = (d: Date) => d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
  const add = () => {
    const start = new Date(startsAt);
    const end = new Date(start.getTime() + durationMin * 60_000);
    const esc = (s: string) => s.replace(/[\\,;]/g, (m) => `\\${m}`).replace(/\n/g, "\\n");
    const ics = [
      "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//School of Purpose//Lecture Hall//EN", "BEGIN:VEVENT",
      `UID:${start.getTime()}-${title.length}@schoolofpurposeglobal.com`, `DTSTAMP:${stamp(new Date())}`,
      `DTSTART:${stamp(start)}`, `DTEND:${stamp(end)}`, `SUMMARY:${esc(`School of Purpose: ${title}`)}`,
      `DESCRIPTION:${esc(`Join from the Lecture Hall on the campus${meetingUrl ? ` or here: ${meetingUrl}` : ""}.`)}`,
      ...(meetingUrl ? [`URL:${meetingUrl}`] : []),
      "BEGIN:VALARM", "TRIGGER:-PT30M", "ACTION:DISPLAY", "DESCRIPTION:Class starts in 30 minutes", "END:VALARM",
      "END:VEVENT", "END:VCALENDAR",
    ].join("\r\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([ics], { type: "text/calendar" }));
    a.download = "school-of-purpose-class.ics";
    a.click();
    URL.revokeObjectURL(a.href);
  };
  return <Button variant="secondary" onClick={add} className={className}><CalendarPlus className="size-4" /> Add to my calendar</Button>;
}
