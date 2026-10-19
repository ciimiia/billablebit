export default function BudgetProgressBar({
  label,
  pct,
  usedLabel,
  budgetLabel,
}: {
  label: string;
  pct: number;
  usedLabel: string;
  budgetLabel: string;
}) {
  const clamped = Math.min(100, Math.max(0, pct));
  const barColor = pct >= 100 ? "bg-red-500" : pct >= 80 ? "bg-orange-500" : "bg-orange-500";

  return (
    <div>
      <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 mb-1">
        <span>{label}</span>
        <span>{usedLabel} / {budgetLabel} ({pct.toFixed(0)}%)</span>
      </div>
      <div className="h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
        <div className={`h-full rounded-full ${barColor}`} style={{ width: `${clamped}%` }} />
      </div>
    </div>
  );
}
