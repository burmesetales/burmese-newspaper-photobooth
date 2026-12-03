import { PUBLICATION } from '../../lib/publication';
import { Fleuron } from '../ui/Ornament';

export function Footer() {
  return (
    <footer className="mt-10 pb-8">
      <div className="flex h-[9px] flex-col justify-center border-y border-ink" aria-hidden="true">
        <div className="h-[3px] bg-ink" />
      </div>
      <div className="grid gap-4 py-4 text-xs text-ink-soft sm:grid-cols-3">
        <p className="my">
          {PUBLICATION.nameMy} · {PUBLICATION.city}
          <br />
          ပုံနှိပ်ထုတ်ဝေသူ — သင့်ဘရောက်ဇာ
        </p>
        <p className="flex items-center justify-center gap-2 font-latin italic sm:text-center">
          <Fleuron className="text-ink" /> No photographs were uploaded in the making of this edition.{' '}
          <Fleuron className="text-ink" />
        </p>
        <p className="font-latin sm:text-right">
          Registered at no post office · Est. MMXXVI
          <br />
          Set in Noto Serif &amp; Sans Myanmar
        </p>
      </div>
    </footer>
  );
}
