/** Rule — lozenge — rule divider, the same motif the canvas renderer draws. */
export function Ornament({ className = '' }: { className?: string }) {
  return (
    <div className={`flex items-center gap-3 ${className}`} aria-hidden="true">
      <span className="h-px flex-1 bg-ink" />
      <svg width="64" height="14" viewBox="0 0 64 14" className="text-ink">
        <circle cx="8" cy="7" r="1.6" fill="currentColor" />
        <circle cx="18" cy="7" r="2.4" fill="currentColor" />
        <path d="M32 0 L39 7 L32 14 L25 7 Z" fill="currentColor" />
        <circle cx="32" cy="7" r="2.2" fill="var(--color-paper)" />
        <circle cx="46" cy="7" r="2.4" fill="currentColor" />
        <circle cx="56" cy="7" r="1.6" fill="currentColor" />
      </svg>
      <span className="h-px flex-1 bg-ink" />
    </div>
  );
}

export function Fleuron({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 20 20" width="14" height="14" className={className} aria-hidden="true">
      {[0, 90, 180, 270].map((a) => (
        <ellipse key={a} cx="16" cy="10" rx="5.5" ry="2.8" transform={`rotate(${a} 10 10)`} fill="currentColor" />
      ))}
      <circle cx="10" cy="10" r="2" fill="var(--color-paper)" />
    </svg>
  );
}
