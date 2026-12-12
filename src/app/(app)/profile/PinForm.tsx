"use client";

import { useActionState, useEffect, useRef } from "react";
import { setPinAction, clearPinAction, type PinFormState } from "./actions";

const initialState: PinFormState = {};

export default function PinForm({ pinSet }: { pinSet: boolean }) {
  const [state, formAction, pending] = useActionState(setPinAction, initialState);
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state.success) formRef.current?.reset();
  }, [state.success]);

  return (
    <div className="space-y-3">
      <p className="text-sm text-slate-500 dark:text-slate-400">
        Set a 4-to-8 digit PIN to clock in/out from a shared device in <span className="font-medium">Kiosk mode</span>,
        without logging in. {pinSet ? "A PIN is currently set." : "No PIN set yet."}
      </p>
      <form ref={formRef} action={formAction} className="space-y-3">
        {state.error && (
          <p className="rounded-lg bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/30 px-3 py-2 text-sm text-red-600 dark:text-red-400">
            {state.error}
          </p>
        )}
        {state.success && (
          <p className="rounded-lg bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/30 px-3 py-2 text-sm text-emerald-700 dark:text-emerald-400">
            PIN saved.
          </p>
        )}
        <div className="flex flex-wrap items-end gap-3">
          <div className="min-w-[140px]">
            <label className="label" htmlFor="pin">New PIN</label>
            <input id="pin" name="pin" type="password" inputMode="numeric" pattern="\d{4,8}" required minLength={4} maxLength={8} className="inp" />
          </div>
          <div className="min-w-[140px]">
            <label className="label" htmlFor="confirmPin">Confirm PIN</label>
            <input id="confirmPin" name="confirmPin" type="password" inputMode="numeric" pattern="\d{4,8}" required minLength={4} maxLength={8} className="inp" />
          </div>
          <button type="submit" disabled={pending} className="btn">
            {pending ? "Saving..." : pinSet ? "Change PIN" : "Set PIN"}
          </button>
        </div>
      </form>
      {pinSet && (
        <form action={clearPinAction}>
          <button type="submit" className="btn-ghost text-xs px-3 py-1.5">Remove PIN</button>
        </form>
      )}
    </div>
  );
}
