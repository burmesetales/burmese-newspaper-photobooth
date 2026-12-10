/** A plain shield with a tick: the privacy mark used on the welcome notice. */
export function ShieldIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={className}>
      <path d="M12 2.75 4.5 5.6v5.9c0 4.6 3.1 8.3 7.5 9.75 4.4-1.45 7.5-5.15 7.5-9.75V5.6L12 2.75Z" />
      <path d="m8.75 12.1 2.3 2.3 4.2-4.6" />
    </svg>
  );
}
