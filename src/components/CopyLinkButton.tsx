"use client";

import { useState } from "react";
import { CheckIcon, CopyIcon } from "@/components/icons";

/** Copies an absolute URL built from `path` (relative, e.g. "/invite/abc") to the clipboard. */
export default function CopyLinkButton({ path }: { path: string }) {
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    const url = `${window.location.origin}${path}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // clipboard API unavailable — nothing more we can do here
    }
  }

  return (
    <button type="button" onClick={handleCopy} className="btn-ghost text-xs px-3 py-1.5">
      {copied ? (
        <>
          <CheckIcon className="h-3.5 w-3.5 text-emerald-500" /> Copied
        </>
      ) : (
        <>
          <CopyIcon className="h-3.5 w-3.5" /> Copy link
        </>
      )}
    </button>
  );
}
