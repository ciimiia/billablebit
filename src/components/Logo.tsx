export default function Logo({ className = "h-8 w-8" }: { className?: string }) {
  return (
    <span
      className={`${className} relative flex items-center justify-center rounded-xl overflow-hidden bg-[var(--brand-from)]`}
      style={{ boxShadow: "0 1px 0 rgba(255,255,255,0.45) inset, 0 6px 16px -6px rgba(255,122,48,0.6)" }}
    >
      <span
        className="absolute inset-0"
        style={{ background: "linear-gradient(135deg, rgba(255,255,255,0.35), transparent 55%)" }}
      />
      <svg viewBox="0 0 24 24" fill="none" className="relative h-[62%] w-[62%]">
        <rect x="10.4" y="2" width="3.2" height="2.6" rx="0.8" fill="white" />
        <circle cx="12" cy="13.6" r="8" stroke="white" strokeWidth="2" />
        <path d="M12 13.6V5.6a8 8 0 0 1 8 8h-8Z" fill="white" fillOpacity="0.9" />
      </svg>
    </span>
  );
}
