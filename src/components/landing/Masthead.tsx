import { PUBLICATION } from '../../lib/publication';
import { Folio } from '../ui/Folio';

function Ear({ children }: { children: React.ReactNode }) {
  return (
    <div className="hidden w-40 shrink-0 border border-ink p-1 md:block lg:w-48">
      <div className="my flex h-full flex-col items-center justify-center border border-ink/60 px-2 py-2 text-center text-[0.78rem] font-semibold">
        {children}
      </div>
    </div>
  );
}

export function Masthead() {
  return (
    <header>
      <Folio />
      <div className="flex items-center justify-between gap-4 py-3 sm:py-5">
        <Ear>
          <span>ဓာတ်ပုံ အထူးထုတ်</span>
          <span className="smallcaps text-[0.7rem] text-ink-mute">special photo edition</span>
        </Ear>
        <div className="@container min-w-0 flex-1 text-center">
          {/* Title is ~4.4em wide: size it to its own column so it never breaks between syllables. */}
          <h1
            className="font-display font-black leading-[1.6] tracking-normal whitespace-nowrap text-ink pt-[0.12em]"
            style={{ fontSize: 'clamp(2.4rem, 21cqi, 7.5rem)' }}
          >
            {PUBLICATION.nameMy}
          </h1>
        </div>
        <Ear>
          <span>ယနေ့ ရာသီဥတု</span>
          <span>နေသာမည် · ၃၂°</span>
          <span className="smallcaps text-[0.7rem] text-ink-mute">fair &amp; warm</span>
        </Ear>
      </div>
      <p className="pb-2 text-center font-latin text-[0.72rem] italic tracking-wide text-ink-soft sm:text-sm">
        {PUBLICATION.nameEn.toUpperCase()} &nbsp;·&nbsp; {PUBLICATION.taglineEn}
      </p>
      <div className="rule-double" />
    </header>
  );
}
