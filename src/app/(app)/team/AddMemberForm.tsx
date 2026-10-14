"use client";

import { useActionState } from "react";
import { addMemberAction, type AddMemberState } from "./actions";

const initialState: AddMemberState = {};

export default function AddMemberForm() {
  const [state, formAction, pending] = useActionState(addMemberAction, initialState);

  return (
    <form action={formAction} className="card space-y-3">
      <h2 className="font-medium">Add person</h2>

      {state.error && (
        <p className="rounded-lg bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/30 px-3 py-2 text-sm text-red-600 dark:text-red-400">
          {state.error}
        </p>
      )}

      <div className="flex flex-wrap items-end gap-3">
        <div className="flex-1 min-w-[160px]">
          <label className="label" htmlFor="name">Name</label>
          <input id="name" name="name" type="text" required className="inp" />
        </div>
        <div className="flex-1 min-w-[180px]">
          <label className="label" htmlFor="email">Email</label>
          <input id="email" name="email" type="email" required className="inp" />
        </div>
        <div className="min-w-[160px]">
          <label className="label" htmlFor="password">Temp password</label>
          <input id="password" name="password" type="text" required minLength={8} className="inp" />
        </div>
        <div>
          <label className="label" htmlFor="role">Role</label>
          <select id="role" name="role" className="inp">
            <option value="EMPLOYEE">Employee</option>
            <option value="ADMIN">Admin</option>
          </select>
        </div>
        <button type="submit" disabled={pending} className="btn">
          {pending ? "Adding..." : "Add"}
        </button>
      </div>
    </form>
  );
}
