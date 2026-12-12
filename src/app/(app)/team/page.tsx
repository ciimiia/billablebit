import Link from "next/link";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/session";
import { setActiveAction, revokeInviteAction } from "./actions";
import InviteMemberForm from "./InviteMemberForm";
import OrgSettingsForm from "./OrgSettingsForm";
import KioskSettings from "./KioskSettings";
import CopyLinkButton from "@/components/CopyLinkButton";
import Avatar from "@/components/Avatar";

export const dynamic = "force-dynamic";

export default async function TeamPage() {
  const admin = await requireUser();
  if (admin.role !== "ADMIN") redirect("/dashboard");

  const [members, invites, organization] = await Promise.all([
    prisma.user.findMany({
      where: { organizationId: admin.organizationId },
      orderBy: { createdAt: "asc" },
    }),
    prisma.invite.findMany({
      where: { organizationId: admin.organizationId, acceptedAt: null, expiresAt: { gt: new Date() } },
      orderBy: { createdAt: "desc" },
    }),
    prisma.organization.findUnique({ where: { id: admin.organizationId } }),
  ]);

  return (
    <div className="space-y-6">
      <div className="card">
        <h2 className="font-medium mb-3">Organization settings</h2>
        <OrgSettingsForm
          tolerancePercent={organization?.tolerancePercent ?? 10}
          fiscalMonthStartDay={organization?.fiscalMonthStartDay ?? 1}
          targetHourlyRate={organization?.targetHourlyRateCents != null ? organization.targetHourlyRateCents / 100 : null}
          currency={organization?.defaultCurrency ?? "USD"}
          companyName={organization?.companyName ?? null}
          companyAddress={organization?.companyAddress ?? null}
          logoUrl={organization?.logoUrl ?? null}
          idleThresholdMinutes={organization?.idleThresholdMinutes ?? 10}
        />
      </div>

      <div className="card">
        <h2 className="font-medium mb-3">Kiosk mode</h2>
        <KioskSettings initialEnabled={organization?.kioskEnabled ?? false} initialCode={organization?.kioskCode ?? null} />
      </div>

      <InviteMemberForm />

      {invites.length > 0 && (
        <div className="card">
          <h2 className="font-medium mb-3">Pending invites</h2>
          <ul className="divide-y divide-slate-100 dark:divide-slate-800">
            {invites.map((i) => (
              <li key={i.id} className="py-3 flex items-center justify-between gap-3 flex-wrap">
                <div>
                  <p className="text-sm font-medium">{i.email}</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {i.role} · invited by {i.invitedByName} · expires {i.expiresAt.toLocaleDateString()}
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <CopyLinkButton path={`/invite/${i.token}`} />
                  <form action={revokeInviteAction.bind(null, i.id)}>
                    <button type="submit" className="btn-danger">Revoke</button>
                  </form>
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="card">
        <h2 className="font-medium mb-3">Team</h2>
        <ul className="divide-y divide-slate-100 dark:divide-slate-800">
          {members.map((m) => (
            <li key={m.id} className="py-3 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <Avatar name={m.name} avatarUrl={m.avatarUrl} />
                <div className="min-w-0">
                  <p className="text-sm font-medium truncate">
                    {m.name} {m.id === admin.id && <span className="text-slate-400 dark:text-slate-500">(you)</span>}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                    {m.jobTitle ? `${m.jobTitle} · ` : ""}{m.email} · {m.role} {!m.active && <span className="text-red-500 dark:text-red-400">· inactive</span>}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <Link href={`/team/${m.id}`} className="btn-ghost text-xs px-3 py-1.5">Profile</Link>
                {m.active ? (
                  <form action={setActiveAction.bind(null, m.id, false)}>
                    <button type="submit" disabled={m.id === admin.id} className="btn-danger">
                      Deactivate
                    </button>
                  </form>
                ) : (
                  <form action={setActiveAction.bind(null, m.id, true)}>
                    <button type="submit" className="btn-ghost text-xs px-3 py-1.5">Activate</button>
                  </form>
                )}
              </div>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
