"use client";

import { useState } from "react";

export type ProjectWithTasks = {
  id: string;
  name: string;
  tasks: { id: string; name: string }[];
};

export default function ProjectTaskSelect({
  projects,
  defaultProjectId = "",
  defaultTaskId = "",
}: {
  projects: ProjectWithTasks[];
  defaultProjectId?: string;
  defaultTaskId?: string;
}) {
  const [projectId, setProjectId] = useState(defaultProjectId);
  const tasks = projects.find((p) => p.id === projectId)?.tasks ?? [];

  return (
    <>
      <div className="flex-1 min-w-[160px]">
        <label className="label" htmlFor="projectId">Project</label>
        <select
          id="projectId"
          name="projectId"
          className="inp"
          value={projectId}
          onChange={(e) => setProjectId(e.target.value)}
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
    </>
  );
}
