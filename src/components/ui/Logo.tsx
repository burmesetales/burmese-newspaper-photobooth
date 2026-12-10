/**
 * The ပုံရိပ် daily mark: a folded newspaper page whose lead photograph is a
 * lens. Same drawing as the favicon, so tab and header match.
 */
export function Logo({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true" focusable="false">
      <rect x="3" y="3" width="58" height="58" fill="var(--color-ink)" />
      <rect x="9" y="9" width="46" height="46" fill="var(--color-paper-light)" />
      <rect x="14" y="14" width="36" height="5" fill="var(--color-ink)" />
      <rect x="14" y="23" width="36" height="20" fill="var(--color-ink)" />
      <circle cx="32" cy="33" r="7.2" fill="var(--color-paper-light)" />
      <circle cx="32" cy="33" r="3.6" fill="var(--color-ink)" />
      <rect x="14" y="46" width="36" height="2.6" fill="var(--color-ink)" />
      <rect x="14" y="51" width="22" height="2.6" fill="var(--color-ink)" />
    </svg>
  );
}
