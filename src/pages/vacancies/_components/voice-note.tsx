import { useEffect, useRef, useState } from "react";
import { Mic, Square, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button.tsx";

const LIMIT = 60;

// Records up to a minute of audio in the browser. Nothing is uploaded until the form is sent.
export default function VoiceNote({ value, onChange }: { value: Blob | null; onChange: (b: Blob | null) => void }) {
  const [recording, setRecording] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [error, setError] = useState("");
  const rec = useRef<MediaRecorder | null>(null);
  const timer = useRef<number | undefined>(undefined);
  const url = value ? URL.createObjectURL(value) : null;

  useEffect(() => () => { if (url) URL.revokeObjectURL(url); }, [url]);
  useEffect(() => () => { window.clearInterval(timer.current); rec.current?.stream.getTracks().forEach((t) => t.stop()); }, []);

  const stop = () => {
    window.clearInterval(timer.current);
    if (rec.current?.state === "recording") rec.current.stop();
    setRecording(false);
  };

  const start = async () => {
    setError("");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const chunks: Blob[] = [];
      const r = new MediaRecorder(stream);
      r.ondataavailable = (e) => chunks.push(e.data);
      r.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        onChange(new Blob(chunks, { type: r.mimeType || "audio/webm" }));
      };
      rec.current = r;
      r.start();
      setSeconds(0);
      setRecording(true);
      timer.current = window.setInterval(() => {
        setSeconds((s) => {
          if (s + 1 >= LIMIT) stop();
          return s + 1;
        });
      }, 1000);
    } catch {
      setError("We couldn't reach your microphone. You can skip this step.");
    }
  };

  if (value && url && !recording) {
    return (
      <div className="space-y-3">
        <audio controls src={url} className="w-full" />
        <Button type="button" variant="ghost" size="sm" onClick={() => onChange(null)}><Trash2 className="size-4" />Record again</Button>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-start gap-3">
      <Button
        type="button"
        size="lg"
        variant={recording ? "destructive" : "default"}
        onClick={recording ? stop : start}
        className="h-14 rounded-full px-6 text-base"
        aria-live="polite"
      >
        {recording ? <><Square className="size-5" />Stop · 0:{String(LIMIT - seconds).padStart(2, "0")} left</> : <><Mic className="size-5" />Start recording</>}
      </Button>
      {recording && <div className="h-1.5 w-full max-w-xs overflow-hidden rounded-full bg-muted"><div className="h-full bg-destructive transition-all" style={{ width: `${(seconds / LIMIT) * 100}%` }} /></div>}
      {error && <p className="text-sm text-destructive">{error}</p>}
    </div>
  );
}
