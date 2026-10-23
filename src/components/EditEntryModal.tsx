"use client";

import { useActionState, useEffect, useState } from "react";
import { updateEntryAction, type EntryFormState } from "@/app/(app)/dashboard/actions";
import TagCheckboxes from "@/components/TagCheckboxes";
import ProjectTaskSelect, { type ProjectWithTasks } from "@/components/ProjectTaskSelect";
import { PencilIcon, SpinnerIcon, XIcon } from "@/components/icons";

type EntryData = {
  id: string;
  date: string;
  from: string;
  to: string;
  projectId: string;
  taskId: string;
  tagIds: string[];
  note: string;
  billable: boolean;
};

const initialState: EntryFormState = {};

export default function EditEntryModal({
  entry,
  projects,
  tags,
}: {
  entry: EntryData;
  projects: ProjectWithTasks[];
  tags: { id: string; name: string; color: string }[];
}) {
  const [open, setOpen] = useState(false);
  const [state, formAction, pending] = useActionState(updateEntryAction, initialState);

  useEffect(() => {
    if (state.success) setOpen(false);
  }, [state.success]);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="text-slate-400 dark:text-slate-500 hover:text-slate-700 dark:hover:text-slate-200 transition"
        aria-label="Edit entry"
      >
        <PencilIcon className="h-4 w-4" />
      </button>

      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40" onClick={() => setOpen(false)}>
          <div className="modal-panel w-full max-w-md" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-medium text-slate-900 dark:text-slate-100">Edit entry</h2>
              <button type="button" onClick={() => setOpen(false)} className="text-slate-400 dark:text-slate-500 hover:text-slate-700 dark:hover:text-slate-200">
                <XIcon className="h-4 w-4" />
              </button>
            </div>

            <form action={formAction} className="space-y-3">
              <input type="hidden" name="entryId" value={entry.id} />

              {state.error && (
                <p className="rounded-lg bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/30 px-3 py-2 text-sm text-red-600 dark:text-red-400">
                  {state.error}
                </p>
              )}

              <div className="grid grid-cols-3 gap-3">
                <div className="col-span-3 sm:col-span-1">
                  <label className="label" htmlFor="date">Date</label>
                  <input id="date" name="date" type="date" defaultValue={entry.date} required className="inp" />
                </div>
                <div>
                  <label className="label" htmlFor="from">From</label>
                  <input id="from" name="from" type="time" defaultValue={entry.from} required className="inp" />
                </div>
                <div>
                  <label className="label" htmlFor="to">To</label>
                  <input id="to" name="to" type="time" defaultValue={entry.to} className="inp" />
                </div>
              </div>
              <p className="text-xs text-slate-400 dark:text-slate-500 -mt-1.5">Leave &quot;To&quot; blank to keep this entry running.</p>

              <div className="flex flex-wrap gap-3">
                <ProjectTaskSelect
                  projects={projects}
                  defaultProjectId={entry.projectId}
                  defaultTaskId={entry.taskId}
                  defaultBillable={entry.billable}
                />
              </div>

              {tags.length > 0 && (
                <div>
                  <label className="label">Tags</label>
                  <TagCheckboxes tags={tags} selectedIds={entry.tagIds} />
                </div>
              )}

              <div>
                <label className="label" htmlFor="note">Note</label>
                <input id="note" name="note" type="text" defaultValue={entry.note} className="inp" />
              </div>

              <div className="flex gap-2 pt-1">
                <button type="submit" disabled={pending} className="btn flex-1">
                  {pending ? (
                    <>
                      <SpinnerIcon /> Saving...
                    </>
                  ) : (
                    "Save changes"
                  )}
                </button>
                <button type="button" onClick={() => setOpen(false)} className="btn-ghost">
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
