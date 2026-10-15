import Link from "next/link";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";
import { logoutAction } from "@/actions/auth";
import Logo from "@/components/Logo";
import { XIcon } from "@/components/icons";
import AcceptInviteForm from "./AcceptInviteForm";

export const dynamic = "force-dynamic";

function AuthShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-[radial-gradient(60%_50%_at_50%_0%,rgba(139,92,246,0.08),transparent)] dark:bg-[radial-gradient(60%_50%_at_50%_0%,rgba(139,92,246,0.15),transparent)] bg-slate-50 dark:bg-slate-950">
      <div className="w-full max-w-sm">
        <Link href="/" className="flex items-center justify-center gap-2 mb-6">
          <Logo />
          <span className="font-semibold text-slate-900 dark:text-slate-100">Timesheet</span>
        </Link>
        {children}
      </div>
    </div>
  );
}

export default async function InvitePage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const invite = await prisma.invite.findUnique({ where: { token }, include: { organization: true } });

  if (!invite || invite.acceptedAt || invite.expiresAt < new Date()) {
    return (
      <AuthShell>
        <div className="card space-y-3 text-center">
          <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-full bg-red-50 dark:bg-red-500/10 text-red-500 dark:text-red-400">
            <XIcon className="h-5 w-5" />
          </div>
          <h1 className="text-lg font-semibold text-slate-900 dark:text-slate-50">Invite not available</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            This invite link is invalid, has already been used, or has expired. Ask your admin to send a new one.
          </p>
          <Link href="/login" className="btn-ghost w-full">Go to sign in</Link>
        </div>
      </AuthShell>
    );
  }

  const currentUser = await getCurrentUser();
  if (currentUser) {
    return (
      <AuthShell>
        <div className="card space-y-3 text-center">
          <h1 className="text-lg font-semibold text-slate-900 dark:text-slate-50">You&apos;re already signed in</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            You&apos;re signed in as {currentUser.name}. Sign out first, then open this invite link again to accept it with a different account.
          </p>
          <form action={logoutAction}>
            <button type="submit" className="btn w-full">Sign out</button>
          </form>
          <Link href="/dashboard" className="btn-ghost w-full">Go to dashboard</Link>
        </div>
      </AuthShell>
    );
  }

  return (
    <AuthShell>
      <AcceptInviteForm
        token={token}
        email={invite.email}
        organizationName={invite.organization.name}
        role={invite.role}
      />
    </AuthShell>
  );
}
