"use client";

import { useActionState } from "react";
import { createClientAction, type ClientFormState } from "./clientActions";

const initialState: ClientFormState = {};

export default function ClientForm() {
  const [state, formAction, pending] = useActionState(createClientAction, initialState);

  return (
    <form action={formAction} className="space-y-3">
      {state.error && (
        <p className="rounded-lg bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/30 px-3 py-2 text-sm text-red-600 dark:text-red-400">
          {state.error}
        </p>
      )}
      <div className="flex flex-wrap items-end gap-3">
        <div className="flex-1 min-w-[200px]">
          <label className="label" htmlFor="clientName">Name</label>
          <input id="clientName" name="name" type="text" required className="inp" />
        </div>
        <button type="submit" disabled={pending} className="btn">
          {pending ? "Creating..." : "Create"}
        </button>
      </div>
    </form>
  );
}
