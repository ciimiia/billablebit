import Link from "next/link";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/session";
import { createProjectAction, archiveProjectAction, restoreProjectAction } from "./actions";
import { deleteTagAction } from "./tagActions";
import { archiveClientAction, restoreClientAction } from "./clientActions";
import TagForm from "./TagForm";
import ClientForm from "./ClientForm";
import BudgetProgressBar from "@/components/BudgetProgressBar";
import { computeProjectUsageMap } from "@/lib/projectBudget";
import { formatMoney } from "@/lib/money";
import { formatHours } from "@/lib/tz";

export const dynamic = "force-dynamic";

export default async function ProjectsPage() {
  const user = await requireUser();
  if (user.role !== "ADMIN") redirect("/dashboard");

  const [projects, tags, clients, organization] = await Promise.all([
    prisma.project.findMany({
      where: { organizationId: user.organizationId },
      include: { client: true },
      orderBy: [{ archived: "asc" }, { name: "asc" }],
    }),
    prisma.tag.findMany({
      where: { organizationId: user.organizationId },
      orderBy: { name: "asc" },
    }),
    prisma.client.findMany({
      where: { organizationId: user.organizationId },
      orderBy: [{ archived: "asc" }, { name: "asc" }],
    }),
    prisma.organization.findUnique({ where: { id: user.organizationId } }),
  ]);

  const activeClients = clients.filter((c) => !c.archived);
  const currency = organization?.defaultCurrency ?? "USD";
  const usageMap = await computeProjectUsageMap(user.organizationId, projects.map((p) => p.id));

  return (
    <div className="space-y-6">
      <div className="card">
        <h2 className="font-medium mb-3">New project</h2>
        <form action={createProjectAction} className="flex flex-wrap items-end gap-3">
          <div className="flex-1 min-w-[200px]">
            <label className="label" htmlFor="name">Name</label>
            <input id="name" name="name" type="text" required className="inp" />
          </div>
          <div className="min-w-[160px]">
            <label className="label" htmlFor="clientId">Client</label>
            <select id="clientId" name="clientId" className="inp">
              <option value="">No client</option>
              {activeClients.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="label" htmlFor="color">Color</label>
            <input id="color" name="color" type="color" defaultValue="#6366f1" className="h-9 w-16 rounded-lg border border-slate-300 dark:border-slate-600 dark:bg-slate-800" />
          </div>
          <div className="min-w-[120px]">
            <label className="label" htmlFor="budgetHours">Budget hours</label>
            <input id="budgetHours" name="budgetHours" type="number" step="0.5" min="0" className="inp" placeholder="Optional" />
          </div>
          <div className="min-w-[120px]">
            <label className="label" htmlFor="budgetAmount">Budget ({currency})</label>
            <input id="budgetAmount" name="budgetAmount" type="number" step="0.01" min="0" className="inp" placeholder="Optional" />
          </div>
          <div className="min-w-[140px]">
            <label className="label" htmlFor="pricingModel">Pricing</label>
            <select id="pricingModel" name="pricingModel" defaultValue="HOURLY" className="inp">
              <option value="HOURLY">Hourly</option>
              <option value="FIXED_PRICE">Fixed price</option>
            </select>
          </div>
          <div className="min-w-[120px]">
            <label className="label" htmlFor="fixedAmount">Fixed amount ({currency})</label>
            <input id="fixedAmount" name="fixedAmount" type="number" step="0.01" min="0" className="inp" placeholder="If fixed price" />
          </div>
          <label className="flex items-center gap-2 pb-2.5 text-sm text-slate-600 dark:text-slate-400 cursor-pointer">
            <input
              type="checkbox"
              name="defaultBillable"
              value="true"
              defaultChecked
              className="h-4 w-4 rounded border-slate-300 dark:border-slate-600 dark:bg-slate-800 text-violet-600 focus:ring-violet-500/40"
            />
            Billable by default
          </label>
          <button type="submit" className="btn">Create</button>
        </form>
      </div>

      <div className="card">
        <h2 className="font-medium mb-3">Projects</h2>
        {projects.length === 0 ? (
          <p className="text-sm text-slate-500 dark:text-slate-400">No projects yet.</p>
        ) : (
          <ul className="divide-y divide-slate-100 dark:divide-slate-800">
            {projects.map((p) => {
              const usage = usageMap.get(p.id);
              return (
                <li key={p.id} className="py-3 space-y-2">
                  <div className="flex items-center justify-between gap-3">
                    <Link href={`/projects/${p.id}`} className="flex items-center gap-2 hover:underline min-w-0">
                      <span className="h-2.5 w-2.5 rounded-full shrink-0" style={{ backgroundColor: p.color }} />
                      <span className={`truncate ${p.archived ? "text-slate-400 dark:text-slate-600 line-through" : ""}`}>
                        {p.name}
                        {p.client && (
                          <span className="text-slate-400 dark:text-slate-500 font-normal"> — {p.client.name}</span>
                        )}
                      </span>
                      {p.pricingModel === "FIXED_PRICE" && (
                        <span className="shrink-0 inline-block rounded-full px-2 py-0.5 text-[10px] font-medium border text-violet-700 dark:text-violet-400 border-violet-200 dark:border-violet-500/30 bg-violet-50 dark:bg-violet-500/10">
                          Fixed {formatMoney(p.fixedAmountCents ?? 0, currency)}
                        </span>
                      )}
                    </Link>
                    {p.archived ? (
                      <form action={restoreProjectAction.bind(null, p.id)}>
                        <button type="submit" className="btn-ghost text-xs px-3 py-1.5">Restore</button>
                      </form>
                    ) : (
                      <form action={archiveProjectAction.bind(null, p.id)}>
                        <button type="submit" className="btn-danger">Archive</button>
                      </form>
                    )}
                  </div>
                  {usage && (p.budgetHours || p.budgetAmountCents) && (
                    <div className="space-y-1.5 pl-5">
                      {p.budgetHours && usage.hoursPct !== null && (
                        <BudgetProgressBar
                          label="Hours"
                          pct={usage.hoursPct}
                          usedLabel={formatHours(usage.hoursUsed)}
                          budgetLabel={formatHours(p.budgetHours)}
                        />
                      )}
                      {p.budgetAmountCents && usage.amountPct !== null && (
                        <BudgetProgressBar
                          label="Budget"
                          pct={usage.amountPct}
                          usedLabel={formatMoney(usage.amountUsedCents, currency)}
                          budgetLabel={formatMoney(p.budgetAmountCents, currency)}
                        />
                      )}
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </div>

      <div className="card space-y-4">
        <div>
          <h2 className="font-medium mb-3">New client</h2>
          <ClientForm />
        </div>

        <div className="border-t border-slate-100 dark:border-slate-800 pt-4">
          <h2 className="font-medium mb-3">Clients</h2>
          {clients.length === 0 ? (
            <p className="text-sm text-slate-500 dark:text-slate-400">No clients yet.</p>
          ) : (
            <ul className="divide-y divide-slate-100 dark:divide-slate-800">
              {clients.map((c) => (
                <li key={c.id} className="py-2.5 flex items-center justify-between gap-3">
                  <span className={c.archived ? "text-slate-400 dark:text-slate-600 line-through" : ""}>{c.name}</span>
                  {c.archived ? (
                    <form action={restoreClientAction.bind(null, c.id)}>
                      <button type="submit" className="btn-ghost text-xs px-3 py-1.5">Restore</button>
                    </form>
                  ) : (
                    <form action={archiveClientAction.bind(null, c.id)}>
                      <button type="submit" className="btn-danger">Archive</button>
                    </form>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      <div className="card space-y-4">
        <div>
          <h2 className="font-medium mb-3">New tag</h2>
          <TagForm />
        </div>

        <div className="border-t border-slate-100 dark:border-slate-800 pt-4">
          <h2 className="font-medium mb-3">Tags</h2>
          {tags.length === 0 ? (
            <p className="text-sm text-slate-500 dark:text-slate-400">No tags yet.</p>
          ) : (
            <ul className="flex flex-wrap gap-2">
              {tags.map((t) => (
                <li key={t.id} className="inline-flex items-center gap-2 rounded-full border border-slate-200 dark:border-slate-700 pl-3 pr-1.5 py-1 text-sm">
                  <span className="h-2 w-2 rounded-full" style={{ backgroundColor: t.color }} />
                  {t.name}
                  <form action={deleteTagAction.bind(null, t.id)}>
                    <button type="submit" className="text-slate-400 dark:text-slate-500 hover:text-red-500 dark:hover:text-red-400 px-1 text-xs" aria-label={`Delete ${t.name}`}>
                      ×
                    </button>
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
