"use client";

import { useActionState } from "react";
import { createHolidayAction, type HolidayFormState } from "./actions";

const initialState: HolidayFormState = {};

export default function HolidayForm() {
  const [state, formAction, pending] = useActionState(createHolidayAction, initialState);

  return (
    <form action={formAction} className="space-y-3">
      {state.error && (
        <p className="rounded-lg bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/30 px-3 py-2 text-sm text-red-600 dark:text-red-400">
          {state.error}
        </p>
      )}
      <div className="flex flex-wrap items-end gap-3">
        <div className="flex-1 min-w-[160px]">
          <label className="label" htmlFor="holidayName">Name</label>
          <input id="holidayName" name="name" type="text" required className="inp" />
        </div>
        <div>
          <label className="label" htmlFor="holidayDate">Date</label>
          <input id="holidayDate" name="date" type="date" required className="inp" />
        </div>
        <button type="submit" disabled={pending} className="btn">
          {pending ? "Adding..." : "Add"}
        </button>
      </div>
    </form>
  );
}
