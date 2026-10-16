import { NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";
import { renderInvoicePdf } from "@/lib/invoicePdf";
import { formatInvoiceNumber } from "@/lib/invoices";

export const dynamic = "force-dynamic";

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user || user.role !== "ADMIN") {
    return new Response("Forbidden", { status: 403 });
  }

  const { id } = await params;
  const invoice = await prisma.invoice.findFirst({
    where: { id, organizationId: user.organizationId },
    include: { client: true, lines: { orderBy: { id: "asc" } }, organization: true },
  });
  if (!invoice) return new Response("Not found", { status: 404 });

  const buffer = await renderInvoicePdf({
    number: invoice.number,
    issueDate: invoice.issueDate,
    dueDate: invoice.dueDate,
    currency: invoice.currency,
    status: invoice.status,
    clientName: invoice.client.name,
    companyName: invoice.organization.companyName,
    companyAddress: invoice.organization.companyAddress,
    logoUrl: invoice.organization.logoUrl,
    lines: invoice.lines,
  });

  return new Response(new Uint8Array(buffer), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${formatInvoiceNumber(invoice.number)}.pdf"`,
    },
  });
}
