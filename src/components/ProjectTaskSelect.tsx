"use client";

import { useState } from "react";

export type ProjectWithTasks = {
  id: string;
  name: string;
  defaultBillable: boolean;
  tasks: { id: string; name: string }[];
};

export default function ProjectTaskSelect({
  projects,
  defaultProjectId = "",
  defaultTaskId = "",
  defaultBillable = true,
}: {
  projects: ProjectWithTasks[];
  defaultProjectId?: string;
  defaultTaskId?: string;
  defaultBillable?: boolean;
}) {
  const [projectId, setProjectId] = useState(defaultProjectId);
  const [billable, setBillable] = useState(defaultBillable);
  const [billableTouched, setBillableTouched] = useState(false);
  const tasks = projects.find((p) => p.id === projectId)?.tasks ?? [];

  function handleProjectChange(id: string) {
    setProjectId(id);
    if (!billableTouched) {
      const project = projects.find((p) => p.id === id);
      setBillable(project ? project.defaultBillable : true);
    }
  }

  return (
    <>
      <div className="flex-1 min-w-[160px]">
        <label className="label" htmlFor="projectId">Project</label>
        <select
          id="projectId"
          name="projectId"
          className="inp"
          value={projectId}
          onChange={(e) => handleProjectChange(e.target.value)}
        >
          <option value="">No project</option>
          {projects.map((p) => (
            <option key={p.id} value={p.id}>{p.name}</option>
          ))}
        </select>
      </div>

      {tasks.length > 0 && (
        <div className="flex-1 min-w-[160px]">
          <label className="label" htmlFor="taskId">Task</label>
          <select id="taskId" name="taskId" className="inp" defaultValue={defaultTaskId} key={projectId}>
            <option value="">No task</option>
            {tasks.map((t) => (
              <option key={t.id} value={t.id}>{t.name}</option>
            ))}
          </select>
        </div>
      )}

      <label className="flex items-center gap-2 pb-2.5 text-sm text-slate-600 dark:text-slate-400 cursor-pointer">
        <input
          type="checkbox"
          name="billable"
          value="true"
          checked={billable}
          onChange={(e) => {
            setBillable(e.target.checked);
            setBillableTouched(true);
          }}
          className="h-4 w-4 rounded border-slate-300 dark:border-slate-600 dark:bg-slate-800 text-violet-600 focus:ring-violet-500/40"
        />
        Billable
      </label>
    </>
  );
}
