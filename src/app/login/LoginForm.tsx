"use client";

import { useActionState } from "react";
import Link from "next/link";
import { loginAction, type ActionState } from "@/actions/auth";
import { MailIcon, ShieldIcon, SpinnerIcon, XIcon } from "@/components/icons";
import PasswordField from "@/components/PasswordField";

const initialState: ActionState = {};

export default function LoginForm({ next }: { next?: string }) {
  const [state, formAction, pending] = useActionState(loginAction, initialState);

  return (
    <form action={formAction} className="card space-y-4" noValidate>
      {next && <input type="hidden" name="next" value={next} />}
      <div>
        <h1 className="text-2xl font-semibold text-slate-900 dark:text-slate-50">Welcome back</h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Sign in to track your time</p>
      </div>

      {state.error && (
        <p className="flex items-center gap-2 rounded-lg bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/30 px-3 py-2 text-sm text-red-600 dark:text-red-400">
          <XIcon className="h-4 w-4 shrink-0" />
          {state.error}
        </p>
      )}

      <div>
        <label className="label" htmlFor="email">Email</label>
        <div className="relative">
          <MailIcon className="h-[18px] w-[18px] absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-500" />
          <input
            id="email"
            name="email"
            type="email"
            required
            placeholder="you@acme.com"
            className="inp pl-10"
            autoComplete="email"
            autoFocus
          />
        </div>
      </div>

      <PasswordField
        id="password"
        name="password"
        label="Password"
        autoComplete="current-password"
        placeholder="••••••••"
        required
      />

      <button type="submit" disabled={pending} className="btn w-full">
        {pending ? (
          <>
            <SpinnerIcon /> Signing in...
          </>
        ) : (
          "Sign in"
        )}
      </button>

      <p className="flex items-center justify-center gap-1.5 text-xs text-slate-400 dark:text-slate-500 pt-1">
        <ShieldIcon className="h-3.5 w-3.5" /> Your session is encrypted and never shared
      </p>

      <p className="text-center text-sm text-slate-500 dark:text-slate-400 pt-1">
        Don&apos;t have an account?{" "}
        <Link href="/register" className="text-orange-600 dark:text-orange-400 hover:underline font-medium">Sign up</Link>
      </p>
    </form>
  );
}
