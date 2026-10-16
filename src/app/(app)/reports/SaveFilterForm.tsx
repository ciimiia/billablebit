"use client";

import { useSearchParams } from "next/navigation";
import { saveReportFilterAction } from "./actions";

const FILTER_KEYS = ["from", "to", "userId", "projectId", "clientId", "tagId", "billable", "view"] as const;

export default function SaveFilterForm() {
  const searchParams = useSearchParams();

  return (
    <form action={saveReportFilterAction} className="flex flex-wrap items-end gap-3">
      {FILTER_KEYS.map((key) => {
        const value = searchParams.get(key);
        return value ? <input key={key} type="hidden" name={key} value={value} /> : null;
      })}
      <div className="flex-1 min-w-[200px]">
        <label className="label" htmlFor="filterName">Save current filters as</label>
        <input id="filterName" name="name" type="text" required placeholder="e.g. This month, billable" className="inp" />
      </div>
      <button type="submit" className="btn-ghost">Save filter</button>
    </form>
  );
}
