type TagOption = { id: string; name: string; color: string };

/** Pill-style checkboxes for selecting tags on a form. No JS required — styled via peer-checked. */
export default function TagCheckboxes({
  tags,
  selectedIds = [],
}: {
  tags: TagOption[];
  selectedIds?: string[];
}) {
  if (tags.length === 0) return null;

  return (
    <div className="flex flex-wrap gap-2">
      {tags.map((t) => (
        <label key={t.id} className="cursor-pointer">
          <input
            type="checkbox"
            name="tagIds"
            value={t.id}
            defaultChecked={selectedIds.includes(t.id)}
            className="peer sr-only"
          />
          <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 dark:border-slate-700 px-2.5 py-1 text-xs text-slate-600 dark:text-slate-400 transition peer-checked:bg-orange-50 dark:peer-checked:bg-orange-500/15 peer-checked:border-orange-300 dark:peer-checked:border-orange-500/40 peer-checked:text-orange-700 dark:peer-checked:text-orange-300 peer-focus-visible:ring-2 peer-focus-visible:ring-orange-500/40">
            <span className="h-2 w-2 rounded-full shrink-0" style={{ backgroundColor: t.color }} />
            {t.name}
          </span>
        </label>
      ))}
    </div>
  );
}
