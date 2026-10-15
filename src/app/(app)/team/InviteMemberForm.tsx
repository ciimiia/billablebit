"use client";

import { useActionState } from "react";
import { createInviteAction, type InviteState } from "./actions";
import CopyLinkButton from "@/components/CopyLinkButton";
import { CheckIcon } from "@/components/icons";

const initialState: InviteState = {};

export default function InviteMemberForm() {
  const [state, formAction, pending] = useActionState(createInviteAction, initialState);

  return (
    <form action={formAction} className="card space-y-3">
      <h2 className="font-medium">Invite person</h2>

      {state.error && (
        <p className="rounded-lg bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/30 px-3 py-2 text-sm text-red-600 dark:text-red-400">
          {state.error}
        </p>
      )}

      {state.inviteToken && (
        <div className="rounded-lg bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/30 px-3 py-2.5 text-sm text-emerald-700 dark:text-emerald-400 flex items-center justify-between gap-3 flex-wrap">
          <span className="flex items-center gap-1.5">
            <CheckIcon className="h-4 w-4 shrink-0" /> Invite created — share this link with them
          </span>
          <CopyLinkButton path={`/invite/${state.inviteToken}`} />
        </div>
      )}

      <div className="flex flex-wrap items-end gap-3">
        <div className="flex-1 min-w-[200px]">
          <label className="label" htmlFor="email">Email</label>
          <input id="email" name="email" type="email" required className="inp" placeholder="teammate@acme.com" />
        </div>
        <div>
          <label className="label" htmlFor="role">Role</label>
          <select id="role" name="role" className="inp">
            <option value="EMPLOYEE">Employee</option>
            <option value="ADMIN">Admin</option>
          </select>
        </div>
        <button type="submit" disabled={pending} className="btn">
          {pending ? "Creating..." : "Create invite"}
        </button>
      </div>
      <p className="text-xs text-slate-400 dark:text-slate-500">
        No email is sent automatically — copy the link above and send it to them yourself.
      </p>
    </form>
  );
}
