"use client";

import { useActionState, useState } from "react";
import { updateReminderSettingsAction, type ReminderSettingsFormState } from "./actions";

const initialState: ReminderSettingsFormState = {};

export default function ReminderSettingsForm({
  reminderEnabled,
  reminderStartTime,
  reminderEndTime,
}: {
  reminderEnabled: boolean;
  reminderStartTime: string | null;
  reminderEndTime: string | null;
}) {
  const [state, formAction, pending] = useActionState(updateReminderSettingsAction, initialState);
  const [notificationNote, setNotificationNote] = useState<string | null>(null);

  async function handleSubmit() {
    if (typeof Notification === "undefined") return;
    if (Notification.permission === "default") {
      const result = await Notification.requestPermission();
      if (result !== "granted") {
        setNotificationNote("Browser notifications are blocked — you'll still see the in-app banner.");
      }
    } else if (Notification.permission === "denied") {
      setNotificationNote("Browser notifications are blocked — you'll still see the in-app banner.");
    }
  }

  return (
    <form action={formAction} onSubmit={handleSubmit} className="space-y-3">
      {state.error && (
        <p className="rounded-lg bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/30 px-3 py-2 text-sm text-red-600 dark:text-red-400">
          {state.error}
        </p>
      )}
      {notificationNote && (
        <p className="rounded-lg bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/30 px-3 py-2 text-sm text-amber-700 dark:text-amber-400">
          {notificationNote}
        </p>
      )}
      <label className="flex items-center gap-2 text-sm text-slate-600 dark:text-slate-400 cursor-pointer">
        <input
          type="checkbox"
          name="reminderEnabled"
          value="true"
          defaultChecked={reminderEnabled}
          className="h-4 w-4 rounded border-slate-300 dark:border-slate-600 dark:bg-slate-800 text-violet-600 focus:ring-violet-500/40"
        />
        Remind me when I have no timer running during working hours
      </label>
      <div className="flex flex-wrap items-end gap-3">
        <div>
          <label className="label" htmlFor="reminderStartTime">From</label>
          <input
            id="reminderStartTime"
            name="reminderStartTime"
            type="time"
            defaultValue={reminderStartTime ?? "09:00"}
            className="inp"
          />
        </div>
        <div>
          <label className="label" htmlFor="reminderEndTime">To</label>
          <input
            id="reminderEndTime"
            name="reminderEndTime"
            type="time"
            defaultValue={reminderEndTime ?? "17:00"}
            className="inp"
          />
        </div>
        <button type="submit" disabled={pending} className="btn">
          {pending ? "Saving..." : "Save"}
        </button>
      </div>
      <p className="text-xs text-slate-400 dark:text-slate-500">
        Checked while this app is open in your browser — reminders won&apos;t arrive if you've closed the tab.
      </p>
    </form>
  );
}
