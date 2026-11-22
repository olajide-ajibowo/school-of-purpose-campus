import type { Id } from "@/convex/_generated/dataModel.d.ts";

const MAX_BYTES = 25 * 1024 * 1024;

// Uploads one student file to Convex storage and returns its id.
export async function uploadFile(getUrl: () => Promise<string>, file: File): Promise<Id<"_storage">> {
  if (file.size > MAX_BYTES) throw new Error("Files must be under 25 MB");
  const url = await getUrl();
  const res = await fetch(url, { method: "POST", headers: { "Content-Type": file.type || "application/octet-stream" }, body: file });
  if (!res.ok) throw new Error("Upload failed. Check your connection and try again.");
  return ((await res.json()) as { storageId: Id<"_storage"> }).storageId;
}
