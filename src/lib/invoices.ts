export function formatInvoiceNumber(number: number): string {
  return `INV-${number.toString().padStart(4, "0")}`;
}
