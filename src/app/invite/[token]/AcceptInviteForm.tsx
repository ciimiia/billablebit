"use client";

import { useActionState, useState } from "react";
import { acceptInviteAction, type AcceptInviteState } from "./actions";
import { CheckIcon, MailIcon, ShieldIcon, SpinnerIcon, UserIcon, XIcon } from "@/components/icons";
import PasswordField from "@/components/PasswordField";

const initialState: AcceptInviteState = {};

export default function AcceptInviteForm({
  token,
  email,
  organizationName,
  role,
}: {
  token: string;
  email: string;
  organizationName: string;
  role: "ADMIN" | "EMPLOYEE";
}) {
  const [state, formAction, pending] = useActionState(acceptInviteAction, initialState);
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [clientError, setClientError] = useState<string | undefined>();

  const lengthOk = password.length >= 8;
  const matchOk = confirmPassword.length > 0 && password === confirmPassword;

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    setClientError(undefined);
    if (!lengthOk) {
      e.preventDefault();
      setClientError("Password must be at least 8 characters.");
      return;
    }
    if (!matchOk) {
      e.preventDefault();
      setClientError("Passwords don't match.");
      return;
    }
  }

  const error = clientError ?? state.error;

  return (
    <form action={formAction} onSubmit={handleSubmit} className="card space-y-4" noValidate>
      <input type="hidden" name="token" value={token} />

      <div>
        <h1 className="text-2xl font-semibold text-slate-900 dark:text-slate-50">Join {organizationName}</h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          You&apos;ve been invited as {role === "ADMIN" ? "an admin" : "an employee"}. Set a password to finish.
        </p>
      </div>

      {error && (
        <p className="flex items-center gap-2 rounded-lg bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/30 px-3 py-2 text-sm text-red-600 dark:text-red-400">
          <XIcon className="h-4 w-4 shrink-0" />
          {error}
        </p>
      )}

      <div>
        <label className="label">Email</label>
        <div className="relative">
          <MailIcon className="h-[18px] w-[18px] absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-500" />
          <input
            type="email"
            value={email}
            disabled
            className="inp pl-10 opacity-70 cursor-not-allowed"
          />
        </div>
      </div>

      <div>
        <label className="label" htmlFor="name">Your name</label>
        <div className="relative">
          <UserIcon className="h-[18px] w-[18px] absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-500" />
          <input
            id="name"
            name="name"
            type="text"
            required
            placeholder="Jane Doe"
            className="inp pl-10"
            autoComplete="name"
            autoFocus
          />
        </div>
      </div>

      <div>
        <PasswordField
          id="password"
          name="password"
          label="Password"
          autoComplete="new-password"
          placeholder="••••••••"
          required
          minLength={8}
          value={password}
          onChange={setPassword}
        />
        {password.length > 0 && (
          <p className={`mt-1.5 flex items-center gap-1.5 text-xs ${lengthOk ? "text-emerald-600 dark:text-emerald-400" : "text-slate-400 dark:text-slate-500"}`}>
            <CheckIcon className="h-3 w-3" /> At least 8 characters
          </p>
        )}
      </div>

      <div>
        <PasswordField
          id="confirmPassword"
          name="confirmPassword"
          label="Confirm password"
          autoComplete="new-password"
          placeholder="••••••••"
          required
          value={confirmPassword}
          onChange={setConfirmPassword}
        />
        {confirmPassword.length > 0 && !matchOk && (
          <p className="mt-1.5 text-xs text-red-500 dark:text-red-400">Passwords don&apos;t match</p>
        )}
      </div>

      <button type="submit" disabled={pending} className="btn w-full">
        {pending ? (
          <>
            <SpinnerIcon /> Joining...
          </>
        ) : (
          "Accept invite & join"
        )}
      </button>

      <p className="flex items-center justify-center gap-1.5 text-xs text-slate-400 dark:text-slate-500 pt-1">
        <ShieldIcon className="h-3.5 w-3.5" /> Passwords are hashed and never stored in plain text
      </p>
    </form>
  );
}
