"use client";

import { useActionState } from "react";
import { createTaskAction, type TaskFormState } from "./taskActions";

const initialState: TaskFormState = {};

export default function TaskForm({ projectId }: { projectId: string }) {
  const [state, formAction, pending] = useActionState(createTaskAction, initialState);

  return (
    <form action={formAction} className="space-y-3">
      <input type="hidden" name="projectId" value={projectId} />
      {state.error && (
        <p className="rounded-lg bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/30 px-3 py-2 text-sm text-red-600 dark:text-red-400">
          {state.error}
        </p>
      )}
      <div className="flex flex-wrap items-end gap-3">
        <div className="flex-1 min-w-[200px]">
          <label className="label" htmlFor="taskName">Name</label>
          <input id="taskName" name="name" type="text" required className="inp" />
        </div>
        <button type="submit" disabled={pending} className="btn">
          {pending ? "Creating..." : "Create"}
        </button>
      </div>
    </form>
  );
}
