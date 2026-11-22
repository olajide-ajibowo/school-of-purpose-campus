import { useRef, useState } from "react";
import type { LocalParticipant } from "livekit-client";
import { ParticipantEvent, Track } from "livekit-client";
import { useMutation } from "convex/react";
import { toast } from "sonner";
import { api } from "@/convex/_generated/api.js";
import type { Id } from "@/convex/_generated/dataModel.d.ts";
import { errorMessage } from "@/hooks/use-action.ts";

// Long classes are split so a single file stays a sensible size to upload.
const MAX_SECONDS = 3 * 3600;
type Phase = "idle" | "recording" | "saving";
type TabCaptureOptions = DisplayMediaStreamOptions & { preferCurrentTab?: boolean; selfBrowserSurface?: "include" | "exclude" };

function pickType() {
  const types = ["video/webm;codecs=vp9,opus", "video/webm;codecs=vp8,opus", "video/webm", "video/mp4"];
  return types.find((t) => MediaRecorder.isTypeSupported(t)) ?? "";
}

// Records the classroom tab (everyone's video and sound) plus the lecturer's own microphone.
export function useClassRecorder(sessionId: Id<"sessions">, me: LocalParticipant) {
  const getUrl = useMutation(api.live.classroom.generateRecordingUploadUrl);
  const save = useMutation(api.live.classroom.saveRecording);
  const [phase, setPhase] = useState<Phase>("idle");
  const [seconds, setSeconds] = useState(0);
  const parts = useRef<{ recorder: MediaRecorder; streams: MediaStream[]; audio: AudioContext; timer: number; startedAt: number } | null>(null);
  const supported = typeof MediaRecorder !== "undefined" && !!navigator.mediaDevices?.getDisplayMedia;

  const upload = async (blob: Blob, durationSec: number) => {
    setPhase("saving");
    try {
      const target = await getUrl({});
      const res = await fetch(target, { method: "POST", headers: { "Content-Type": blob.type.split(";")[0] || "video/webm" }, body: blob });
      if (!res.ok) throw new Error("upload");
      const { storageId } = (await res.json()) as { storageId: Id<"_storage"> };
      await save({ sessionId, storageId, durationSec });
      toast.success("Recording saved. Students can watch it from the class page.");
    } catch (e) {
      toast.error(e instanceof Error && e.message === "upload" ? "The recording could not be uploaded. Check your connection." : errorMessage(e));
    } finally {
      setPhase("idle");
      setSeconds(0);
    }
  };

  const stop = () => parts.current?.recorder.state === "recording" && parts.current.recorder.stop();

  const start = async () => {
    if (!supported) {
      toast.error("Recording needs a desktop browser such as Chrome or Edge.");
      return;
    }
    let display: MediaStream;
    try {
      const opts: TabCaptureOptions = { video: { frameRate: 15 }, audio: true, preferCurrentTab: true, selfBrowserSurface: "include" };
      display = await navigator.mediaDevices.getDisplayMedia(opts);
    } catch {
      toast.error("Recording was not started. Choose this tab and allow sharing to record.");
      return;
    }
    // Mix the tab sound (students) with the lecturer's microphone, which a tab capture leaves out.
    const audio = new AudioContext();
    const mix = audio.createMediaStreamDestination();
    if (display.getAudioTracks().length) audio.createMediaStreamSource(new MediaStream(display.getAudioTracks())).connect(mix);
    const mixed = new Set<string>();
    const addMic = () => {
      const mic = me.getTrackPublication(Track.Source.Microphone)?.track?.mediaStreamTrack;
      if (!mic || mixed.has(mic.id)) return;
      mixed.add(mic.id);
      audio.createMediaStreamSource(new MediaStream([mic])).connect(mix);
    };
    addMic();
    // The lecturer may unmute only after recording has started.
    me.on(ParticipantEvent.LocalTrackPublished, addMic);
    me.on(ParticipantEvent.TrackUnmuted, addMic);
    const stream = new MediaStream([...display.getVideoTracks(), ...mix.stream.getAudioTracks()]);

    const type = pickType();
    const recorder = new MediaRecorder(stream, { mimeType: type || undefined, videoBitsPerSecond: 1_000_000 });
    const chunks: Blob[] = [];
    recorder.ondataavailable = (e) => e.data.size && chunks.push(e.data);
    recorder.onstop = () => {
      const p = parts.current;
      parts.current = null;
      if (!p) return;
      window.clearInterval(p.timer);
      me.off(ParticipantEvent.LocalTrackPublished, addMic);
      me.off(ParticipantEvent.TrackUnmuted, addMic);
      p.streams.forEach((s) => s.getTracks().forEach((t) => t.stop()));
      void p.audio.close();
      // The lecturer may already have left the room, so this can fail harmlessly.
      me.setAttributes({ recording: "" }).catch(() => undefined);
      const duration = Math.round((performance.now() - p.startedAt) / 1000);
      if (chunks.length) void upload(new Blob(chunks, { type: recorder.mimeType || "video/webm" }), duration);
      else setPhase("idle");
    };
    // Ending the browser's own "Stop sharing" also ends the recording.
    display.getVideoTracks()[0]?.addEventListener("ended", stop);
    const startedAt = performance.now();
    const timer = window.setInterval(() => {
      const s = Math.round((performance.now() - startedAt) / 1000);
      setSeconds(s);
      if (s >= MAX_SECONDS) stop();
    }, 1000);
    parts.current = { recorder, streams: [display, stream], audio, timer, startedAt };
    recorder.start(5000);
    setPhase("recording");
    // Everyone in the room sees that the class is being recorded.
    me.setAttributes({ recording: "1" }).catch(() => undefined);
  };

  return { phase, seconds, supported, start, stop };
}
