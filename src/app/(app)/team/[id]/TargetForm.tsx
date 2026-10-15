"use client";

import { useActionState } from "react";
import { createEmploymentTargetAction, type TargetFormState } from "./targetActions";

const initialState: TargetFormState = {};

export default function TargetForm({ userId }: { userId: string }) {
  const [state, formAction, pending] = useActionState(createEmploymentTargetAction, initialState);

  return (
    <form action={formAction} className="space-y-3">
      <input type="hidden" name="userId" value={userId} />

      {state.error && (
        <p className="rounded-lg bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/30 px-3 py-2 text-sm text-red-600 dark:text-red-400">
          {state.error}
        </p>
      )}

      <div className="flex flex-wrap items-end gap-3">
        <div className="min-w-[140px]">
          <label className="label" htmlFor="type">Type</label>
          <select id="type" name="type" className="inp" defaultValue="FULL_TIME">
            <option value="FULL_TIME">Full time</option>
            <option value="PART_TIME">Part time</option>
            <option value="CUSTOM">Custom</option>
          </select>
        </div>
        <div className="min-w-[140px]">
          <label className="label" htmlFor="monthlyHours">Monthly hours</label>
          <input id="monthlyHours" name="monthlyHours" type="number" step="0.5" min="0" required className="inp" placeholder="160" />
        </div>
        <div className="min-w-[160px]">
          <label className="label" htmlFor="validFrom">Valid from</label>
          <input id="validFrom" name="validFrom" type="date" required className="inp" />
        </div>
        <button type="submit" disabled={pending} className="btn">
          {pending ? "Adding..." : "Add"}
        </button>
      </div>
    </form>
  );
}
