"use client";

import { useActionState } from "react";
import { requestTimeOffAction, type TimeOffFormState } from "./actions";

const initialState: TimeOffFormState = {};

export default function RequestTimeOffForm({ types }: { types: { id: string; name: string }[] }) {
  const [state, formAction, pending] = useActionState(requestTimeOffAction, initialState);

  return (
    <form action={formAction} className="space-y-3">
      {state.error && (
        <p className="rounded-lg bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/30 px-3 py-2 text-sm text-red-600 dark:text-red-400">
          {state.error}
        </p>
      )}

      <div className="flex flex-wrap items-end gap-3">
        <div className="min-w-[160px]">
          <label className="label" htmlFor="typeId">Type</label>
          <select id="typeId" name="typeId" required className="inp">
            {types.map((t) => (
              <option key={t.id} value={t.id}>{t.name}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="label" htmlFor="startDate">Start date</label>
          <input id="startDate" name="startDate" type="date" required className="inp" />
        </div>
        <div>
          <label className="label" htmlFor="endDate">End date</label>
          <input id="endDate" name="endDate" type="date" required className="inp" />
        </div>
        <div className="flex-1 min-w-[160px]">
          <label className="label" htmlFor="note">Note</label>
          <input id="note" name="note" type="text" className="inp" />
        </div>
        <button type="submit" disabled={pending} className="btn">
          {pending ? "Requesting..." : "Request"}
        </button>
      </div>

      <div className="flex gap-4">
        <label className="flex items-center gap-2 text-sm text-slate-600 dark:text-slate-400 cursor-pointer">
          <input
            type="checkbox"
            name="startHalfDay"
            value="true"
            className="h-4 w-4 rounded border-slate-300 dark:border-slate-600 dark:bg-slate-800 text-violet-600 focus:ring-violet-500/40"
          />
          Half day on start date
        </label>
        <label className="flex items-center gap-2 text-sm text-slate-600 dark:text-slate-400 cursor-pointer">
          <input
            type="checkbox"
            name="endHalfDay"
            value="true"
            className="h-4 w-4 rounded border-slate-300 dark:border-slate-600 dark:bg-slate-800 text-violet-600 focus:ring-violet-500/40"
          />
          Half day on end date
        </label>
      </div>
    </form>
  );
}
