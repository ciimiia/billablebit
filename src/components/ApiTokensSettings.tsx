"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createApiTokenAction, revokeApiTokenAction } from "@/app/(app)/settings/actions";
import { CopyIcon, SpinnerIcon, XIcon } from "@/components/icons";

type Token = { id: string; name: string; createdAt: string; lastUsedAt: string | null };

export default function ApiTokensSettings({ tokens }: { tokens: Token[] }) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [newToken, setNewToken] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  async function handleCreate() {
    setPending(true);
    setError(null);
    const result = await createApiTokenAction(name);
    setPending(false);
    if (result.error) {
      setError(result.error);
      return;
    }
    setNewToken(result.token ?? null);
    setName("");
    router.refresh();
  }

  async function handleCopy() {
    if (!newToken) return;
    try {
      await navigator.clipboard.writeText(newToken);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // ignore — user can still select and copy manually
    }
  }

  async function handleRevoke(id: string) {
    await revokeApiTokenAction(id);
    router.refresh();
  }

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-slate-200 dark:border-slate-700 p-3.5 flex items-center justify-between gap-3 flex-wrap">
        <div>
          <p className="text-sm font-medium text-slate-900 dark:text-slate-100">Chrome extension</p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Start and stop your timer from the browser toolbar.
          </p>
        </div>
        <a href="/billablebit-extension.zip" download className="btn-navy shrink-0 text-sm">
          Download for Chrome
        </a>
      </div>

      <details className="text-sm text-slate-500 dark:text-slate-400">
        <summary className="cursor-pointer font-medium text-slate-700 dark:text-slate-300">How to install</summary>
        <ol className="mt-2 space-y-1 list-decimal list-inside">
          <li>Unzip the downloaded file</li>
          <li>Open <code className="text-xs">chrome://extensions</code> and turn on <b>Developer mode</b></li>
          <li>Click <b>Load unpacked</b> and select the unzipped folder</li>
          <li>Click the new toolbar icon, paste a token from below, and connect</li>
        </ol>
      </details>

      <p className="text-sm text-slate-500 dark:text-slate-400">
        Generate a token below to connect the extension to your account.
      </p>

      {newToken && (
        <div className="rounded-lg bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/30 px-3 py-2.5 text-sm">
          <p className="text-emerald-800 dark:text-emerald-300 font-medium mb-1.5">
            Copy this token now — it won&apos;t be shown again.
          </p>
          <div className="flex items-center gap-2">
            <code className="flex-1 min-w-0 truncate rounded bg-white dark:bg-slate-900 border border-emerald-200 dark:border-emerald-500/30 px-2 py-1 text-xs text-slate-800 dark:text-slate-200">
              {newToken}
            </code>
            <button type="button" onClick={handleCopy} className="btn-ghost shrink-0 px-2.5 py-1.5 text-xs">
              {copied ? "Copied" : <CopyIcon className="h-3.5 w-3.5" />}
            </button>
          </div>
        </div>
      )}

      {error && (
        <p className="rounded-lg bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/30 px-3 py-2 text-sm text-red-600 dark:text-red-400">
          {error}
        </p>
      )}

      <div className="flex flex-wrap gap-2">
        <input
          type="text"
          placeholder="Token name (e.g. Chrome extension)"
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="inp flex-1 min-w-[200px]"
        />
        <button type="button" disabled={pending} onClick={handleCreate} className="btn-navy shrink-0">
          {pending ? (
            <>
              <SpinnerIcon /> Generating...
            </>
          ) : (
            "Generate token"
          )}
        </button>
      </div>

      {tokens.length > 0 && (
        <ul className="divide-y divide-slate-100 dark:divide-slate-800 border-t border-slate-100 dark:border-slate-800">
          {tokens.map((t) => (
            <li key={t.id} className="py-2.5 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">{t.name}</p>
                <p className="text-xs text-slate-400 dark:text-slate-500">
                  Created {new Date(t.createdAt).toLocaleDateString()}
                  {t.lastUsedAt ? ` · last used ${new Date(t.lastUsedAt).toLocaleDateString()}` : " · never used"}
                </p>
              </div>
              <button
                type="button"
                onClick={() => handleRevoke(t.id)}
                className="text-slate-400 dark:text-slate-500 hover:text-red-500 shrink-0"
                aria-label="Revoke token"
              >
                <XIcon className="h-4 w-4" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
