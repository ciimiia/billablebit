"use client";

import { useEffect, useRef, useState } from "react";
import { useActionState } from "react";
import { kioskPunchAction, exitKioskAction, type KioskPunchState } from "./actions";
import Avatar from "@/components/Avatar";
import Logo from "@/components/Logo";
import BrandWordmark from "@/components/BrandWordmark";
import { ClockIcon, XIcon } from "@/components/icons";

type Member = { id: string; name: string; avatarUrl: string | null; pinSet: boolean; clockedIn: boolean };

export default function KioskScreen({ organizationName, members }: { organizationName: string; members: Member[] }) {
  const [active, setActive] = useState<Member | null>(null);

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 px-4 py-8">
      <div className="mx-auto max-w-3xl">
        <div className="flex items-center justify-between mb-8">
          <div className="flex items-center gap-2.5">
            <Logo className="h-9 w-9" />
            <div>
              <BrandWordmark className="text-base" />
              <p className="text-xs text-slate-400 dark:text-slate-500">{organizationName} · Kiosk</p>
            </div>
          </div>
          <form action={exitKioskAction}>
            <button type="submit" className="btn-ghost text-xs px-3 py-1.5">Exit kiosk</button>
          </form>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          {members.map((m) => (
            <button
              key={m.id}
              type="button"
              disabled={!m.pinSet}
              onClick={() => setActive(m)}
              className="card card-hover text-left flex items-center gap-3 disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <Avatar name={m.name} avatarUrl={m.avatarUrl} size="lg" />
              <div className="min-w-0">
                <p className="text-sm font-semibold truncate">{m.name}</p>
                <p className={`text-xs flex items-center gap-1 ${m.clockedIn ? "text-emerald-600 dark:text-emerald-400" : "text-slate-400 dark:text-slate-500"}`}>
                  <ClockIcon className="h-3 w-3" />
                  {!m.pinSet ? "No PIN set" : m.clockedIn ? "Clocked in" : "Clocked out"}
                </p>
              </div>
            </button>
          ))}
        </div>
      </div>

      {active && <PinPadModal member={active} onClose={() => setActive(null)} />}
    </div>
  );
}

function PinPadModal({ member, onClose }: { member: Member; onClose: () => void }) {
  const [state, formAction, pending] = useActionState<KioskPunchState, FormData>(kioskPunchAction, {});
  const [pin, setPin] = useState("");
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state.success) onClose();
  }, [state.success, onClose]);

  function press(digit: string) {
    if (pin.length >= 8) return;
    setPin((p) => p + digit);
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-4">
      <div className="modal-panel w-full max-w-xs text-center">
        <div className="flex items-center justify-between mb-4">
          <p className="font-semibold text-sm">{member.name}</p>
          <button type="button" onClick={onClose} className="p-1 text-slate-400 dark:text-slate-500" aria-label="Close">
            <XIcon className="h-4 w-4" />
          </button>
        </div>

        <div className="mb-4 flex justify-center gap-2">
          {Array.from({ length: Math.max(pin.length, 4) }).map((_, i) => (
            <span
              key={i}
              className={`h-3 w-3 rounded-full ${i < pin.length ? "bg-[var(--brand-from)]" : "bg-slate-200 dark:bg-slate-700"}`}
            />
          ))}
        </div>

        {state.error && <p className="text-sm text-red-600 dark:text-red-400 mb-3">{state.error}</p>}

        <div className="grid grid-cols-3 gap-2 mb-4">
          {["1", "2", "3", "4", "5", "6", "7", "8", "9"].map((d) => (
            <button key={d} type="button" onClick={() => press(d)} className="btn-ghost text-lg py-3">
              {d}
            </button>
          ))}
          <button type="button" onClick={() => setPin((p) => p.slice(0, -1))} className="btn-ghost text-sm py-3">
            Del
          </button>
          <button key="0" type="button" onClick={() => press("0")} className="btn-ghost text-lg py-3">
            0
          </button>
          <button type="button" onClick={() => setPin("")} className="btn-ghost text-sm py-3">
            Clear
          </button>
        </div>

        <form ref={formRef} action={formAction} className="space-y-2">
          <input type="hidden" name="userId" value={member.id} />
          <input type="hidden" name="pin" value={pin} />
          <button type="submit" disabled={pending || pin.length < 4} className="btn-lg w-full">
            {pending ? "Checking…" : member.clockedIn ? "Clock out" : "Clock in"}
          </button>
        </form>
      </div>
    </div>
  );
}
