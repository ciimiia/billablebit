"use client";

import { useActionState } from "react";
import { generateInvoiceAction, type InvoiceFormState } from "./actions";

const initialState: InvoiceFormState = {};

export default function GenerateInvoiceForm({ clients }: { clients: { id: string; name: string }[] }) {
  const [state, formAction, pending] = useActionState(generateInvoiceAction, initialState);

  return (
    <form action={formAction} className="space-y-3">
      {state.error && (
        <p className="rounded-lg bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/30 px-3 py-2 text-sm text-red-600 dark:text-red-400">
          {state.error}
        </p>
      )}
      <div className="flex flex-wrap items-end gap-3">
        <div className="min-w-[180px]">
          <label className="label" htmlFor="clientId">Client</label>
          <select id="clientId" name="clientId" required className="inp">
            <option value="">Select a client</option>
            {clients.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="label" htmlFor="from">From</label>
          <input id="from" name="from" type="date" required className="inp" />
        </div>
        <div>
          <label className="label" htmlFor="to">To</label>
          <input id="to" name="to" type="date" required className="inp" />
        </div>
        <div>
          <label className="label" htmlFor="dueDate">Due date</label>
          <input id="dueDate" name="dueDate" type="date" className="inp" />
        </div>
        <button type="submit" disabled={pending} className="btn">
          {pending ? "Generating..." : "Generate invoice"}
        </button>
      </div>
    </form>
  );
}
