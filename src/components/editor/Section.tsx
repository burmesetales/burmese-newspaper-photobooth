export function Section({ titleMy, titleEn, children, id }: { titleMy: string; titleEn: string; children: React.ReactNode; id: string }) {
  return (
    <section aria-labelledby={id} className="border-t-2 border-ink pt-2 pb-5">
      <h2 id={id} className="flex items-baseline justify-between gap-2">
        <span className="my font-display text-lg font-bold">{titleMy}</span>
        <span className="kicker text-ink-mute">{titleEn}</span>
      </h2>
      <div className="mt-2">{children}</div>
    </section>
  );
}
