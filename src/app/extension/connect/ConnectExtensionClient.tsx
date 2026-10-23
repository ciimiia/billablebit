"use client";

import { useState } from "react";
import { createApiTokenAction } from "@/app/(app)/settings/actions";
import { CheckIcon, SpinnerIcon, XIcon } from "@/components/icons";

type Status = "idle" | "connecting" | "done" | "error";

export default function ConnectExtensionClient({ userName }: { userName: string }) {
  const [status, setStatus] = useState<Status>("idle");
  const [error, setError] = useState<string | null>(null);

  async function handleConnect() {
    setStatus("connecting");
    setError(null);
    const result = await createApiTokenAction("Chrome extension");
    if (result.error || !result.token) {
      setError(result.error ?? "Something went wrong.");
      setStatus("error");
      return;
    }
    setStatus("done");
    // Picked up by the extension's content script via this attribute.
    document.documentElement.setAttribute("data-billablebit-token", result.token);
  }

  return (
    <div className="card text-center space-y-4">
      {status !== "done" && (
        <>
          <h1 className="text-xl font-semibold text-slate-900 dark:text-slate-100">Connect BillableBit Timer</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Let the Chrome extension start and stop your timer for <span className="font-medium text-slate-700 dark:text-slate-300">{userName}</span>.
          </p>

          {error && (
            <p className="flex items-center gap-2 rounded-lg bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/30 px-3 py-2 text-sm text-red-600 dark:text-red-400 text-left">
              <XIcon className="h-4 w-4 shrink-0" />
              {error}
            </p>
          )}

          <button type="button" disabled={status === "connecting"} onClick={handleConnect} className="btn w-full">
            {status === "connecting" ? (
              <>
                <SpinnerIcon /> Connecting...
              </>
            ) : (
              "Connect"
            )}
          </button>
        </>
      )}

      {status === "done" && (
        <>
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-50 dark:bg-emerald-500/10">
            <CheckIcon className="h-6 w-6 text-emerald-600 dark:text-emerald-400" />
          </div>
          <h1 className="text-xl font-semibold text-slate-900 dark:text-slate-100">Connected</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            You can close this tab and start the timer from the extension.
          </p>
        </>
      )}
    </div>
  );
}
