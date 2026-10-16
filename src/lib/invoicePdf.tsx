import { Document, Page, Text, View, StyleSheet, Image, renderToBuffer } from "@react-pdf/renderer";
import { formatMoney } from "@/lib/money";
import { formatInvoiceNumber } from "@/lib/invoices";

const styles = StyleSheet.create({
  page: { padding: 40, fontSize: 10, fontFamily: "Helvetica", color: "#1e293b" },
  header: { flexDirection: "row", justifyContent: "space-between", marginBottom: 24 },
  logo: { width: 80, height: 80, objectFit: "contain", marginBottom: 8 },
  companyName: { fontSize: 14, fontWeight: 700 },
  companyAddress: { fontSize: 9, color: "#64748b", marginTop: 2 },
  invoiceTitle: { fontSize: 20, fontWeight: 700, textAlign: "right" },
  metaRow: { flexDirection: "row", justifyContent: "flex-end", marginTop: 4 },
  metaLabel: { color: "#64748b" },
  section: { marginTop: 24 },
  billTo: { fontSize: 9, color: "#64748b", marginBottom: 2 },
  table: { marginTop: 16, borderTopWidth: 1, borderTopColor: "#e2e8f0" },
  tableHeaderRow: { flexDirection: "row", borderBottomWidth: 1, borderBottomColor: "#e2e8f0", paddingVertical: 6, fontWeight: 700 },
  tableRow: { flexDirection: "row", borderBottomWidth: 1, borderBottomColor: "#f1f5f9", paddingVertical: 6 },
  colDescription: { flex: 3 },
  colQty: { flex: 1, textAlign: "right" },
  colRate: { flex: 1, textAlign: "right" },
  colAmount: { flex: 1, textAlign: "right" },
  totalRow: { flexDirection: "row", justifyContent: "flex-end", marginTop: 12 },
  totalLabel: { marginRight: 16, fontWeight: 700 },
  totalAmount: { fontWeight: 700 },
  statusBadge: { fontSize: 9, marginTop: 4, textAlign: "right", color: "#64748b" },
});

export type InvoicePdfData = {
  number: number;
  issueDate: Date;
  dueDate: Date | null;
  currency: string;
  status: string;
  clientName: string;
  companyName: string | null;
  companyAddress: string | null;
  logoUrl: string | null;
  lines: { description: string; quantity: number; rateCents: number; amountCents: number }[];
};

function InvoiceDocument({ data }: { data: InvoicePdfData }) {
  const total = data.lines.reduce((sum, l) => sum + l.amountCents, 0);

  return (
    <Document>
      <Page size="A4" style={styles.page}>
        <View style={styles.header}>
          <View>
            {data.logoUrl && <Image src={data.logoUrl} style={styles.logo} />}
            <Text style={styles.companyName}>{data.companyName || "Your Company"}</Text>
            {data.companyAddress && <Text style={styles.companyAddress}>{data.companyAddress}</Text>}
          </View>
          <View>
            <Text style={styles.invoiceTitle}>{formatInvoiceNumber(data.number)}</Text>
            <View style={styles.metaRow}>
              <Text style={styles.metaLabel}>Issued {data.issueDate.toISOString().slice(0, 10)}</Text>
            </View>
            {data.dueDate && (
              <View style={styles.metaRow}>
                <Text style={styles.metaLabel}>Due {data.dueDate.toISOString().slice(0, 10)}</Text>
              </View>
            )}
            <Text style={styles.statusBadge}>{data.status}</Text>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.billTo}>Bill to</Text>
          <Text>{data.clientName}</Text>
        </View>

        <View style={styles.table}>
          <View style={styles.tableHeaderRow}>
            <Text style={styles.colDescription}>Description</Text>
            <Text style={styles.colQty}>Hours</Text>
            <Text style={styles.colRate}>Rate</Text>
            <Text style={styles.colAmount}>Amount</Text>
          </View>
          {data.lines.map((l, i) => (
            <View key={i} style={styles.tableRow}>
              <Text style={styles.colDescription}>{l.description}</Text>
              <Text style={styles.colQty}>{l.quantity.toFixed(2)}</Text>
              <Text style={styles.colRate}>{formatMoney(l.rateCents, data.currency)}</Text>
              <Text style={styles.colAmount}>{formatMoney(l.amountCents, data.currency)}</Text>
            </View>
          ))}
        </View>

        <View style={styles.totalRow}>
          <Text style={styles.totalLabel}>Total</Text>
          <Text style={styles.totalAmount}>{formatMoney(total, data.currency)}</Text>
        </View>
      </Page>
    </Document>
  );
}

export async function renderInvoicePdf(data: InvoicePdfData): Promise<Buffer> {
  return renderToBuffer(<InvoiceDocument data={data} />);
}
