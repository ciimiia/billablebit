"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import { resolveIdleAction, type IdleResolution } from "@/app/(app)/dashboard/idleActions";

type Status = {
  runningEntry: { id: string; startedAt: string } | null;
  idleThresholdMinutes: number;
  reminder: { enabled: boolean; startTime: string | null; endTime: string | null };
};

const STATUS_POLL_MS = 20000;
const IDLE_CHECK_MS = 5000;
const REMINDER_CHECK_MS = 60000;
const REMINDER_COOLDOWN_MS = 30 * 60000;
const ACTIVITY_EVENTS = ["mousemove", "mousedown", "keydown", "touchstart", "wheel", "scroll"] as const;

type IdlePhase = "none" | "idle" | "prompt";

function withinWorkingHours(startTime: string | null, endTime: string | null): boolean {
  if (!startTime || !endTime) return false;
  const now = new Date();
  const nowMinutes = now.getHours() * 60 + now.getMinutes();
  const [sh, sm] = startTime.split(":").map(Number);
  const [eh, em] = endTime.split(":").map(Number);
  const startMinutes = sh * 60 + sm;
  const endMinutes = eh * 60 + em;
  if (startMinutes <= endMinutes) {
    return nowMinutes >= startMinutes && nowMinutes < endMinutes;
  }
  return nowMinutes >= startMinutes || nowMinutes < endMinutes;
}

export default function TimerActivityWatcher() {
  const router = useRouter();
  const [status, setStatus] = useState<Status | null>(null);
  const [idlePhase, setIdlePhase] = useState<IdlePhase>("none");
  const [idleMinutes, setIdleMinutes] = useState(0);
  const [showReminder, setShowReminder] = useState(false);
  const [resolving, setResolving] = useState(false);

  const idlePhaseRef = useRef<IdlePhase>("none");
  const lastActivityAtRef = useRef(Date.now());
  const idleStartAtRef = useRef(Date.now());
  const statusRef = useRef<Status | null>(null);

  const refreshStatus = useCallback(async () => {
    try {
      const res = await fetch("/api/me/status", { cache: "no-store" });
      if (!res.ok) return;
      const data: Status = await res.json();
      statusRef.current = data;
      setStatus(data);
    } catch {
      // network hiccup; next poll will retry
    }
  }, []);

  // Poll status periodically.
  useEffect(() => {
    refreshStatus();
    const id = setInterval(refreshStatus, STATUS_POLL_MS);
    return () => clearInterval(id);
  }, [refreshStatus]);

  // Track activity without recording anything beyond "something happened just now".
  useEffect(() => {
    function handleActivity() {
      if (idlePhaseRef.current === "idle") {
        // idleStartAtRef already holds the moment activity ceased; freeze it and show the prompt.
        idlePhaseRef.current = "prompt";
        setIdlePhase("prompt");
        return;
      }
      if (idlePhaseRef.current === "prompt") return;
      lastActivityAtRef.current = Date.now();
    }

    for (const evt of ACTIVITY_EVENTS) window.addEventListener(evt, handleActivity, { passive: true });
    return () => {
      for (const evt of ACTIVITY_EVENTS) window.removeEventListener(evt, handleActivity);
    };
  }, []);

  // Idle detection while a timer is running.
  useEffect(() => {
    const id = setInterval(() => {
      const current = statusRef.current;
      if (!current?.runningEntry) return;
      if (idlePhaseRef.current !== "none") return;

      const thresholdMs = current.idleThresholdMinutes * 60000;
      if (Date.now() - lastActivityAtRef.current >= thresholdMs) {
        idleStartAtRef.current = lastActivityAtRef.current;
        idlePhaseRef.current = "idle";
        setIdlePhase("idle");
      }
    }, IDLE_CHECK_MS);
    return () => clearInterval(id);
  }, []);

  // Keep the displayed idle duration current while the prompt is open.
  useEffect(() => {
    if (idlePhase !== "prompt") return;
    setIdleMinutes(Math.max(1, Math.round((Date.now() - idleStartAtRef.current) / 60000)));
  }, [idlePhase]);

  // "No timer running" reminder during working hours.
  useEffect(() => {
    const id = setInterval(() => {
      const current = statusRef.current;
      if (!current || current.runningEntry) return;
      if (!current.reminder.enabled) return;
      if (!withinWorkingHours(current.reminder.startTime, current.reminder.endTime)) return;

      let lastShown = 0;
      try {
        lastShown = Number(localStorage.getItem("timerReminderLastShownAt") ?? "0");
      } catch {
        // storage unavailable; treat as never shown
      }
      if (Date.now() - lastShown < REMINDER_COOLDOWN_MS) return;

      try {
        localStorage.setItem("timerReminderLastShownAt", String(Date.now()));
      } catch {
        // ignore
      }
      setShowReminder(true);

      if (typeof Notification !== "undefined" && Notification.permission === "granted") {
        try {
          new Notification("No timer running", {
            body: "You don't have a timer running right now.",
          });
        } catch {
          // ignore notification failures
        }
      }
    }, REMINDER_CHECK_MS);
    return () => clearInterval(id);
  }, []);

  async function resolve(resolution: IdleResolution) {
    if (!status?.runningEntry || resolving) return;
    setResolving(true);
    try {
      await resolveIdleAction(status.runningEntry.id, new Date(idleStartAtRef.current).toISOString(), resolution);
    } finally {
      idlePhaseRef.current = "none";
      lastActivityAtRef.current = Date.now();
      setIdlePhase("none");
      setResolving(false);
      await refreshStatus();
      router.refresh();
    }
  }

  return (
    <>
      {showReminder && (
        <div className="fixed top-20 inset-x-0 z-40 flex justify-center px-4">
          <div className="flex items-center gap-3 rounded-lg border border-orange-200 dark:border-orange-500/30 bg-orange-50 dark:bg-orange-500/10 px-4 py-2.5 text-sm text-orange-800 dark:text-orange-300 shadow-sm">
            <span>You don&apos;t have a timer running right now.</span>
            <button
              type="button"
              onClick={() => setShowReminder(false)}
              className="text-orange-700 dark:text-orange-300 hover:underline shrink-0"
            >
              Dismiss
            </button>
          </div>
        </div>
      )}

      {idlePhase === "prompt" && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4">
          <div className="modal-panel max-w-sm w-full">
            <h2 className="font-medium mb-2">Welcome back</h2>
            <p className="text-sm text-slate-500 dark:text-slate-400 mb-4">
              You were away for about {idleMinutes} {idleMinutes === 1 ? "minute" : "minutes"}. What should we do with that time?
            </p>
            <div className="flex flex-col gap-2">
              <button type="button" disabled={resolving} onClick={() => resolve("keep")} className="btn">
                Keep the idle time
              </button>
              <button type="button" disabled={resolving} onClick={() => resolve("discard")} className="btn-ghost">
                Discard idle time, keep timer running
              </button>
              <button type="button" disabled={resolving} onClick={() => resolve("discardAndStop")} className="btn-danger">
                Discard idle time and stop timer
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
