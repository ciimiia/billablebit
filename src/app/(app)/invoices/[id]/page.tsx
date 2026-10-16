import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/session";
import { formatInvoiceNumber } from "@/lib/invoices";
import { formatMoney } from "@/lib/money";
import {
  addInvoiceLineAction,
  updateInvoiceLineAction,
  deleteInvoiceLineAction,
  setInvoiceStatusAction,
  deleteInvoiceAction,
} from "../actions";

export const dynamic = "force-dynamic";

const STATUS_STYLE: Record<string, string> = {
  DRAFT: "text-slate-500 dark:text-slate-400 border-slate-200 dark:border-slate-700",
  SENT: "text-amber-700 dark:text-amber-400 border-amber-200 dark:border-amber-500/30 bg-amber-50 dark:bg-amber-500/10",
  PAID: "text-emerald-700 dark:text-emerald-400 border-emerald-200 dark:border-emerald-500/30 bg-emerald-50 dark:bg-emerald-500/10",
};

export default async function InvoiceDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const admin = await requireUser();
  if (admin.role !== "ADMIN") redirect("/dashboard");

  const { id } = await params;

  const invoice = await prisma.invoice.findFirst({
    where: { id, organizationId: admin.organizationId },
    include: { client: true, lines: { orderBy: { id: "asc" } } },
  });
  if (!invoice) notFound();

  const total = invoice.lines.reduce((sum, l) => sum + l.amountCents, 0);
  const editable = invoice.status === "DRAFT";

  return (
    <div className="space-y-6">
      <Link href="/invoices" className="text-sm text-violet-600 dark:text-violet-400 hover:underline">← Back to invoices</Link>

      <div className="card">
        <div className="flex items-start justify-between gap-3 flex-wrap">
          <div>
            <h1 className="text-lg font-semibold text-slate-900 dark:text-slate-100">{formatInvoiceNumber(invoice.number)}</h1>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              {invoice.client.name} · Issued {invoice.issueDate.toISOString().slice(0, 10)}
              {invoice.dueDate ? ` · Due ${invoice.dueDate.toISOString().slice(0, 10)}` : ""}
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <span className={`inline-block rounded-full px-2 py-0.5 text-[10px] font-medium border ${STATUS_STYLE[invoice.status]}`}>
              {invoice.status}
            </span>
            <a href={`/api/invoices/${invoice.id}/pdf`} className="btn-ghost">Download PDF</a>
            {invoice.status === "DRAFT" && (
              <form action={setInvoiceStatusAction.bind(null, invoice.id, "SENT")}>
                <button type="submit" className="btn">Mark as sent</button>
              </form>
            )}
            {invoice.status === "SENT" && (
              <form action={setInvoiceStatusAction.bind(null, invoice.id, "PAID")}>
                <button type="submit" className="btn">Mark as paid</button>
              </form>
            )}
            {invoice.status === "DRAFT" && (
              <form action={deleteInvoiceAction.bind(null, invoice.id)}>
                <button type="submit" className="btn-danger">Delete</button>
              </form>
            )}
          </div>
        </div>
      </div>

      <div className="card overflow-x-auto">
        <h2 className="font-medium mb-3">Lines</h2>
        {invoice.lines.length === 0 ? (
          <p className="text-sm text-slate-500 dark:text-slate-400">No lines yet.</p>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-slate-500 dark:text-slate-400">
                <th className="py-2 pr-3 font-medium">Description</th>
                <th className="py-2 pr-3 font-medium text-right">Hours</th>
                <th className="py-2 pr-3 font-medium text-right">Rate</th>
                <th className="py-2 pr-3 font-medium text-right">Amount</th>
                {editable && <th className="py-2 pl-3 font-medium"></th>}
              </tr>
            </thead>
            <tbody>
              {invoice.lines.map((line) => (
                <tr key={line.id} className="border-t border-slate-100 dark:border-slate-800">
                  {editable ? (
                    <>
                      <td className="py-2 pr-3">
                        <form
                          id={`line-${line.id}`}
                          action={updateInvoiceLineAction}
                          className="contents"
                        >
                          <input type="hidden" name="lineId" value={line.id} />
                          <input
                            name="description"
                            defaultValue={line.description}
                            form={`line-${line.id}`}
                            className="inp"
                          />
                        </form>
                      </td>
                      <td className="py-2 pr-3 text-right">
                        <input
                          name="quantity"
                          type="number"
                          step="0.01"
                          min="0"
                          defaultValue={line.quantity}
                          form={`line-${line.id}`}
                          className="inp w-20 text-right"
                        />
                      </td>
                      <td className="py-2 pr-3 text-right">
                        <input
                          name="rate"
                          type="number"
                          step="0.01"
                          min="0"
                          defaultValue={(line.rateCents / 100).toFixed(2)}
                          form={`line-${line.id}`}
                          className="inp w-24 text-right"
                        />
                      </td>
                      <td className="py-2 pr-3 text-right">{formatMoney(line.amountCents, invoice.currency)}</td>
                      <td className="py-2 pl-3">
                        <div className="flex items-center gap-2">
                          <button type="submit" form={`line-${line.id}`} className="btn-ghost text-xs px-3 py-1.5">Save</button>
                          <form action={deleteInvoiceLineAction.bind(null, line.id, invoice.id)}>
                            <button type="submit" className="btn-danger">Delete</button>
                          </form>
                        </div>
                      </td>
                    </>
                  ) : (
                    <>
                      <td className="py-2 pr-3">{line.description}</td>
                      <td className="py-2 pr-3 text-right">{line.quantity.toFixed(2)}</td>
                      <td className="py-2 pr-3 text-right">{formatMoney(line.rateCents, invoice.currency)}</td>
                      <td className="py-2 pr-3 text-right">{formatMoney(line.amountCents, invoice.currency)}</td>
                    </>
                  )}
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="border-t border-slate-200 dark:border-slate-700 font-medium">
                <td className="py-2 pr-3" colSpan={3}>Total</td>
                <td className="py-2 pr-3 text-right">{formatMoney(total, invoice.currency)}</td>
                {editable && <td />}
              </tr>
            </tfoot>
          </table>
        )}

        {editable && (
          <form action={addInvoiceLineAction} className="mt-4 pt-4 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-end gap-3">
            <input type="hidden" name="invoiceId" value={invoice.id} />
            <div className="flex-1 min-w-[200px]">
              <label className="label" htmlFor="description">Description</label>
              <input id="description" name="description" type="text" required className="inp" />
            </div>
            <div>
              <label className="label" htmlFor="quantity">Hours</label>
              <input id="quantity" name="quantity" type="number" step="0.01" min="0" required className="inp w-24" />
            </div>
            <div>
              <label className="label" htmlFor="rate">Rate ({invoice.currency})</label>
              <input id="rate" name="rate" type="number" step="0.01" min="0" required className="inp w-28" />
            </div>
            <button type="submit" className="btn">Add line</button>
          </form>
        )}
      </div>
    </div>
  );
}
