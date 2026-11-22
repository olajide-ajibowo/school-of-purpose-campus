import { useCallback, useMemo, useState } from "react";
import { useAction } from "convex/react";
import { api } from "@/convex/_generated/api.js";

export const PUSH_SECRET_KEY = "sop.pushSecret";

export type PushStatus = "unsupported" | "iframe" | "denied" | "loading" | "subscribed" | "unsubscribed";

function urlBase64ToUint8Array(base64: string): Uint8Array {
  const padded = (base64 + "=".repeat((4 - (base64.length % 4)) % 4)).replace(/-/g, "+").replace(/_/g, "/");
  const raw = window.atob(padded);
  return Uint8Array.from(raw, (c) => c.charCodeAt(0));
}

function isInIframe(): boolean {
  try {
    return window.self !== window.top;
  } catch {
    return true;
  }
}

const supported = (): boolean =>
  typeof window !== "undefined" && "Notification" in window && "serviceWorker" in navigator && "PushManager" in window;

// Push reminders for this device. Push is opt-in: nothing is asked until the student turns it on.
export function usePushNotifications() {
  const [secret, setSecret] = useState<string | null>(() => localStorage.getItem(PUSH_SECRET_KEY));
  const [permission, setPermission] = useState<NotificationPermission | null>(() => (supported() ? Notification.permission : null));
  const [loading, setLoading] = useState(false);
  const getKey = useAction(api.push.actions.vapidKey);
  const register = useAction(api.push.actions.subscribe);
  const remove = useAction(api.push.actions.unsubscribe);

  const status: PushStatus = useMemo(() => {
    if (!supported()) return "unsupported";
    if (isInIframe()) return "iframe";
    if (permission === "denied") return "denied";
    if (loading) return "loading";
    return secret ? "subscribed" : "unsubscribed";
  }, [permission, loading, secret]);

  const subscribe = useCallback(async (): Promise<boolean> => {
    setLoading(true);
    try {
      const perm = await Notification.requestPermission();
      setPermission(perm);
      if (perm !== "granted") return false;
      const key = await getKey();
      const registration = await navigator.serviceWorker.ready;
      const sub = await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(key) as BufferSource,
      });
      const newSecret = await register({ subscription: JSON.stringify(sub) });
      localStorage.setItem(PUSH_SECRET_KEY, newSecret);
      setSecret(newSecret);
      return true;
    } finally {
      setLoading(false);
    }
  }, [getKey, register]);

  const unsubscribe = useCallback(async (): Promise<void> => {
    const current = secret ?? localStorage.getItem(PUSH_SECRET_KEY);
    if (!current) return;
    setLoading(true);
    try {
      if ("serviceWorker" in navigator) {
        const registration = await navigator.serviceWorker.getRegistration();
        const sub = await registration?.pushManager.getSubscription();
        await sub?.unsubscribe();
      }
      await remove({ secret: current });
    } finally {
      localStorage.removeItem(PUSH_SECRET_KEY);
      setSecret(null);
      setLoading(false);
    }
  }, [secret, remove]);

  return { status, subscribe, unsubscribe };
}
