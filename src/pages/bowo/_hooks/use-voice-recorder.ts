import { useEffect, useRef, useState } from "react";

const MAX_SECONDS = 180;
// Safari records mp4; Chrome, Edge and Firefox record webm.
const TYPES = ["audio/webm;codecs=opus", "audio/webm", "audio/mp4", "audio/ogg"];

export type RecorderState = "idle" | "asking" | "recording";

export function useVoiceRecorder(onDone: (blob: Blob, seconds: number) => void) {
  const [state, setState] = useState<RecorderState>("idle");
  const [seconds, setSeconds] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const recorder = useRef<MediaRecorder | null>(null);
  const cancelled = useRef(false);
  const startedAt = useRef(0);
  const supported = typeof window !== "undefined" && "MediaRecorder" in window && !!navigator.mediaDevices?.getUserMedia;

  // Ticks the timer and stops at the limit. Cleans up the microphone if the page closes mid-recording.
  useEffect(() => {
    if (state !== "recording") return;
    const t = window.setInterval(() => {
      const s = Math.floor((Date.now() - startedAt.current) / 1000);
      setSeconds(s);
      if (s >= MAX_SECONDS) recorder.current?.stop();
    }, 250);
    return () => window.clearInterval(t);
  }, [state]);

  useEffect(() => () => {
    cancelled.current = true;
    recorder.current?.stream.getTracks().forEach((tr) => tr.stop());
  }, []);

  const start = async () => {
    if (!supported) return setError("Voice notes are not supported in this browser.");
    setError(null);
    setState("asking");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mimeType = TYPES.find((t) => MediaRecorder.isTypeSupported(t));
      const rec = new MediaRecorder(stream, mimeType ? { mimeType } : undefined);
      const chunks: Blob[] = [];
      cancelled.current = false;
      rec.ondataavailable = (e) => { if (e.data.size) chunks.push(e.data); };
      rec.onstop = () => {
        stream.getTracks().forEach((tr) => tr.stop());
        recorder.current = null;
        setState("idle");
        const secs = Math.round((Date.now() - startedAt.current) / 1000);
        if (cancelled.current || chunks.length === 0) return;
        if (secs < 1) return setError("That was too short. Hold on a little longer.");
        onDone(new Blob(chunks, { type: rec.mimeType || mimeType || "audio/webm" }), secs);
      };
      recorder.current = rec;
      startedAt.current = Date.now();
      setSeconds(0);
      rec.start(1000);
      setState("recording");
    } catch (e) {
      setState("idle");
      const denied = e instanceof DOMException && (e.name === "NotAllowedError" || e.name === "SecurityError");
      setError(denied
        ? "Microphone access is blocked. Allow the microphone for this site in your browser settings, then try again."
        : "No microphone was found. Check that one is connected and try again.");
    }
  };

  const stop = () => recorder.current?.stop();
  const cancel = () => {
    cancelled.current = true;
    recorder.current?.stop();
  };

  return { state, seconds, maxSeconds: MAX_SECONDS, error, clearError: () => setError(null), supported, start, stop, cancel };
}
