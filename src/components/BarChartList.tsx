export type BarChartItem = { label: string; value: number; color?: string };

export default function BarChartList({
  title,
  items,
  formatValue,
  emptyLabel = "No data for these filters.",
}: {
  title: string;
  items: BarChartItem[];
  formatValue: (value: number) => string;
  emptyLabel?: string;
}) {
  const max = Math.max(1, ...items.map((i) => i.value));

  return (
    <div>
      <h3 className="text-sm font-medium mb-3">{title}</h3>
      {items.length === 0 ? (
        <p className="text-sm text-slate-500 dark:text-slate-400">{emptyLabel}</p>
      ) : (
        <div className="space-y-2.5">
          {items.map((item, i) => (
            <div key={i}>
              <div className="flex items-center justify-between text-xs text-slate-600 dark:text-slate-400 mb-1">
                <span className="truncate pr-2">{item.label}</span>
                <span className="shrink-0 text-slate-400 dark:text-slate-500">{formatValue(item.value)}</span>
              </div>
              <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                <div
                  className="h-full rounded-full"
                  style={{ width: `${(item.value / max) * 100}%`, backgroundColor: item.color ?? "#ff8a3d" }}
                />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
