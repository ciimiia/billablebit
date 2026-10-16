import Link from "next/link";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/session";
import { formatInvoiceNumber } from "@/lib/invoices";
import { formatMoney } from "@/lib/money";
import GenerateInvoiceForm from "./GenerateInvoiceForm";

export const dynamic = "force-dynamic";

const STATUS_STYLE: Record<string, string> = {
  DRAFT: "text-slate-500 dark:text-slate-400 border-slate-200 dark:border-slate-700",
  SENT: "text-amber-700 dark:text-amber-400 border-amber-200 dark:border-amber-500/30 bg-amber-50 dark:bg-amber-500/10",
  PAID: "text-emerald-700 dark:text-emerald-400 border-emerald-200 dark:border-emerald-500/30 bg-emerald-50 dark:bg-emerald-500/10",
};

export default async function InvoicesPage() {
  const admin = await requireUser();
  if (admin.role !== "ADMIN") redirect("/dashboard");

  const [clients, invoices] = await Promise.all([
    prisma.client.findMany({ where: { organizationId: admin.organizationId, archived: false }, orderBy: { name: "asc" } }),
    prisma.invoice.findMany({
      where: { organizationId: admin.organizationId },
      include: { client: true, lines: true },
      orderBy: { number: "desc" },
    }),
  ]);

  return (
    <div className="space-y-6">
      <div className="card">
        <h2 className="font-medium mb-3">Generate invoice</h2>
        {clients.length === 0 ? (
          <p className="text-sm text-slate-500 dark:text-slate-400">Add a client under Projects first.</p>
        ) : (
          <GenerateInvoiceForm clients={clients} />
        )}
      </div>

      <div className="card overflow-x-auto">
        <h2 className="font-medium mb-3">Invoices</h2>
        {invoices.length === 0 ? (
          <p className="text-sm text-slate-500 dark:text-slate-400">No invoices yet.</p>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-slate-500 dark:text-slate-400">
                <th className="py-2 pr-3 font-medium">Number</th>
                <th className="py-2 pr-3 font-medium">Client</th>
                <th className="py-2 pr-3 font-medium">Issued</th>
                <th className="py-2 pr-3 font-medium">Due</th>
                <th className="py-2 pr-3 font-medium text-right">Total</th>
                <th className="py-2 pl-3 font-medium">Status</th>
              </tr>
            </thead>
            <tbody>
              {invoices.map((inv) => {
                const total = inv.lines.reduce((sum, l) => sum + l.amountCents, 0);
                return (
                  <tr key={inv.id} className="border-t border-slate-100 dark:border-slate-800">
                    <td className="py-2 pr-3">
                      <Link href={`/invoices/${inv.id}`} className="text-violet-600 dark:text-violet-400 hover:underline">
                        {formatInvoiceNumber(inv.number)}
                      </Link>
                    </td>
                    <td className="py-2 pr-3">{inv.client.name}</td>
                    <td className="py-2 pr-3">{inv.issueDate.toISOString().slice(0, 10)}</td>
                    <td className="py-2 pr-3">{inv.dueDate ? inv.dueDate.toISOString().slice(0, 10) : "–"}</td>
                    <td className="py-2 pr-3 text-right">{formatMoney(total, inv.currency)}</td>
                    <td className="py-2 pl-3">
                      <span className={`inline-block rounded-full px-2 py-0.5 text-[10px] font-medium border ${STATUS_STYLE[inv.status]}`}>
                        {inv.status}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
