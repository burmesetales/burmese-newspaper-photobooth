import { Ornament } from '../ui/Ornament';
import { Footer } from './Footer';
import { LayoutShowcase } from './LayoutShowcase';
import { Masthead } from './Masthead';

const STEPS = [
  { my: 'ကင်မရာကို ခွင့်ပြုပေးပါ', en: 'Allow your camera. Nothing is recorded until you press the shutter.' },
  { my: 'ဓာတ်ပုံရိုက်ပါ', en: 'Pose for three or four frames, each after a three-second countdown.' },
  { my: 'သတင်းစာပုံစံ ရွေးချယ်ပါ', en: 'Pick a page layout, write your headline, and choose the print.' },
  { my: 'PNG အဖြစ် သိမ်းဆည်းပါ', en: 'Download the finished edition, or each photograph alone.' },
];
const MY_NUMERALS = ['၁', '၂', '၃', '၄'];

/** Slightly roughened ink edges, referenced by `.ink-edge` in CSS. */
function InkFilters() {
  return (
    <svg width="0" height="0" className="absolute" aria-hidden="true" focusable="false">
      <filter id="ink-edge" x="-2%" y="-2%" width="104%" height="104%">
        <feTurbulence type="fractalNoise" baseFrequency="1.1" numOctaves="2" seed="7" result="n" />
        <feDisplacementMap in="SourceGraphic" in2="n" scale="1.1" xChannelSelector="R" yChannelSelector="G" />
      </filter>
    </svg>
  );
}

function HowItWorks() {
  return (
    <aside aria-labelledby="how-heading" className="border-t-2 border-ink pt-6 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-8 xl:pl-10">
      <div className="paper-in" style={{ ['--d' as string]: '900ms' }}>
        <h2 id="how-heading" className="font-display text-2xl leading-[1.6] font-black">
          လုပ်ဆောင်ပုံ
        </h2>
        <p className="smallcaps text-sm text-ink-mute">How the booth works</p>
      </div>
      <ol className="mt-3 border-y-2 border-ink">
        {STEPS.map((s, i) => (
          <li
            key={i}
            className="paper-in flex items-start gap-4 border-ink/45 py-4 [&:not(:first-child)]:border-t"
            style={{ ['--d' as string]: `${1000 + i * 120}ms` }}
          >
            <span
              className="w-10 shrink-0 text-center font-display text-[2.6rem] leading-[1.15] font-black text-ink"
              aria-hidden="true"
            >
              {MY_NUMERALS[i]}
            </span>
            <div className="min-w-0 pt-1">
              <p className="sr-only">Step {i + 1}</p>
              <p lang="my" className="my text-[1.05rem] leading-[1.7] font-bold text-ink">
                {s.my}
              </p>
              <p className="font-latin text-[0.92rem] leading-snug text-ink-soft">{s.en}</p>
            </div>
          </li>
        ))}
      </ol>
    </aside>
  );
}

export function Landing({ onStart }: { onStart: () => void }) {
  return (
    <div className="unfold mx-auto max-w-7xl overflow-x-clip px-4 pt-3 sm:px-8">
      <InkFilters />
      <Masthead />

      <main>
        <div className="grid gap-10 py-7 sm:py-9 lg:grid-cols-[minmax(0,1fr)_21rem] lg:gap-x-0 xl:grid-cols-[minmax(0,1fr)_23rem]">
          {/* Lead story: runs from the left edge of the grid, full column width. */}
          <article className="@container min-w-0 lg:pr-10 xl:pr-14">
            <p className="paper-in kicker mb-2 text-ink-mute" style={{ ['--d' as string]: '550ms' }}>
              <span className="my">ယနေ့ ထူးခြားသတင်း</span> · The lead story
            </p>
            <h2 lang="my" className="ink-edge font-display font-black text-ink" style={{ lineHeight: 1.6 }}>
              <span
                className="print-line block"
                style={{ fontSize: 'clamp(1.85rem, 7.1cqi, 4.75rem)', ['--d' as string]: '650ms' }}
              >
                <span className="phrase">ဓာတ်ပုံရိုက်ဖို့</span>{' '}
                <span className="phrase">
                  <span className="font-latin font-bold">Photo Booth</span> ဆိုင်ကို
                </span>{' '}
                <span className="phrase">သွားစရာမလိုတော့ပါဘူး။</span>
              </span>
              <span
                className="print-line mt-1 block text-ink-soft"
                style={{ fontSize: 'clamp(1.4rem, 4.6cqi, 2.9rem)', ['--d' as string]: '950ms' }}
              >
                <span className="phrase">အိမ်မှာဖြစ်ဖြစ်၊</span> <span className="phrase">ဘယ်နေရာမှာမဆို</span>{' '}
                <span className="phrase">ကိုယ်တိုင်ရိုက်နိုင်ပါပြီ။</span>
              </span>
            </h2>
            <p
              className="paper-in mt-3 max-w-[40rem] font-latin text-lg leading-snug text-ink-soft italic sm:text-2xl"
              style={{ ['--d' as string]: '1050ms' }}
            >
              No need to visit a photo booth any more. At home or anywhere at all, you can now take your own portrait.
            </p>

            <div className="rule-thin rule-draw my-7" style={{ ['--d' as string]: '1100ms' }} />

            <div
              className="paper-in flex flex-col items-start gap-5 sm:flex-row sm:items-center sm:gap-8"
              style={{ ['--d' as string]: '1200ms' }}
            >
              <button type="button" onClick={onStart} className="btn-ink btn-stamp shrink-0 px-8 py-5 text-left">
                <span className="flex flex-col">
                  <span className="font-latin text-base font-bold tracking-[0.1em] whitespace-nowrap xs:text-lg sm:text-xl sm:tracking-[0.18em]">
                    TAKE YOUR PORTRAIT
                  </span>
                  <span className="my text-sm leading-normal opacity-85">ဓာတ်ပုံ ရိုက်မည်</span>
                </span>
                <svg width="30" height="30" viewBox="0 0 24 24" aria-hidden="true" className="ml-3">
                  <path d="M4 8h3l2-3h6l2 3h3v11H4z" fill="none" stroke="currentColor" strokeWidth="1.6" />
                  <circle cx="12" cy="13" r="3.5" fill="none" stroke="currentColor" strokeWidth="1.6" />
                </svg>
              </button>
              <p className="max-w-[19rem] border-l-2 border-ink pl-3 font-latin text-sm leading-snug text-ink-soft">
                <span className="smallcaps text-ink">Notice to readers.</span> Webcam or phone camera. Nothing is uploaded;
                the camera switches off when you leave the booth.
              </p>
            </div>
          </article>

          <HowItWorks />
        </div>

        <Ornament className="stamp-in my-2" />
        <LayoutShowcase />
      </main>

      <Footer />
    </div>
  );
}
