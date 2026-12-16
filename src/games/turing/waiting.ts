"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { ApiFailure, api } from "./api";
import type { WaitingResponse } from "./types";

/**
 * Tells admins that a player is searching for a human. The setting is made on the admin page and kept
 * in this browser only, like the browser's notification permission. It works while the game is open
 * in any tab and the admin is not playing.
 */

const SETTING_KEY = "turing-notify-waiting";

const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

function subscribe(onChange: () => void) {
  listeners.add(onChange);
  window.addEventListener("storage", onChange); // changed in another tab
  return () => {
    listeners.delete(onChange);
    window.removeEventListener("storage", onChange);
  };
}

function readSetting(): boolean {
  try {
    return localStorage.getItem(SETTING_KEY) === "1";
  } catch {
    return false;
  }
}

/** "unsupported": no notifications in this browser, or the page is not served over HTTPS. */
const readPermission = (): NotificationPermission | "unsupported" =>
  "Notification" in window && window.isSecureContext ? Notification.permission : "unsupported";

export const useNotifySetting = () => useSyncExternalStore(subscribe, readSetting, () => false);
export const useNotifyPermission = () => useSyncExternalStore(subscribe, readPermission, () => "default" as const);

/** Saves the setting. Turning it on asks for the browser's permission, so call it from a click. */
export async function setNotifySetting(on: boolean) {
  try {
    if (on) localStorage.setItem(SETTING_KEY, "1");
    else localStorage.removeItem(SETTING_KEY);
  } catch {
    // Storage is blocked: the checkbox stays off.
  }
  emit();
  if (on && readPermission() === "default") {
    await Notification.requestPermission();
    emit();
  }
}

/**
 * While `active`, watches for a player searching for a human. Returns whether there is one, and shows a
 * browser notification when the admin is looking at another tab or window. Clicking it calls `onJoin`.
 */
export function useWaitingPlayer({
  active,
  title,
  body,
  onJoin,
  onAccessLost,
}: {
  active: boolean;
  title: string;
  body: string;
  onJoin: () => void;
  /** The admin login expired. */
  onAccessLost: () => void;
}): boolean {
  const [since, setSince] = useState<number | null>(null);
  const callbacks = useRef({ onJoin, onAccessLost });
  useEffect(() => {
    callbacks.current = { onJoin, onAccessLost };
  });

  useEffect(() => {
    if (!active) return;
    let cancelled = false;
    let busy = false;
    const check = async () => {
      if (busy) return;
      busy = true;
      try {
        const data = await api<WaitingResponse>("admin/waiting");
        if (!cancelled) setSince(data.since);
      } catch (e) {
        // Any other failed check is fine; the next one catches up.
        if (!cancelled && e instanceof ApiFailure && e.code === "not-admin") callbacks.current.onAccessLost();
      }
      busy = false;
    };
    const ticker = new Worker(new URL("./ticker.worker.ts", import.meta.url), { type: "module" });
    ticker.onmessage = check;
    void check();
    return () => {
      cancelled = true;
      ticker.terminate();
      setSince(null);
    };
  }, [active]);

  // One notification per search; it disappears when the search is over or the admin starts playing.
  useEffect(() => {
    if (since === null || document.hasFocus() || readPermission() !== "granted") return;
    let notification: Notification;
    try {
      // The tag keeps several open game tabs from showing it more than once.
      notification = new Notification(title, { body, tag: "turing-waiting", icon: "/ada-logo.svg" });
    } catch {
      return; // Chrome on Android only allows notifications from service workers.
    }
    notification.onclick = () => {
      window.focus();
      notification.close();
      callbacks.current.onJoin();
    };
    return () => notification.close();
  }, [since, title, body]);

  return since !== null;
}
