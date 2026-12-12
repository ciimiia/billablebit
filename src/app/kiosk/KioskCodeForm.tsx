"use client";

import { useActionState } from "react";
import { unlockKioskAction, type KioskUnlockState } from "./actions";
import Logo from "@/components/Logo";
import BrandWordmark from "@/components/BrandWordmark";

export default function KioskCodeForm() {
  const [state, formAction, pending] = useActionState<KioskUnlockState, FormData>(unlockKioskAction, {});

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-950 px-4">
      <div className="card w-full max-w-sm text-center">
        <div className="flex flex-col items-center gap-2 mb-6">
          <Logo className="h-12 w-12" />
          <BrandWordmark className="text-lg" />
        </div>
        <h1 className="font-semibold text-lg mb-1">Kiosk mode</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mb-5">
          Enter this device&apos;s kiosk code to unlock shared clock in/out. Get it from your admin&apos;s Organization settings.
        </p>
        <form action={formAction} className="space-y-3">
          <input
            name="code"
            autoFocus
            maxLength={6}
            placeholder="DEVICE CODE"
            className="inp text-center tracking-[0.3em] font-mono uppercase text-lg"
          />
          {state.error && <p className="text-sm text-red-600 dark:text-red-400">{state.error}</p>}
          <button type="submit" disabled={pending} className="btn-lg w-full">
            {pending ? "Checking…" : "Unlock"}
          </button>
        </form>
      </div>
    </div>
  );
}
