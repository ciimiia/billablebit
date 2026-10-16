"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/session";
import { getOffsetMinutes, parse, dur } from "@/lib/tz";
import { resolveAmount, amountForHours, type RateRow } from "@/lib/rates";

export type InvoiceFormState = { error?: string };

export async function generateInvoiceAction(
  _prev: InvoiceFormState,
  formData: FormData
): Promise<InvoiceFormState> {
  const admin = await requireAdmin();
  const offsetMin = await getOffsetMinutes();

  const clientId = String(formData.get("clientId") ?? "");
  const fromStr = String(formData.get("from") ?? "");
  const toStr = String(formData.get("to") ?? "");
  const dueDateStr = String(formData.get("dueDate") ?? "");

  if (!clientId || !fromStr || !toStr) {
    return { error: "Client, from and to dates are required." };
  }

  const client = await prisma.client.findFirst({ where: { id: clientId, organizationId: admin.organizationId } });
  if (!client) return { error: "Client not found." };

  const from = parse(fromStr, "00:00", offsetMin);
  const to = parse(toStr, "23:59", offsetMin);
  if (to < from) return { error: "The date range is invalid." };

  const organization = await prisma.organization.findUniqueOrThrow({ where: { id: admin.organizationId } });

  const entries = await prisma.timeEntry.findMany({
    where: {
      organizationId: admin.organizationId,
      billable: true,
      invoiceLineId: null,
      end: { not: null },
      start: { gte: from, lte: to },
      project: { clientId },
    },
    include: { user: true, project: true },
  });

  if (entries.length === 0) {
    return { error: "No unbilled billable time found for this client in that range." };
  }

  const billRates: RateRow[] = await prisma.billRate.findMany({ where: { organizationId: admin.organizationId } });

  type Group = { description: string; hours: number; rateCents: number; entryIds: string[] };
  const groups = new Map<string, Group>();

  for (const e of entries) {
    const hours = dur(e.start, e.end!);
    const rate = resolveAmount(billRates, e.userId, e.projectId, e.start, organization.defaultCurrency);
    const key = `${e.projectId ?? "none"}|${e.userId}|${rate.amountCents}`;
    const g = groups.get(key) ?? {
      description: `${e.project?.name ?? "No project"} — ${e.user.name}`,
      hours: 0,
      rateCents: rate.amountCents,
      entryIds: [],
    };
    g.hours += hours;
    g.entryIds.push(e.id);
    groups.set(key, g);
  }

  const invoice = await prisma.$transaction(async (tx) => {
    const org = await tx.organization.update({
      where: { id: admin.organizationId },
      data: { nextInvoiceNumber: { increment: 1 } },
      select: { nextInvoiceNumber: true },
    });
    const number = org.nextInvoiceNumber - 1;

    const created = await tx.invoice.create({
      data: {
        organizationId: admin.organizationId,
        clientId,
        number,
        issueDate: new Date(),
        dueDate: dueDateStr ? parse(dueDateStr, "00:00", offsetMin) : null,
        currency: organization.defaultCurrency,
        status: "DRAFT",
      },
    });

    for (const g of groups.values()) {
      const line = await tx.invoiceLine.create({
        data: {
          invoiceId: created.id,
          description: g.description,
          quantity: g.hours,
          rateCents: g.rateCents,
          amountCents: Math.round(g.hours * g.rateCents),
        },
      });
      await tx.timeEntry.updateMany({ where: { id: { in: g.entryIds } }, data: { invoiceLineId: line.id } });
    }

    return created;
  });

  revalidatePath("/invoices");
  redirect(`/invoices/${invoice.id}`);
}

function parseLineInput(formData: FormData): { description: string; quantity: number; rateCents: number } | null {
  const description = String(formData.get("description") ?? "").trim();
  const quantity = Number(formData.get("quantity") ?? NaN);
  const rate = Number(formData.get("rate") ?? NaN);
  if (!description || !Number.isFinite(quantity) || quantity < 0 || !Number.isFinite(rate) || rate < 0) {
    return null;
  }
  return { description, quantity, rateCents: Math.round(rate * 100) };
}

export async function addInvoiceLineAction(formData: FormData) {
  const admin = await requireAdmin();
  const invoiceId = String(formData.get("invoiceId") ?? "");

  const invoice = await prisma.invoice.findFirst({ where: { id: invoiceId, organizationId: admin.organizationId } });
  if (!invoice) throw new Error("Invoice not found.");
  if (invoice.status !== "DRAFT") throw new Error("Only draft invoices can be edited.");

  const input = parseLineInput(formData);
  if (!input) throw new Error("Description, quantity and rate must be valid.");

  await prisma.invoiceLine.create({
    data: {
      invoiceId,
      description: input.description,
      quantity: input.quantity,
      rateCents: input.rateCents,
      amountCents: Math.round(input.quantity * input.rateCents),
    },
  });

  revalidatePath(`/invoices/${invoiceId}`);
}

export async function updateInvoiceLineAction(formData: FormData) {
  const admin = await requireAdmin();
  const lineId = String(formData.get("lineId") ?? "");

  const line = await prisma.invoiceLine.findFirst({ where: { id: lineId }, include: { invoice: true } });
  if (!line || line.invoice.organizationId !== admin.organizationId) throw new Error("Line not found.");
  if (line.invoice.status !== "DRAFT") throw new Error("Only draft invoices can be edited.");

  const input = parseLineInput(formData);
  if (!input) throw new Error("Description, quantity and rate must be valid.");

  await prisma.invoiceLine.update({
    where: { id: lineId },
    data: {
      description: input.description,
      quantity: input.quantity,
      rateCents: input.rateCents,
      amountCents: Math.round(input.quantity * input.rateCents),
    },
  });

  revalidatePath(`/invoices/${line.invoiceId}`);
}

export async function deleteInvoiceLineAction(lineId: string, invoiceId: string) {
  const admin = await requireAdmin();

  const line = await prisma.invoiceLine.findFirst({ where: { id: lineId }, include: { invoice: true } });
  if (!line || line.invoice.organizationId !== admin.organizationId) throw new Error("Line not found.");
  if (line.invoice.status !== "DRAFT") throw new Error("Only draft invoices can be edited.");

  await prisma.timeEntry.updateMany({ where: { invoiceLineId: lineId }, data: { invoiceLineId: null } });
  await prisma.invoiceLine.delete({ where: { id: lineId } });

  revalidatePath(`/invoices/${invoiceId}`);
}

export async function setInvoiceStatusAction(invoiceId: string, status: "SENT" | "PAID") {
  const admin = await requireAdmin();
  const result = await prisma.invoice.updateMany({
    where: { id: invoiceId, organizationId: admin.organizationId },
    data: { status },
  });
  if (result.count === 0) throw new Error("Invoice not found.");

  revalidatePath(`/invoices/${invoiceId}`);
  revalidatePath("/invoices");
}

export async function deleteInvoiceAction(invoiceId: string) {
  const admin = await requireAdmin();

  const invoice = await prisma.invoice.findFirst({ where: { id: invoiceId, organizationId: admin.organizationId } });
  if (!invoice) throw new Error("Invoice not found.");
  if (invoice.status !== "DRAFT") throw new Error("Only draft invoices can be deleted.");

  await prisma.timeEntry.updateMany({ where: { invoiceLine: { invoiceId } }, data: { invoiceLineId: null } });
  await prisma.invoice.delete({ where: { id: invoiceId } });

  revalidatePath("/invoices");
}
