"use client";

import { useActionState } from "react";
import { updateOrganizationSettingsAction, type OrgSettingsFormState } from "./actions";

const initialState: OrgSettingsFormState = {};

export default function OrgSettingsForm({
  tolerancePercent,
  fiscalMonthStartDay,
}: {
  tolerancePercent: number;
  fiscalMonthStartDay: number;
}) {
  const [state, formAction, pending] = useActionState(updateOrganizationSettingsAction, initialState);

  return (
    <form action={formAction} className="space-y-3">
      {state.error && (
        <p className="rounded-lg bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/30 px-3 py-2 text-sm text-red-600 dark:text-red-400">
          {state.error}
        </p>
      )}
      <div className="flex flex-wrap items-end gap-3">
        <div className="min-w-[160px]">
          <label className="label" htmlFor="tolerancePercent">Tolerance %</label>
          <input
            id="tolerancePercent"
            name="tolerancePercent"
            type="number"
            step="1"
            min="0"
            max="100"
            required
            defaultValue={tolerancePercent}
            className="inp"
          />
        </div>
        <div className="min-w-[200px]">
          <label className="label" htmlFor="fiscalMonthStartDay">Fiscal month starts on day</label>
          <input
            id="fiscalMonthStartDay"
            name="fiscalMonthStartDay"
            type="number"
            step="1"
            min="1"
            max="28"
            required
            defaultValue={fiscalMonthStartDay}
            className="inp"
          />
        </div>
        <button type="submit" disabled={pending} className="btn">
          {pending ? "Saving..." : "Save"}
        </button>
      </div>
    </form>
  );
}
