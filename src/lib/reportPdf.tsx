import { Document, Page, Text, View, StyleSheet, renderToBuffer } from "@react-pdf/renderer";
import { formatMoney } from "@/lib/money";
import type { ReportRow } from "@/lib/reportRows";

const styles = StyleSheet.create({
  page: { padding: 36, fontSize: 9, fontFamily: "Helvetica", color: "#1e293b" },
  title: { fontSize: 16, fontWeight: 700, marginBottom: 4 },
  subtitle: { fontSize: 9, color: "#64748b", marginBottom: 16 },
  summaryRow: { flexDirection: "row", marginBottom: 20, gap: 24 },
  summaryItem: { flexGrow: 1 },
  summaryLabel: { fontSize: 8, color: "#64748b", textTransform: "uppercase" },
  summaryValue: { fontSize: 13, fontWeight: 700, marginTop: 2 },
  table: { borderTopWidth: 1, borderTopColor: "#e2e8f0" },
  tableHeaderRow: { flexDirection: "row", borderBottomWidth: 1, borderBottomColor: "#e2e8f0", paddingVertical: 5, fontWeight: 700 },
  tableRow: { flexDirection: "row", borderBottomWidth: 1, borderBottomColor: "#f1f5f9", paddingVertical: 4 },
  colEmployee: { flex: 2 },
  colProject: { flex: 2 },
  colDate: { flex: 1.3 },
  colHours: { flex: 1, textAlign: "right" },
  colBillable: { flex: 1, textAlign: "center" },
  colAmount: { flex: 1.2, textAlign: "right" },
  totalRow: { flexDirection: "row", marginTop: 10, justifyContent: "flex-end" },
  totalLabel: { marginRight: 16, fontWeight: 700 },
  totalValue: { fontWeight: 700 },
});

export type ReportPdfData = {
  generatedAt: Date;
  filterSummary: string;
  totals: { hours: number; billableCents: number; costCents: number; profitCents: number; currency: string };
  rows: ReportRow[];
};

function ReportDocument({ data }: { data: ReportPdfData }) {
  return (
    <Document>
      <Page size="A4" style={styles.page}>
        <Text style={styles.title}>Time Report</Text>
        <Text style={styles.subtitle}>
          {data.filterSummary} - Generated {data.generatedAt.toISOString().slice(0, 10)}
        </Text>

        <View style={styles.summaryRow}>
          <View style={styles.summaryItem}>
            <Text style={styles.summaryLabel}>Hours</Text>
            <Text style={styles.summaryValue}>{data.totals.hours.toFixed(2)}</Text>
          </View>
          <View style={styles.summaryItem}>
            <Text style={styles.summaryLabel}>Billable</Text>
            <Text style={styles.summaryValue}>{formatMoney(data.totals.billableCents, data.totals.currency)}</Text>
          </View>
          <View style={styles.summaryItem}>
            <Text style={styles.summaryLabel}>Cost</Text>
            <Text style={styles.summaryValue}>{formatMoney(data.totals.costCents, data.totals.currency)}</Text>
          </View>
          <View style={styles.summaryItem}>
            <Text style={styles.summaryLabel}>Profit</Text>
            <Text style={styles.summaryValue}>{formatMoney(data.totals.profitCents, data.totals.currency)}</Text>
          </View>
        </View>

        <View style={styles.table}>
          <View style={styles.tableHeaderRow}>
            <Text style={styles.colEmployee}>Employee</Text>
            <Text style={styles.colProject}>Project</Text>
            <Text style={styles.colDate}>Date</Text>
            <Text style={styles.colHours}>Hours</Text>
            <Text style={styles.colBillable}>Billable</Text>
            <Text style={styles.colAmount}>Amount</Text>
          </View>
          {data.rows.map((r, i) => (
            <View key={i} style={styles.tableRow}>
              <Text style={styles.colEmployee}>{r.employeeName}</Text>
              <Text style={styles.colProject}>{r.projectName || "–"}</Text>
              <Text style={styles.colDate}>{r.date}</Text>
              <Text style={styles.colHours}>{r.hours.toFixed(2)}</Text>
              <Text style={styles.colBillable}>{r.billable ? "Yes" : "No"}</Text>
              <Text style={styles.colAmount}>{r.billable ? formatMoney(r.billAmountCents, r.currency) : "-"}</Text>
            </View>
          ))}
        </View>

        <View style={styles.totalRow}>
          <Text style={styles.totalLabel}>Total</Text>
          <Text style={styles.totalValue}>{formatMoney(data.totals.billableCents, data.totals.currency)}</Text>
        </View>
      </Page>
    </Document>
  );
}

export async function renderReportPdf(data: ReportPdfData): Promise<Buffer> {
  return renderToBuffer(<ReportDocument data={data} />);
}
