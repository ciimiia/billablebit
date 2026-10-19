export default function BrandWordmark({ className = "" }: { className?: string }) {
  return (
    <span className={`font-bold text-slate-900 dark:text-slate-100 ${className}`}>
      Billable<span style={{ color: "var(--brand-to)" }}>Bit</span>
    </span>
  );
}
