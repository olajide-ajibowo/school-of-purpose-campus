import { useRef, useState } from "react";
import { useMutation } from "convex/react";
import { ConvexError } from "convex/values";
import { Camera, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/convex/_generated/api.js";
import type { Id } from "@/convex/_generated/dataModel.d.ts";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar.tsx";
import { Button } from "@/components/ui/button.tsx";
import { Input } from "@/components/ui/input.tsx";
import { Label } from "@/components/ui/label.tsx";
import { Textarea } from "@/components/ui/textarea.tsx";
import { Spinner } from "@/components/ui/spinner.tsx";

const MAX_PHOTO_BYTES = 5 * 1024 * 1024;
const BIO_MAX = 300;

type Profile = { displayName?: string; name?: string; bio?: string; country?: string; avatarUrl: string | null };

export default function ProfileForm({ profile }: { profile: Profile }) {
  const save = useMutation(api.users.updateProfile);
  const getUrl = useMutation(api.users.generateAvatarUploadUrl);
  const fileRef = useRef<HTMLInputElement>(null);
  const [displayName, setDisplayName] = useState(profile.displayName ?? profile.name ?? "");
  const [bio, setBio] = useState(profile.bio ?? "");
  const [country, setCountry] = useState(profile.country ?? "");
  const [photo, setPhoto] = useState<File | null>(null);
  const [removePhoto, setRemovePhoto] = useState(false);
  const [busy, setBusy] = useState(false);

  const preview = photo ? URL.createObjectURL(photo) : removePhoto ? null : profile.avatarUrl;
  const initials = (displayName || "?").trim().slice(0, 1).toUpperCase();

  const pick = (file: File | undefined) => {
    if (!file) return;
    if (!file.type.startsWith("image/")) return toast.error("Please choose an image file");
    if (file.size > MAX_PHOTO_BYTES) return toast.error("Photos must be under 5 MB");
    setPhoto(file);
    setRemovePhoto(false);
  };

  const submit = async () => {
    if (!displayName.trim()) return toast.error("Please enter a display name");
    setBusy(true);
    try {
      let avatarStorageId: Id<"_storage"> | undefined;
      if (photo) {
        const target = await getUrl({});
        const res = await fetch(target, { method: "POST", headers: { "Content-Type": photo.type }, body: photo });
        if (!res.ok) throw new Error("upload");
        avatarStorageId = ((await res.json()) as { storageId: Id<"_storage"> }).storageId;
      }
      await save({ displayName, bio, country, avatarStorageId, removeAvatar: removePhoto });
      setPhoto(null);
      setRemovePhoto(false);
      toast.success("Profile saved");
    } catch (e) {
      toast.error(e instanceof ConvexError ? (e.data as { message: string }).message : "Could not save your profile");
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="space-y-4 rounded-2xl border border-foreground/10 bg-card/60 p-5 backdrop-blur-xl">
      <h2 className="font-semibold">Your profile</h2>
      <div className="flex items-center gap-4">
        <Avatar className="size-20">
          {preview && <AvatarImage src={preview} alt="Your photo" />}
          <AvatarFallback className="text-2xl">{initials}</AvatarFallback>
        </Avatar>
        <div className="flex flex-wrap gap-2">
          <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={(e) => pick(e.target.files?.[0])} />
          <Button type="button" size="sm" variant="secondary" onClick={() => fileRef.current?.click()}><Camera className="size-4" /> Change photo</Button>
          {preview && <Button type="button" size="sm" variant="ghost" onClick={() => { setPhoto(null); setRemovePhoto(true); }}><Trash2 className="size-4" /> Remove</Button>}
        </div>
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="p-name">Display name</Label>
        <Input id="p-name" value={displayName} maxLength={40} onChange={(e) => setDisplayName(e.target.value)} placeholder="John Smith" />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="p-bio">About me</Label>
        <Textarea id="p-bio" value={bio} maxLength={BIO_MAX} rows={3} onChange={(e) => setBio(e.target.value)} placeholder="A few words about you" />
        <p className="text-right text-xs text-muted-foreground">{bio.length}/{BIO_MAX}</p>
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="p-country">Country</Label>
        <Input id="p-country" value={country} maxLength={60} onChange={(e) => setCountry(e.target.value)} placeholder="Nigeria" />
      </div>
      <Button onClick={submit} disabled={busy}>{busy && <Spinner />} Save profile</Button>
    </section>
  );
}
