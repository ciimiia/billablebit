"use client";

import { useActionState } from "react";
import type { RateFormState } from "./rateActions";

const initialState: RateFormState = {};

export default function RateForm({
  action,
  userId,
  projects,
  defaultCurrency,
}: {
  action: (prev: RateFormState, formData: FormData) => Promise<RateFormState>;
  userId: string;
  projects: { id: string; name: string }[];
  defaultCurrency: string;
}) {
  const [state, formAction, pending] = useActionState(action, initialState);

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
          <label className="label" htmlFor="amount">Amount</label>
          <input id="amount" name="amount" type="number" step="0.01" min="0" required className="inp" placeholder="50.00" />
        </div>
        <div className="min-w-[100px]">
          <label className="label" htmlFor="currency">Currency</label>
          <input id="currency" name="currency" type="text" required defaultValue={defaultCurrency} maxLength={3} className="inp uppercase" />
        </div>
        <div className="min-w-[160px]">
          <label className="label" htmlFor="projectId">Project</label>
          <select id="projectId" name="projectId" className="inp">
            <option value="">All projects</option>
            {projects.map((p) => (
              <option key={p.id} value={p.id}>{p.name}</option>
            ))}
          </select>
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
