import { useState } from "react";
import { motion } from "motion/react";
import { Track } from "livekit-client";
import {
  GridLayout,
  LiveKitRoom,
  ParticipantTile,
  RoomAudioRenderer,
  StartAudio,
  useLocalParticipant,
  useParticipants,
  useTracks,
} from "@livekit/components-react";
import "@livekit/components-styles";
import { Circle, Hand, LogOut, MessageCircleQuestion, Mic, MicOff, MonitorUp, Square, Users, Video, VideoOff, X } from "lucide-react";
import { toast } from "sonner";
import type { Id } from "@/convex/_generated/dataModel.d.ts";
import { Button } from "@/components/ui/button.tsx";
import { cn } from "@/lib/utils.ts";
import PeoplePanel from "./people-panel.tsx";
import { handUp } from "../_lib/participants.ts";
import QuestionsPanel from "./questions-panel.tsx";
import { useClassRecorder } from "../_hooks/use-class-recorder.ts";

export type Ticket = { serverUrl: string; token: string; isStaff: boolean };
export type JoinMode = "camera" | "avatar" | "audio";
type Panel = "questions" | "people" | null;

const clock = (s: number) => `${Math.floor(s / 3600) ? `${Math.floor(s / 3600)}:` : ""}${String(Math.floor((s % 3600) / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;

function ToolButton({ on, label, onClick, children, danger, disabled }: { on?: boolean; label: string; onClick: () => void; children: React.ReactNode; danger?: boolean; disabled?: boolean }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      aria-pressed={on}
      title={label}
      className={cn(
        "flex size-11 cursor-pointer items-center justify-center rounded-full transition-colors disabled:cursor-not-allowed disabled:opacity-40 sm:size-12",
        danger ? "bg-red-500 text-white hover:bg-red-600" : on ? "bg-white text-neutral-900 hover:bg-white/90" : "bg-white/10 text-white hover:bg-white/20",
      )}
    >
      {children}
    </button>
  );
}

function Stage() {
  const tracks = useTracks(
    [
      { source: Track.Source.Camera, withPlaceholder: true },
      { source: Track.Source.ScreenShare, withPlaceholder: false },
    ],
    { onlySubscribed: false },
  );
  const screen = tracks.find((t) => t.source === Track.Source.ScreenShare);
  const cameras = tracks.filter((t) => t.source === Track.Source.Camera);
  if (screen) {
    // A shared screen takes the stage; faces move to a strip beside it.
    return (
      <div className="flex h-full flex-col gap-2 lg:flex-row">
        <div className="min-h-0 flex-1"><ParticipantTile trackRef={screen} className="h-full" /></div>
        <div className="flex h-28 gap-2 overflow-x-auto lg:h-auto lg:w-56 lg:flex-col lg:overflow-y-auto">
          {cameras.map((t) => <ParticipantTile key={t.participant.identity} trackRef={t} className="aspect-video w-44 shrink-0 lg:w-full" />)}
        </div>
      </div>
    );
  }
  return (
    <GridLayout tracks={cameras} className="h-full">
      <ParticipantTile />
    </GridLayout>
  );
}

function Room({ sessionId, title, isStaff, onLeave }: { sessionId: Id<"sessions">; title: string; isStaff: boolean; onLeave: () => void }) {
  const { localParticipant: me, isMicrophoneEnabled, isCameraEnabled, isScreenShareEnabled } = useLocalParticipant();
  const people = useParticipants();
  const [panel, setPanel] = useState<Panel>(null);
  const recorder = useClassRecorder(sessionId, me);
  const raised = handUp(me);
  const hands = people.filter(handUp).length;
  const recordingBy = people.find((p) => p.attributes.recording === "1");

  const toggle = async (fn: () => Promise<unknown>, what: string) => {
    try {
      await fn();
    } catch {
      toast.error(`Could not turn on your ${what}. Allow access in your browser's site settings, then try again.`);
    }
  };
  const toggleHand = () => void me.setAttributes(raised ? { hand: "", handAt: "" } : { hand: "up", handAt: String(Date.now()) });
  const showPanel = (p: Exclude<Panel, null>) => setPanel((cur) => (cur === p ? null : p));
  const leave = () => {
    if (recorder.phase === "recording") recorder.stop();
    onLeave();
  };

  return (
    <div className="flex h-full flex-col">
      <header className="flex items-center gap-3 px-4 py-3">
        <div className="min-w-0 flex-1">
          <p className="truncate font-serif text-lg font-semibold text-white">{title}</p>
          <p className="text-xs text-white/60">{people.length} in class{hands > 0 && ` · ${hands} hand${hands > 1 ? "s" : ""} raised`}</p>
        </div>
        {recordingBy && (
          <span className="flex items-center gap-1.5 rounded-full bg-red-500/20 px-3 py-1 text-xs font-medium text-red-200" role="status">
            <Circle className="size-2.5 animate-pulse fill-red-500 text-red-500" /> Recording{recorder.phase === "recording" && ` ${clock(recorder.seconds)}`}
          </span>
        )}
        {recorder.phase === "saving" && <span className="rounded-full bg-white/10 px-3 py-1 text-xs text-white/80">Saving recording...</span>}
      </header>

      <div className="flex min-h-0 flex-1 gap-3 px-3">
        <div className="min-w-0 flex-1"><Stage /></div>
        {panel && (
          <motion.aside
            initial={{ opacity: 0, x: 16 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.2, ease: "easeOut" }}
            className="fixed inset-x-0 bottom-20 top-16 z-20 mx-3 flex flex-col overflow-hidden rounded-2xl border border-white/10 bg-neutral-900/95 text-white backdrop-blur md:static md:mx-0 md:w-80"
          >
            <div className="flex items-center justify-between border-b border-white/10 px-4 py-3">
              <p className="font-semibold">{panel === "questions" ? "Questions" : `People (${people.length})`}</p>
              <button type="button" onClick={() => setPanel(null)} aria-label="Close panel" className="cursor-pointer rounded-full p-1 hover:bg-white/10"><X className="size-4" /></button>
            </div>
            <div className="min-h-0 flex-1">
              {panel === "questions" ? <QuestionsPanel sessionId={sessionId} isStaff={isStaff} /> : <PeoplePanel people={people} />}
            </div>
          </motion.aside>
        )}
      </div>

      <footer className="flex flex-wrap items-center justify-center gap-2 px-3 py-3 sm:gap-3">
        <ToolButton on={isMicrophoneEnabled} label={isMicrophoneEnabled ? "Mute microphone" : "Unmute microphone"} onClick={() => void toggle(() => me.setMicrophoneEnabled(!isMicrophoneEnabled), "microphone")}>
          {isMicrophoneEnabled ? <Mic className="size-5" /> : <MicOff className="size-5" />}
        </ToolButton>
        <ToolButton on={isCameraEnabled} label={isCameraEnabled ? "Turn camera off" : "Turn camera on"} onClick={() => void toggle(() => me.setCameraEnabled(!isCameraEnabled), "camera")}>
          {isCameraEnabled ? <Video className="size-5" /> : <VideoOff className="size-5" />}
        </ToolButton>
        <span className="hidden sm:contents">
          <ToolButton on={isScreenShareEnabled} label={isScreenShareEnabled ? "Stop sharing screen" : "Share screen"} onClick={() => void toggle(() => me.setScreenShareEnabled(!isScreenShareEnabled), "screen share")}>
            <MonitorUp className="size-5" />
          </ToolButton>
        </span>
        <ToolButton on={raised} label={raised ? "Lower hand" : "Raise hand"} onClick={toggleHand}>
          <Hand className="size-5" />
        </ToolButton>
        <ToolButton on={panel === "questions"} label="Questions" onClick={() => showPanel("questions")}>
          <MessageCircleQuestion className="size-5" />
        </ToolButton>
        <ToolButton on={panel === "people"} label="People" onClick={() => showPanel("people")}>
          <span className="relative">
            <Users className="size-5" />
            {hands > 0 && <span className="absolute -right-2 -top-2 flex size-4 items-center justify-center rounded-full bg-amber-400 text-[10px] font-bold text-neutral-900">{hands}</span>}
          </span>
        </ToolButton>
        {isStaff && recorder.supported && (
          <ToolButton
            on={recorder.phase === "recording"}
            label={recorder.phase === "recording" ? "Stop recording" : "Record class"}
            disabled={recorder.phase === "saving" || (!!recordingBy && recordingBy.identity !== me.identity)}
            onClick={() => (recorder.phase === "recording" ? recorder.stop() : void recorder.start())}
          >
            {recorder.phase === "recording" ? <Square className="size-4 fill-red-500 text-red-500" /> : <Circle className="size-5 fill-red-500 text-red-500" />}
          </ToolButton>
        )}
        <ToolButton danger label="Leave class" onClick={leave}><LogOut className="size-5" /></ToolButton>
      </footer>
      <RoomAudioRenderer />
      <StartAudio label="Tap to hear the class" className="fixed left-1/2 top-20 z-30 -translate-x-1/2 rounded-full bg-white px-4 py-2 text-sm font-medium text-neutral-900 shadow-lg" />
    </div>
  );
}

export default function LiveRoom({ sessionId, title, ticket, mode, onLeave }: { sessionId: Id<"sessions">; title: string; ticket: Ticket; mode: JoinMode; onLeave: () => void }) {
  return (
    <LiveKitRoom
      serverUrl={ticket.serverUrl}
      token={ticket.token}
      connect
      // Students start muted so a big class stays quiet; lecturers start with the microphone on.
      audio={ticket.isStaff}
      video={mode === "camera" ? { resolution: { width: 640, height: 360, frameRate: 24 } } : false}
      options={{ adaptiveStream: true, dynacast: true }}
      onDisconnected={onLeave}
      onMediaDeviceFailure={() => toast.error("We could not reach your camera or microphone. You can still listen and ask questions.")}
      onError={() => toast.error("The connection to the classroom dropped. Please rejoin.")}
      data-lk-theme="default"
      className="fixed inset-0 z-50 bg-[radial-gradient(ellipse_at_top,_oklch(0.3_0.1_305),_oklch(0.14_0.04_305))]"
    >
      <Room sessionId={sessionId} title={title} isStaff={ticket.isStaff} onLeave={onLeave} />
    </LiveKitRoom>
  );
}
