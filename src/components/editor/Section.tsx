export function Section({ title, children, id, aside }: { title: string; children: React.ReactNode; id: string; aside?: React.ReactNode }) {
  return (
    <section aria-labelledby={id} className="py-4 first:pt-1">
      <div className="mb-2.5 flex items-baseline justify-between gap-3">
        <h2 id={id} className="font-display text-[1.05rem] leading-[1.6] font-bold">
          {title}
        </h2>
        {aside}
      </div>
      {children}
    </section>
  );
}
