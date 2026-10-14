export default function Logo({ className = "h-8 w-8" }: { className?: string }) {
  return (
    <span
      className={`${className} flex items-center justify-center rounded-lg text-white shadow-sm`}
      style={{ backgroundImage: "linear-gradient(135deg, var(--brand-from), var(--brand-to))" }}
    >
      <svg viewBox="0 0 24 24" fill="none" className="h-[55%] w-[55%]">
        <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="2" />
        <path d="M12 7v5l3.5 2" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </span>
  );
}
