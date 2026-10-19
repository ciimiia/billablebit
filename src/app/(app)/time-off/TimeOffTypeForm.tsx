"use client";

import { useActionState } from "react";
import { createTimeOffTypeAction, type TimeOffTypeFormState } from "./actions";

const initialState: TimeOffTypeFormState = {};

export default function TimeOffTypeForm() {
  const [state, formAction, pending] = useActionState(createTimeOffTypeAction, initialState);

  return (
    <form action={formAction} className="space-y-3">
      {state.error && (
        <p className="rounded-lg bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/30 px-3 py-2 text-sm text-red-600 dark:text-red-400">
          {state.error}
        </p>
      )}
      <div className="flex flex-wrap items-end gap-3">
        <div className="flex-1 min-w-[160px]">
          <label className="label" htmlFor="typeName">Name</label>
          <input id="typeName" name="name" type="text" required className="inp" />
        </div>
        <div>
          <label className="label" htmlFor="annualAllowanceDays">Annual days</label>
          <input id="annualAllowanceDays" name="annualAllowanceDays" type="number" step="0.5" min="0" defaultValue="0" className="inp w-28" />
        </div>
        <div>
          <label className="label" htmlFor="typeColor">Color</label>
          <input id="typeColor" name="color" type="color" defaultValue="#6366f1" className="h-9 w-16 rounded-lg border border-slate-300 dark:border-slate-600 dark:bg-slate-800" />
        </div>
        <label className="flex items-center gap-2 pb-2.5 text-sm text-slate-600 dark:text-slate-400 cursor-pointer">
          <input
            type="checkbox"
            name="paid"
            value="true"
            defaultChecked
            className="h-4 w-4 rounded border-slate-300 dark:border-slate-600 dark:bg-slate-800 text-orange-600 focus:ring-orange-500/40"
          />
          Paid
        </label>
        <button type="submit" disabled={pending} className="btn">
          {pending ? "Creating..." : "Create"}
        </button>
      </div>
    </form>
  );
}
