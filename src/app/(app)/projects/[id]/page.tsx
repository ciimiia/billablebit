import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/session";
import { updateProjectSettingsAction } from "../actions";
import { archiveTaskAction, restoreTaskAction } from "./taskActions";
import TaskForm from "./TaskForm";
import BudgetProgressBar from "@/components/BudgetProgressBar";
import { computeProjectUsageMap } from "@/lib/projectBudget";
import { formatMoney } from "@/lib/money";
import { formatHours } from "@/lib/tz";

export const dynamic = "force-dynamic";

export default async function ProjectDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  if (user.role !== "ADMIN") redirect("/dashboard");

  const { id } = await params;

  const [project, clients, tasks, organization] = await Promise.all([
    prisma.project.findFirst({ where: { id, organizationId: user.organizationId }, include: { client: true } }),
    prisma.client.findMany({ where: { organizationId: user.organizationId, archived: false }, orderBy: { name: "asc" } }),
    prisma.task.findMany({ where: { projectId: id }, orderBy: [{ archived: "asc" }, { name: "asc" }] }),
    prisma.organization.findUnique({ where: { id: user.organizationId } }),
  ]);

  if (!project) notFound();

  const currency = organization?.defaultCurrency ?? "USD";
  const usage = (await computeProjectUsageMap(user.organizationId, [project.id])).get(project.id);

  const isFixedPrice = project.pricingModel === "FIXED_PRICE";
  const fixedAmountCents = project.fixedAmountCents ?? 0;
  const hoursUsed = usage?.hoursUsed ?? 0;
  const costUsedCents = usage?.costUsedCents ?? 0;
  const profitCents = fixedAmountCents - costUsedCents;
  const effectiveRateCents = hoursUsed > 0 ? fixedAmountCents / hoursUsed : null;
  const targetRateCents = organization?.targetHourlyRateCents ?? null;
  const belowTarget = effectiveRateCents !== null && targetRateCents !== null && effectiveRateCents < targetRateCents;
  const overEstimate = project.budgetHours != null && hoursUsed > project.budgetHours;

  return (
    <div className="space-y-6">
      <Link href="/projects" className="text-sm text-orange-600 dark:text-orange-400 hover:underline">← Back to projects</Link>

      <div className="card">
        <div className="flex items-center gap-3">
          <span className="h-3 w-3 rounded-full shrink-0" style={{ backgroundColor: project.color }} />
          <h1 className="text-lg font-semibold text-slate-900 dark:text-slate-100">{project.name}</h1>
        </div>

        <form action={updateProjectSettingsAction} className="mt-4 flex flex-wrap items-end gap-3">
          <input type="hidden" name="projectId" value={project.id} />
          <div className="min-w-[200px]">
            <label className="label" htmlFor="clientId">Client</label>
            <select id="clientId" name="clientId" defaultValue={project.clientId ?? ""} className="inp">
              <option value="">No client</option>
              {clients.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          </div>
          <div className="min-w-[120px]">
            <label className="label" htmlFor="budgetHours">Budget hours</label>
            <input
              id="budgetHours"
              name="budgetHours"
              type="number"
              step="0.5"
              min="0"
              defaultValue={project.budgetHours ?? ""}
              className="inp"
              placeholder="Optional"
            />
          </div>
          <div className="min-w-[120px]">
            <label className="label" htmlFor="budgetAmount">Budget ({currency})</label>
            <input
              id="budgetAmount"
              name="budgetAmount"
              type="number"
              step="0.01"
              min="0"
              defaultValue={project.budgetAmountCents != null ? (project.budgetAmountCents / 100).toFixed(2) : ""}
              className="inp"
              placeholder="Optional"
            />
          </div>
          <div className="min-w-[140px]">
            <label className="label" htmlFor="pricingModel">Pricing</label>
            <select id="pricingModel" name="pricingModel" defaultValue={project.pricingModel} className="inp">
              <option value="HOURLY">Hourly</option>
              <option value="FIXED_PRICE">Fixed price</option>
            </select>
          </div>
          <div className="min-w-[120px]">
            <label className="label" htmlFor="fixedAmount">Fixed amount ({currency})</label>
            <input
              id="fixedAmount"
              name="fixedAmount"
              type="number"
              step="0.01"
              min="0"
              defaultValue={project.fixedAmountCents != null ? (project.fixedAmountCents / 100).toFixed(2) : ""}
              className="inp"
              placeholder="If fixed price"
            />
          </div>
          <label className="flex items-center gap-2 pb-2.5 text-sm text-slate-600 dark:text-slate-400 cursor-pointer">
            <input
              type="checkbox"
              name="defaultBillable"
              value="true"
              defaultChecked={project.defaultBillable}
              className="h-4 w-4 rounded border-slate-300 dark:border-slate-600 dark:bg-slate-800 text-orange-600 focus:ring-orange-500/40"
            />
            Billable by default
          </label>
          <button type="submit" className="btn-ghost">Save</button>
        </form>

        {usage && (project.budgetHours || project.budgetAmountCents) && (
          <div className="mt-4 pt-4 border-t border-slate-100 dark:border-slate-800 space-y-3">
            {project.budgetHours && usage.hoursPct !== null && (
              <BudgetProgressBar
                label="Hours"
                pct={usage.hoursPct}
                usedLabel={formatHours(usage.hoursUsed)}
                budgetLabel={formatHours(project.budgetHours)}
              />
            )}
            {project.budgetAmountCents && usage.amountPct !== null && (
              <BudgetProgressBar
                label="Budget"
                pct={usage.amountPct}
                usedLabel={formatMoney(usage.amountUsedCents, currency)}
                budgetLabel={formatMoney(project.budgetAmountCents, currency)}
              />
            )}
          </div>
        )}
      </div>

      {isFixedPrice && (
        <div className="card">
          <h2 className="font-medium mb-3">Fixed-price summary</h2>

          {(belowTarget || overEstimate) && (
            <div className="mb-3 space-y-2">
              {belowTarget && (
                <p className="rounded-lg bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/30 px-3 py-2 text-sm text-red-600 dark:text-red-400">
                  Effective rate ({formatMoney(effectiveRateCents ?? 0, currency)}/hr) is below the organization&apos;s target rate ({formatMoney(targetRateCents ?? 0, currency)}/hr).
                </p>
              )}
              {overEstimate && (
                <p className="rounded-lg bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/30 px-3 py-2 text-sm text-amber-700 dark:text-amber-400">
                  Hours spent ({formatHours(hoursUsed)}) exceed the estimate ({formatHours(project.budgetHours ?? 0)}).
                </p>
              )}
            </div>
          )}

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div>
              <p className="text-xs text-slate-400 dark:text-slate-500 uppercase tracking-wide">Hours spent</p>
              <p className="mt-1 text-lg font-semibold text-slate-900 dark:text-slate-100">{formatHours(hoursUsed)}</p>
            </div>
            <div>
              <p className="text-xs text-slate-400 dark:text-slate-500 uppercase tracking-wide">Cost</p>
              <p className="mt-1 text-lg font-semibold text-slate-900 dark:text-slate-100">{formatMoney(costUsedCents, currency)}</p>
            </div>
            <div>
              <p className="text-xs text-slate-400 dark:text-slate-500 uppercase tracking-wide">Profit</p>
              <p className={`mt-1 text-lg font-semibold ${profitCents < 0 ? "text-red-600 dark:text-red-400" : "text-slate-900 dark:text-slate-100"}`}>
                {formatMoney(profitCents, currency)}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-400 dark:text-slate-500 uppercase tracking-wide">Effective rate</p>
              <p className={`mt-1 text-lg font-semibold ${belowTarget ? "text-red-600 dark:text-red-400" : "text-slate-900 dark:text-slate-100"}`}>
                {effectiveRateCents === null ? "–" : `${formatMoney(effectiveRateCents, currency)}/hr`}
              </p>
              {targetRateCents !== null && (
                <p className="text-xs text-slate-400 dark:text-slate-500 mt-0.5">Target: {formatMoney(targetRateCents, currency)}/hr</p>
              )}
            </div>
          </div>
        </div>
      )}

      <div className="card space-y-4">
        <div>
          <h2 className="font-medium mb-3">New task</h2>
          <TaskForm projectId={project.id} />
        </div>

        <div className="border-t border-slate-100 dark:border-slate-800 pt-4">
          <h2 className="font-medium mb-3">Tasks</h2>
          {tasks.length === 0 ? (
            <p className="text-sm text-slate-500 dark:text-slate-400">No tasks yet.</p>
          ) : (
            <ul className="divide-y divide-slate-100 dark:divide-slate-800">
              {tasks.map((t) => (
                <li key={t.id} className="py-2.5 flex items-center justify-between gap-3">
                  <span className={t.archived ? "text-slate-400 dark:text-slate-600 line-through" : ""}>{t.name}</span>
                  {t.archived ? (
                    <form action={restoreTaskAction.bind(null, t.id, project.id)}>
                      <button type="submit" className="btn-ghost text-xs px-3 py-1.5">Restore</button>
                    </form>
                  ) : (
                    <form action={archiveTaskAction.bind(null, t.id, project.id)}>
                      <button type="submit" className="btn-danger">Archive</button>
                    </form>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
