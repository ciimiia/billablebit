"use client";

import { useActionState, useEffect, useRef } from "react";
import { changePasswordAction, type PasswordFormState } from "./actions";

const initialState: PasswordFormState = {};

export default function PasswordForm() {
  const [state, formAction, pending] = useActionState(changePasswordAction, initialState);
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state.success) formRef.current?.reset();
  }, [state.success]);

  return (
    <form ref={formRef} action={formAction} className="space-y-3">
      {state.error && (
        <p className="rounded-lg bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/30 px-3 py-2 text-sm text-red-600 dark:text-red-400">
          {state.error}
        </p>
      )}
      {state.success && (
        <p className="rounded-lg bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/30 px-3 py-2 text-sm text-emerald-700 dark:text-emerald-400">
          Password changed.
        </p>
      )}
      <div className="flex flex-wrap items-end gap-3">
        <div className="min-w-[180px]">
          <label className="label" htmlFor="currentPassword">Current password</label>
          <input id="currentPassword" name="currentPassword" type="password" required className="inp" />
        </div>
        <div className="min-w-[180px]">
          <label className="label" htmlFor="newPassword">New password</label>
          <input id="newPassword" name="newPassword" type="password" required minLength={8} className="inp" />
        </div>
        <button type="submit" disabled={pending} className="btn">
          {pending ? "Saving..." : "Change password"}
        </button>
      </div>
      <p className="text-xs text-slate-400 dark:text-slate-500">At least 8 characters. Your other sessions stay signed in.</p>
    </form>
  );
}
