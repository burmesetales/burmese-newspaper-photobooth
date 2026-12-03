import { Ornament } from '../ui/Ornament';
import { Footer } from './Footer';
import { LayoutShowcase } from './LayoutShowcase';
import { Masthead } from './Masthead';

const STEPS = [
  { my: 'ကင်မရာ ဖွင့်ပါ', en: 'Allow your camera. Nothing is recorded until you press the shutter.' },
  { my: 'ပုံ ၃ ပုံ သို့မဟုတ် ၄ ပုံ ရိုက်ပါ', en: 'Pose for three or four frames, each after a three-second count.' },
  { my: 'စာမျက်နှာ ရွေးပြီး ပြင်ဆင်ပါ', en: 'Pick a page layout, write your headline, choose the print.' },
  { my: 'PNG အဖြစ် သိမ်းဆည်းပါ', en: 'Download the finished edition, or each photograph alone.' },
];

export function Landing({ onStart }: { onStart: () => void }) {
  return (
    <div className="mx-auto max-w-7xl px-4 pt-3 sm:px-8">
      <Masthead />

      <main>
        <div className="grid gap-8 py-6 lg:grid-cols-12 lg:gap-0">
          {/* Lead story */}
          <article className="lg:col-span-8 lg:pr-8">
            <p className="kicker text-stamp"><span className="my">အထူးသတင်း</span> · Special Edition</p>
            <h2
              className="my mt-2 font-display font-black text-ink"
              style={{ fontSize: 'clamp(2rem, 6vw, 4rem)', lineHeight: 1.5 }}
            >
              သင့်ပုံ ယနေ့ မျက်နှာဖုံးတွင်
            </h2>
            <p className="mt-1 font-latin text-xl italic text-ink-soft sm:text-2xl">
              Your portrait, on the front page of today’s edition.
            </p>
            <div className="rule-thin my-5" />

            <div className="grid gap-6 sm:grid-cols-2 sm:gap-0">
              <p lang="my" className="my text-[1.02rem] sm:pr-5">
                ပုံရိပ်နေ့စဉ် ဓာတ်ပုံခန်းမှ ကြိုဆိုပါသည်။ သင့်ကင်မရာဖြင့် ဓာတ်ပုံ သုံးပုံ သို့မဟုတ် လေးပုံ
                ရိုက်ယူပြီး ရှေးဟောင်း မြန်မာသတင်းစာ ပုံစံ အမှတ်တရ စာမျက်နှာအဖြစ် ဖန်တီးပါ။
              </p>
              <p className="font-latin text-[1.05rem] leading-relaxed sm:border-l sm:border-ink sm:pl-5">
                <span className="float-left mr-2 font-display text-5xl leading-[0.95] font-black">S</span>
                tep into our booth, sit for three or four portraits, and see them set as a page of an old Burmese
                daily — halftone, newsprint and all. Write your own headline and captions, then take the edition
                home as a print-ready image.
              </p>
            </div>

            <div className="mt-8 flex flex-col items-start gap-3 sm:flex-row sm:items-center sm:gap-6">
              <button type="button" onClick={onStart} className="btn-ink px-7 py-4 text-left">
                <span className="flex flex-col">
                  <span className="font-latin text-base font-bold tracking-[0.1em] whitespace-nowrap xs:text-lg sm:tracking-[0.18em]">TAKE YOUR PORTRAIT</span>
                  <span className="my text-sm leading-normal opacity-85">ဓာတ်ပုံ ရိုက်မည်</span>
                </span>
                <svg width="28" height="28" viewBox="0 0 24 24" aria-hidden="true" className="ml-2">
                  <path d="M4 8h3l2-3h6l2 3h3v11H4z" fill="none" stroke="currentColor" strokeWidth="1.6" />
                  <circle cx="12" cy="13" r="3.5" fill="none" stroke="currentColor" strokeWidth="1.6" />
                </svg>
              </button>
              <p className="max-w-xs font-latin text-sm italic text-ink-mute">
                Works with laptop webcams and phone cameras. No account, no upload.
              </p>
            </div>
          </article>

          {/* Sidebar */}
          <aside className="lg:col-span-4 lg:border-l lg:border-ink lg:pl-8">
            <h3 className="font-display text-xl font-bold">လုပ်ဆောင်ပုံ</h3>
            <p className="smallcaps text-sm text-ink-mute">How the booth works</p>
            <ol className="mt-3 divide-y divide-ink/40 border-y border-ink">
              {STEPS.map((s, i) => (
                <li key={i} className="flex gap-3 py-3">
                  <span className="font-display text-3xl leading-none font-black" aria-hidden="true">
                    {'၁၂၃၄'[i]}
                  </span>
                  <div>
                    <p className="my font-semibold leading-relaxed">{s.my}</p>
                    <p className="font-latin text-sm leading-snug text-ink-soft">{s.en}</p>
                  </div>
                </li>
              ))}
            </ol>

            <div className="mt-6 border-2 border-ink p-1">
              <div className="border border-ink px-4 py-3">
                <p className="kicker">Notice to readers · <span className="my">ကြေညာချက်</span></p>
                <p lang="my" className="my mt-1 text-sm">
                  ဓာတ်ပုံများကို သင့်ဘရောက်ဇာထဲတွင်သာ ပြုလုပ်ပြီး မည်သည့်ဆာဗာသို့မျှ မပို့ပါ။
                </p>
                <p className="mt-1 font-latin text-sm leading-snug text-ink-soft">
                  Photographs are developed entirely on your device. Nothing is uploaded or stored, and the camera
                  switches off the moment you leave the booth.
                </p>
              </div>
            </div>
          </aside>
        </div>

        <Ornament className="my-2" />
        <LayoutShowcase />
      </main>

      <Footer />
    </div>
  );
}
