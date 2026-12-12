"use client";

import { useState, useTransition } from "react";
import { regenerateKioskCodeAction, setKioskEnabledAction } from "./actions";

export default function KioskSettings({
  initialEnabled,
  initialCode,
}: {
  initialEnabled: boolean;
  initialCode: string | null;
}) {
  const [enabled, setEnabled] = useState(initialEnabled);
  const [code, setCode] = useState(initialCode);
  const [pending, startTransition] = useTransition();

  function toggle() {
    const next = !enabled;
    startTransition(async () => {
      const result = await setKioskEnabledAction(next);
      setEnabled(result.kioskEnabled);
      setCode(result.kioskCode);
    });
  }

  function regenerate() {
    startTransition(async () => {
      const result = await regenerateKioskCodeAction();
      setEnabled(result.kioskEnabled);
      setCode(result.kioskCode);
    });
  }

  return (
    <div>
      <p className="text-sm text-slate-500 dark:text-slate-400 mb-4">
        Let any device open <code>/kiosk</code>, enter this code, and clock team members in or out by PIN — no login
        needed on the shared device. Each person sets their own PIN from their Profile page.
      </p>

      <div className="flex items-center justify-between gap-3 flex-wrap">
        <button type="button" onClick={toggle} disabled={pending} className={enabled ? "btn-ghost" : "btn"}>
          {enabled ? "Disable kiosk mode" : "Enable kiosk mode"}
        </button>

        {enabled && code && (
          <div className="flex items-center gap-2">
            <span className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-4 py-2 font-mono tracking-[0.3em] text-lg">
              {code}
            </span>
            <button type="button" onClick={regenerate} disabled={pending} className="btn-ghost text-xs px-3 py-1.5">
              Regenerate
            </button>
            <a href="/kiosk" target="_blank" rel="noreferrer" className="btn-ghost text-xs px-3 py-1.5">
              Open kiosk screen
            </a>
          </div>
        )}
      </div>
    </div>
  );
}
