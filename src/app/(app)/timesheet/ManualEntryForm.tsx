"use client";

import { useActionState } from "react";
import { createManualEntryAction, type ManualEntryState } from "./actions";
import TagCheckboxes from "@/components/TagCheckboxes";

const initialState: ManualEntryState = {};

export default function ManualEntryForm({
  projects,
  tags,
}: {
  projects: { id: string; name: string }[];
  tags: { id: string; name: string; color: string }[];
}) {
  const [state, formAction, pending] = useActionState(createManualEntryAction, initialState);

  return (
    <form action={formAction} className="card space-y-3">
      <h2 className="font-medium">Add entry</h2>

      {state.error && (
        <p className="rounded-lg bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/30 px-3 py-2 text-sm text-red-600 dark:text-red-400">
          {state.error}
        </p>
      )}

      <div className="flex flex-wrap items-end gap-3">
        <div>
          <label className="label" htmlFor="date">Date</label>
          <input id="date" name="date" type="date" required className="inp" />
        </div>
        <div>
          <label className="label" htmlFor="from">From</label>
          <input id="from" name="from" type="time" required className="inp" />
        </div>
        <div>
          <label className="label" htmlFor="to">To</label>
          <input id="to" name="to" type="time" required className="inp" />
        </div>
        <div className="min-w-[160px]">
          <label className="label" htmlFor="projectId">Project</label>
          <select id="projectId" name="projectId" className="inp">
            <option value="">No project</option>
            {projects.map((p) => (
              <option key={p.id} value={p.id}>{p.name}</option>
            ))}
          </select>
        </div>
        <div className="flex-1 min-w-[160px]">
          <label className="label" htmlFor="note">Note</label>
          <input id="note" name="note" type="text" className="inp" />
        </div>
        <button type="submit" disabled={pending} className="btn">
          {pending ? "Adding..." : "Add"}
        </button>
      </div>

      {tags.length > 0 && (
        <div>
          <label className="label">Tags</label>
          <TagCheckboxes tags={tags} />
        </div>
      )}
    </form>
  );
}
