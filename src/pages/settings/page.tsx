import { Link } from "react-router-dom";
import { useQuery } from "convex/react";
import { Bell, Wallet } from "lucide-react";
import { api } from "@/convex/_generated/api.js";
import { Button } from "@/components/ui/button.tsx";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import NotificationPrefs from "@/components/notification-prefs.tsx";
import PushSettings from "../notifications/_components/push-settings.tsx";
import AccountCard from "./_components/account-card.tsx";
import ProfileForm from "./_components/profile-form.tsx";
import AppearanceCard from "./_components/appearance-card.tsx";
import DeleteAccountCard from "./_components/delete-account-card.tsx";

const GLASS = "rounded-2xl border border-foreground/10 bg-card/60 p-5 backdrop-blur-xl";

export default function SettingsPage() {
  const profile = useQuery(api.users.myProfile, {});
  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <h1 className="text-3xl font-semibold">Profile and settings</h1>
        <p className="text-muted-foreground">Your details, notifications and account in one place.</p>
      </div>
      {profile === undefined || profile === null ? <Skeleton className="h-72 rounded-2xl" /> : (
        <>
          <ProfileForm profile={profile} />
          <AccountCard profile={profile} />
        </>
      )}
      <AppearanceCard className={GLASS} />
      <NotificationPrefs className={GLASS} />
      <PushSettings className={GLASS} />
      <div className="flex flex-wrap gap-2">
        <Button asChild variant="secondary"><Link to="/notifications"><Bell className="size-4" /> See my notifications</Link></Button>
        <Button asChild variant="secondary"><Link to="/payments"><Wallet className="size-4" /> My payments and receipts</Link></Button>
      </div>
      {profile && <DeleteAccountCard className={GLASS} isStaff={["lecturer", "admin", "owner"].includes(profile.role ?? "")} />}
    </div>
  );
}
