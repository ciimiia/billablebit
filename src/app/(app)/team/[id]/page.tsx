import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/session";
import { getOffsetMinutes, ymd } from "@/lib/tz";
import { formatMoney } from "@/lib/money";
import { createBillRateAction, createCostRateAction, deleteBillRateAction, deleteCostRateAction } from "./rateActions";
import { deleteEmploymentTargetAction } from "./targetActions";
import RateForm from "./RateForm";
import TargetForm from "./TargetForm";

const EMPLOYMENT_TYPE_LABEL: Record<string, string> = {
  FULL_TIME: "Full time",
  PART_TIME: "Part time",
  CUSTOM: "Custom",
};

export const dynamic = "force-dynamic";

export default async function TeamMemberPage({ params }: { params: Promise<{ id: string }> }) {
  const admin = await requireUser();
  if (admin.role !== "ADMIN") redirect("/dashboard");

  const { id } = await params;
  const offsetMin = await getOffsetMinutes();

  const [member, organization, projects, billRates, costRates, targets] = await Promise.all([
    prisma.user.findFirst({ where: { id, organizationId: admin.organizationId } }),
    prisma.organization.findUnique({ where: { id: admin.organizationId } }),
    prisma.project.findMany({ where: { organizationId: admin.organizationId, archived: false }, orderBy: { name: "asc" } }),
    prisma.billRate.findMany({ where: { userId: id, organizationId: admin.organizationId }, include: { project: true }, orderBy: { validFrom: "desc" } }),
    prisma.costRate.findMany({ where: { userId: id, organizationId: admin.organizationId }, include: { project: true }, orderBy: { validFrom: "desc" } }),
    prisma.employmentTarget.findMany({ where: { userId: id, organizationId: admin.organizationId }, orderBy: { validFrom: "desc" } }),
  ]);

  if (!member || !organization) notFound();

  return (
    <div className="space-y-6">
      <Link href="/team" className="text-sm text-violet-600 dark:text-violet-400 hover:underline">← Back to team</Link>

      <div className="card">
        <h1 className="text-lg font-semibold text-slate-900 dark:text-slate-100">{member.name}</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">{member.email} · {member.role}</p>
      </div>

      <div className="card space-y-4">
        <div>
          <h2 className="font-medium mb-3">New monthly target</h2>
          <TargetForm userId={member.id} />
        </div>

        <div className="border-t border-slate-100 dark:border-slate-800 pt-4">
          <h2 className="font-medium mb-3">Target history</h2>
          {targets.length === 0 ? (
            <p className="text-sm text-slate-500 dark:text-slate-400">No targets set yet.</p>
          ) : (
            <ul className="divide-y divide-slate-100 dark:divide-slate-800">
              {targets.map((t) => (
                <li key={t.id} className="py-2.5 flex items-center justify-between gap-3">
                  <div>
                    <span className="text-sm font-medium">{t.monthlyHours}h/mo</span>
                    <span className="text-sm text-slate-500 dark:text-slate-400"> · {EMPLOYMENT_TYPE_LABEL[t.type]} · from {ymd(t.validFrom, offsetMin)}</span>
                  </div>
                  <form action={deleteEmploymentTargetAction.bind(null, t.id, member.id)}>
                    <button type="submit" className="btn-danger">Delete</button>
                  </form>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      <div className="card space-y-4">
        <div>
          <h2 className="font-medium mb-3">New bill rate</h2>
          <RateForm action={createBillRateAction} userId={member.id} projects={projects} defaultCurrency={organization.defaultCurrency} />
        </div>

        <div className="border-t border-slate-100 dark:border-slate-800 pt-4">
          <h2 className="font-medium mb-3">Bill rate history</h2>
          {billRates.length === 0 ? (
            <p className="text-sm text-slate-500 dark:text-slate-400">No bill rates set yet.</p>
          ) : (
            <ul className="divide-y divide-slate-100 dark:divide-slate-800">
              {billRates.map((r) => (
                <li key={r.id} className="py-2.5 flex items-center justify-between gap-3">
                  <div>
                    <span className="text-sm font-medium">{formatMoney(r.amountCents, r.currency)}/hr</span>
                    <span className="text-sm text-slate-500 dark:text-slate-400"> · {r.project ? r.project.name : "All projects"} · from {ymd(r.validFrom, offsetMin)}</span>
                  </div>
                  <form action={deleteBillRateAction.bind(null, r.id, member.id)}>
                    <button type="submit" className="btn-danger">Delete</button>
                  </form>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      <div className="card space-y-4">
        <div>
          <h2 className="font-medium mb-3">New cost rate</h2>
          <RateForm action={createCostRateAction} userId={member.id} projects={projects} defaultCurrency={organization.defaultCurrency} />
        </div>

        <div className="border-t border-slate-100 dark:border-slate-800 pt-4">
          <h2 className="font-medium mb-3">Cost rate history</h2>
          {costRates.length === 0 ? (
            <p className="text-sm text-slate-500 dark:text-slate-400">No cost rates set yet.</p>
          ) : (
            <ul className="divide-y divide-slate-100 dark:divide-slate-800">
              {costRates.map((r) => (
                <li key={r.id} className="py-2.5 flex items-center justify-between gap-3">
                  <div>
                    <span className="text-sm font-medium">{formatMoney(r.amountCents, r.currency)}/hr</span>
                    <span className="text-sm text-slate-500 dark:text-slate-400"> · {r.project ? r.project.name : "All projects"} · from {ymd(r.validFrom, offsetMin)}</span>
                  </div>
                  <form action={deleteCostRateAction.bind(null, r.id, member.id)}>
                    <button type="submit" className="btn-danger">Delete</button>
                  </form>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
