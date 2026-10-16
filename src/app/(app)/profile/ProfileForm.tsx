"use client";

import { useActionState } from "react";
import { updateProfileAction, type ProfileFormState } from "./actions";
import { DAYS, DAY_LABELS, type WorkingHours } from "@/lib/workingHours";

const initialState: ProfileFormState = {};

export default function ProfileForm({
  name,
  jobTitle,
  phone,
  locale,
  timezone,
  workingHours,
}: {
  name: string;
  jobTitle: string | null;
  phone: string | null;
  locale: string | null;
  timezone: string | null;
  workingHours: WorkingHours;
}) {
  const [state, formAction, pending] = useActionState(updateProfileAction, initialState);

  return (
    <form action={formAction} className="space-y-4">
      {state.error && (
        <p className="rounded-lg bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/30 px-3 py-2 text-sm text-red-600 dark:text-red-400">
          {state.error}
        </p>
      )}
      {state.success && (
        <p className="rounded-lg bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/30 px-3 py-2 text-sm text-emerald-700 dark:text-emerald-400">
          Profile saved.
        </p>
      )}

      <div className="flex flex-wrap items-end gap-3">
        <div className="min-w-[200px]">
          <label className="label" htmlFor="name">Name</label>
          <input id="name" name="name" type="text" required defaultValue={name} className="inp" />
        </div>
        <div className="min-w-[200px]">
          <label className="label" htmlFor="jobTitle">Job title</label>
          <input id="jobTitle" name="jobTitle" type="text" defaultValue={jobTitle ?? ""} placeholder="Optional" className="inp" />
        </div>
        <div className="min-w-[160px]">
          <label className="label" htmlFor="phone">Phone</label>
          <input id="phone" name="phone" type="tel" defaultValue={phone ?? ""} placeholder="Optional" className="inp" />
        </div>
      </div>

      <div className="flex flex-wrap items-end gap-3">
        <div className="min-w-[160px]">
          <label className="label" htmlFor="locale">Locale</label>
          <input id="locale" name="locale" type="text" defaultValue={locale ?? ""} placeholder="e.g. en-US" className="inp" />
        </div>
        <div className="min-w-[200px]">
          <label className="label" htmlFor="timezone">Timezone</label>
          <input id="timezone" name="timezone" type="text" defaultValue={timezone ?? ""} placeholder="e.g. America/New_York" className="inp" />
        </div>
      </div>

      <div>
        <p className="label mb-2">Working hours</p>
        <div className="space-y-2">
          {DAYS.map((day) => (
            <div key={day} className="flex items-center gap-3 flex-wrap">
              <label className="flex items-center gap-2 w-28 text-sm text-slate-600 dark:text-slate-400 cursor-pointer">
                <input
                  type="checkbox"
                  name={`wh_${day}_enabled`}
                  value="true"
                  defaultChecked={workingHours[day].enabled}
                  className="h-4 w-4 rounded border-slate-300 dark:border-slate-600 dark:bg-slate-800 text-violet-600 focus:ring-violet-500/40"
                />
                {DAY_LABELS[day]}
              </label>
              <input
                name={`wh_${day}_start`}
                type="time"
                defaultValue={workingHours[day].start}
                className="inp w-32"
              />
              <span className="text-slate-400 dark:text-slate-500 text-sm">to</span>
              <input
                name={`wh_${day}_end`}
                type="time"
                defaultValue={workingHours[day].end}
                className="inp w-32"
              />
            </div>
          ))}
        </div>
      </div>

      <button type="submit" disabled={pending} className="btn">
        {pending ? "Saving..." : "Save profile"}
      </button>
    </form>
  );
}
