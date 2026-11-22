import { useRef, useState } from "react";
import { useMutation } from "convex/react";
import { unzip } from "fflate";
import type { FunctionReturnType } from "convex/server";
import { api } from "@/convex/_generated/api.js";
import type { Id } from "@/convex/_generated/dataModel.d.ts";
import { errorMessage } from "@/hooks/use-action.ts";
import { parseUploadName, type ParsedName } from "@/convex/lib/uploadNames.ts";

export type Board = FunctionReturnType<typeof api.academics.uploads.board>;

export type QueueStatus = "ready" | "uploading" | "saving" | "done" | "failed";

export type QueueItem = {
  id: string;
  file: File;
  parsed: ParsedName;
  flags: string[];
  replaces: boolean;
  status: QueueStatus;
  progress: number;
  error: string | null;
};

export function formatSize(bytes: number) {
  if (bytes >= 1024 ** 3) return `${(bytes / 1024 ** 3).toFixed(1)} GB`;
  if (bytes >= 1024 ** 2) return `${(bytes / 1024 ** 2).toFixed(1)} MB`;
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

// Upload two files at a time: fast enough, and a big video does not block small notes.
const PARALLEL = 2;

const isJunk = (name: string) => {
  const base = name.split("/").pop() ?? "";
  return name.endsWith("/") || name.startsWith("__MACOSX") || base.startsWith(".") || !base;
};

function unzipFile(file: File): Promise<File[]> {
  return file.arrayBuffer().then(
    (buf) =>
      new Promise((resolve, reject) => {
        unzip(new Uint8Array(buf), (err, entries) => {
          if (err) return reject(err);
          resolve(
            Object.entries(entries)
              .filter(([name]) => !isJunk(name))
              .map(([name, data]) => new File([data], name.split("/").pop() ?? name)),
          );
        });
      }),
  );
}

// The server-side target a file writes to; two files with the same target would overwrite each other.
const targetKey = (p: ParsedName) => (p.ok ? `${p.code}:${p.kind}:${p.kind === "resource" ? p.slot : ""}` : null);

export function checkItems(items: QueueItem[], board: Board | undefined): QueueItem[] {
  const units = new Map(board?.courses.flatMap((c) => c.units.map((u) => [u.code ?? "", u] as const)) ?? []);
  const courses = new Map(board?.courses.map((c) => [c.code, c] as const) ?? []);
  const counts = new Map<string, number>();
  for (const it of items) {
    const key = targetKey(it.parsed);
    if (key) counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  return items.map((it) => {
    if (it.status === "done") return it;
    const p = it.parsed;
    const flags: string[] = [];
    let replaces = false;
    if (!p.ok) flags.push(p.problem);
    else if (p.kind === "resource") {
      const course = courses.get(p.code);
      if (!course) flags.push(`There is no course ${p.code}`);
      else replaces = Boolean(course.resources.find((r) => r.slot === p.slot)?.fileName);
    } else {
      const unit = units.get(p.code);
      if (!unit) flags.push(`There is no lesson ${p.code}`);
      else replaces = unit.files[p.kind];
    }
    if (it.file.size === 0) flags.push("The file is empty");
    const key = targetKey(p);
    if (key && (counts.get(key) ?? 0) > 1) flags.push("Another file in this batch has the same lesson and type");
    return { ...it, flags, replaces };
  });
}

function postFile(url: string, file: File, onProgress: (pct: number) => void): Promise<Id<"_storage">> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", url);
    xhr.setRequestHeader("Content-Type", file.type || "application/octet-stream");
    xhr.upload.onprogress = (e) => e.lengthComputable && onProgress(Math.round((e.loaded / e.total) * 100));
    xhr.onload = () => {
      if (xhr.status < 200 || xhr.status >= 300) return reject(new Error(`Upload failed (${xhr.status})`));
      try {
        resolve((JSON.parse(xhr.responseText) as { storageId: Id<"_storage"> }).storageId);
      } catch {
        reject(new Error("Upload failed: unexpected reply"));
      }
    };
    xhr.onerror = () => reject(new Error("Network error. Check the connection and retry."));
    xhr.send(file);
  });
}

export function useUploader(board: Board | undefined) {
  const [raw, setRaw] = useState<QueueItem[]>([]);
  const [reading, setReading] = useState(false);
  const [running, setRunning] = useState(false);
  const batchRef = useRef<Id<"uploadBatches"> | null>(null);
  const generateUrl = useMutation(api.academics.uploads.generateUploadUrl);
  const startBatch = useMutation(api.academics.uploads.startBatch);
  const saveFile = useMutation(api.academics.uploads.saveFile);

  // Flags are derived from the live board so they stay correct as other uploads land.
  const items = checkItems(raw, board);
  const patch = (id: string, change: Partial<QueueItem>) => setRaw((list) => list.map((it) => (it.id === id ? { ...it, ...change } : it)));

  const addFiles = async (files: File[]) => {
    setReading(true);
    try {
      const expanded: File[] = [];
      for (const f of files) {
        if (f.name.toLowerCase().endsWith(".zip")) expanded.push(...(await unzipFile(f)));
        else expanded.push(f);
      }
      const added = expanded.map(
        (file): QueueItem => ({
          id: crypto.randomUUID(),
          file,
          parsed: parseUploadName(file.name),
          flags: [],
          replaces: false,
          status: "ready",
          progress: 0,
          error: null,
        }),
      );
      setRaw((list) => [...list.filter((it) => it.status !== "done"), ...added]);
    } catch {
      setReading(false);
      throw new Error("That ZIP could not be opened");
    }
    setReading(false);
  };

  const remove = (id: string) => setRaw((list) => list.filter((it) => it.id !== id));
  const clear = () => setRaw((list) => list.filter((it) => it.status === "uploading" || it.status === "saving"));

  const uploadOne = async (it: QueueItem, batchId: Id<"uploadBatches">) => {
    const p = it.parsed;
    if (!p.ok) return;
    patch(it.id, { status: "uploading", progress: 0, error: null });
    try {
      const base = { batchId, code: p.code, kind: p.kind, fileName: it.file.name, size: it.file.size };
      if (p.kind === "noteText") {
        patch(it.id, { status: "saving", progress: 100 });
        await saveFile({ ...base, text: await it.file.text() });
      } else {
        // A fresh URL per file: upload URLs expire after an hour.
        const url = await generateUrl();
        const storageId = await postFile(url, it.file, (progress) => patch(it.id, { progress }));
        patch(it.id, { status: "saving", progress: 100 });
        await saveFile({ ...base, storageId, slot: p.kind === "resource" ? p.slot : undefined });
      }
      patch(it.id, { status: "done" });
    } catch (e) {
      patch(it.id, { status: "failed", error: e instanceof Error && !("data" in e) ? e.message : errorMessage(e) });
    }
  };

  const ensureBatch = async () => {
    batchRef.current ??= await startBatch();
    return batchRef.current;
  };

  const confirm = async () => {
    const todo = items.filter((it) => it.status === "ready" && it.flags.length === 0);
    if (!todo.length) return;
    setRunning(true);
    try {
      batchRef.current = null;
      const batchId = await ensureBatch();
      const queue = [...todo];
      const worker = async () => {
        for (let next = queue.shift(); next; next = queue.shift()) await uploadOne(next, batchId);
      };
      await Promise.all(Array.from({ length: PARALLEL }, worker));
    } finally {
      setRunning(false);
    }
  };

  const retry = async (id: string) => {
    const it = items.find((x) => x.id === id);
    if (!it || it.flags.length) return;
    await uploadOne(it, await ensureBatch());
  };

  return { items, reading, running, addFiles, remove, clear, confirm, retry };
}
