"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { splitClockOutAction, type SplitPart } from "@/app/(app)/dashboard/actions";
import type { ProjectWithTasks } from "@/components/ProjectTaskSelect";
import { SpinnerIcon, XIcon } from "@/components/icons";

type Row = {
  key: string;
  projectId: string;
  taskId: string;
  note: string;
  billable: boolean;
  minutes: number;
};

function redistribute(rows: Row[], totalMinutes: number): Row[] {
  const n = rows.length;
  if (n === 0) return rows;
  const even = Math.floor(totalMinutes / n);
  const remainder = totalMinutes - even * n;
  return rows.map((r, i) => ({ ...r, minutes: even + (i < remainder ? 1 : 0) }));
}

function newRow(): Row {
  return { key: Math.random().toString(36).slice(2), projectId: "", taskId: "", note: "", billable: true, minutes: 0 };
}

export default function SplitClockOutModal({
  entryId,
  startMs,
  projects,
}: {
  entryId: string;
  startMs: number;
  projects: ProjectWithTasks[];
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [stoppedAtMs, setStoppedAtMs] = useState<number | null>(null);
  const [rows, setRows] = useState<Row[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  const totalMinutes = stoppedAtMs ? Math.max(1, Math.round((stoppedAtMs - startMs) / 60000)) : 0;
  const allocated = rows.reduce((sum, r) => sum + r.minutes, 0);
  const remaining = totalMinutes - allocated;

  function handleOpen() {
    const now = Date.now();
    setStoppedAtMs(now);
    const total = Math.max(1, Math.round((now - startMs) / 60000));
    setRows(redistribute([newRow(), newRow()], total));
    setError(null);
    setOpen(true);
  }

  function updateRow(key: string, patch: Partial<Row>) {
    setRows((rs) => rs.map((r) => (r.key === key ? { ...r, ...patch } : r)));
  }

  function addRow() {
    setRows((rs) => redistribute([...rs, newRow()], totalMinutes));
  }

  function removeRow(key: string) {
    setRows((rs) => {
      const next = rs.filter((r) => r.key !== key);
      return next.length > 0 ? redistribute(next, totalMinutes) : next;
    });
  }

  async function handleSubmit() {
    if (!stoppedAtMs) return;
    if (remaining !== 0) {
      setError(`Allocated minutes must add up to the tracked time (${totalMinutes}m). ${remaining > 0 ? `${remaining}m left to assign.` : `${-remaining}m over.`}`);
      return;
    }
    setPending(true);
    setError(null);
    const parts: SplitPart[] = rows.map((r) => ({
      projectId: r.projectId || null,
      taskId: r.taskId || null,
      note: r.note.trim(),
      billable: r.billable,
      minutes: r.minutes,
    }));
    const result = await splitClockOutAction(entryId, new Date(stoppedAtMs).toISOString(), parts);
    setPending(false);
    if (result.error) {
      setError(result.error);
      return;
    }
    setOpen(false);
    router.refresh();
  }

  return (
    <>
      <button type="button" onClick={handleOpen} className="btn-ghost">
        Split
      </button>

      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40" onClick={() => !pending && setOpen(false)}>
          <div className="modal-panel w-full max-w-lg" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-1">
              <h2 className="font-medium text-slate-900 dark:text-slate-100">Split tracked time</h2>
              <button type="button" onClick={() => setOpen(false)} className="text-slate-400 dark:text-slate-500 hover:text-slate-700 dark:hover:text-slate-200">
                <XIcon className="h-4 w-4" />
              </button>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">
              {totalMinutes} minutes tracked. Divide them across projects instead of one entry.
            </p>

            {error && (
              <p className="rounded-lg bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/30 px-3 py-2 text-sm text-red-600 dark:text-red-400 mb-3">
                {error}
              </p>
            )}

            <div className="space-y-3">
              {rows.map((row) => {
                const tasks = projects.find((p) => p.id === row.projectId)?.tasks ?? [];
                return (
                  <div key={row.key} className="rounded-xl border border-slate-200 dark:border-slate-700 p-3 space-y-2">
                    <div className="flex flex-wrap gap-2">
                      <select
                        className="inp flex-1 min-w-[140px]"
                        value={row.projectId}
                        onChange={(e) => {
                          const project = projects.find((p) => p.id === e.target.value);
                          updateRow(row.key, {
                            projectId: e.target.value,
                            taskId: "",
                            billable: project ? project.defaultBillable : row.billable,
                          });
                        }}
                      >
                        <option value="">No project</option>
                        {projects.map((p) => (
                          <option key={p.id} value={p.id}>{p.name}</option>
                        ))}
                      </select>
                      {tasks.length > 0 && (
                        <select
                          className="inp flex-1 min-w-[120px]"
                          value={row.taskId}
                          onChange={(e) => updateRow(row.key, { taskId: e.target.value })}
                        >
                          <option value="">No task</option>
                          {tasks.map((t) => (
                            <option key={t.id} value={t.id}>{t.name}</option>
                          ))}
                        </select>
                      )}
                      <div className="flex items-center gap-1 shrink-0">
                        <input
                          type="number"
                          min={0}
                          className="inp w-20"
                          value={row.minutes}
                          onChange={(e) => updateRow(row.key, { minutes: Math.max(0, Number(e.target.value) || 0) })}
                        />
                        <span className="text-xs text-slate-400 dark:text-slate-500">min</span>
                      </div>
                      {rows.length > 1 && (
                        <button
                          type="button"
                          onClick={() => removeRow(row.key)}
                          className="text-slate-400 dark:text-slate-500 hover:text-red-500 shrink-0"
                          aria-label="Remove split"
                        >
                          <XIcon className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                    <div className="flex flex-wrap items-center gap-3">
                      <input
                        type="text"
                        placeholder="Note (optional)"
                        className="inp flex-1 min-w-[140px]"
                        value={row.note}
                        onChange={(e) => updateRow(row.key, { note: e.target.value })}
                      />
                      <label className="flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-400 cursor-pointer shrink-0">
                        <input
                          type="checkbox"
                          checked={row.billable}
                          onChange={(e) => updateRow(row.key, { billable: e.target.checked })}
                          className="h-3.5 w-3.5 rounded border-slate-300 dark:border-slate-600 dark:bg-slate-800 text-orange-600 focus:ring-orange-500/40"
                        />
                        Billable
                      </label>
                    </div>
                  </div>
                );
              })}
            </div>

            <button type="button" onClick={addRow} className="btn-ghost w-full mt-3 text-sm">
              + Add another split
            </button>

            <div className="mt-3 text-xs text-center">
              {remaining === 0 ? (
                <span className="text-emerald-600 dark:text-emerald-400">All {totalMinutes} minutes assigned.</span>
              ) : (
                <span className="text-amber-600 dark:text-amber-400">
                  {remaining > 0 ? `${remaining} minute${remaining === 1 ? "" : "s"} left to assign.` : `${-remaining} minute${remaining === -1 ? "" : "s"} over.`}
                </span>
              )}
            </div>

            <div className="flex gap-2 pt-3">
              <button type="button" disabled={pending || remaining !== 0} onClick={handleSubmit} className="btn flex-1">
                {pending ? (
                  <>
                    <SpinnerIcon /> Saving...
                  </>
                ) : (
                  "Save split"
                )}
              </button>
              <button type="button" onClick={() => setOpen(false)} className="btn-ghost">
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
