"use client";

import { useActionState } from "react";
import { createTagAction, type TagFormState } from "./tagActions";

const initialState: TagFormState = {};

export default function TagForm() {
  const [state, formAction, pending] = useActionState(createTagAction, initialState);

  return (
    <form action={formAction} className="space-y-3">
      {state.error && (
        <p className="rounded-lg bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/30 px-3 py-2 text-sm text-red-600 dark:text-red-400">
          {state.error}
        </p>
      )}
      <div className="flex flex-wrap items-end gap-3">
        <div className="flex-1 min-w-[200px]">
          <label className="label" htmlFor="tagName">Name</label>
          <input id="tagName" name="name" type="text" required className="inp" />
        </div>
        <div>
          <label className="label" htmlFor="tagColor">Color</label>
          <input id="tagColor" name="color" type="color" defaultValue="#6366f1" className="h-9 w-16 rounded-lg border border-slate-300 dark:border-slate-600 dark:bg-slate-800" />
        </div>
        <button type="submit" disabled={pending} className="btn">
          {pending ? "Creating..." : "Create"}
        </button>
      </div>
    </form>
  );
}
