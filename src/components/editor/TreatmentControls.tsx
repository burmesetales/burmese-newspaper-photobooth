import type { PaperStock, Tone, Treatment } from '../../render/types';
import { Section } from './Section';

const TONES: { id: Tone; my: string; en: string; swatch: string }[] = [
  { id: 'original', my: 'မူရင်းအရောင်', en: 'Colour', swatch: 'linear-gradient(135deg,#c0583f,#d9b25a 50%,#4f7a8a)' },
  { id: 'bw', my: 'အဖြူအမည်း', en: 'Black & white', swatch: 'linear-gradient(135deg,#1b1813,#9a948a 55%,#efe9dc)' },
  { id: 'sepia', my: 'ရှေးဟောင်း အညို', en: 'Sepia', swatch: 'linear-gradient(135deg,#3a2615,#9c7650 55%,#ead6b0)' },
];

const PAPERS: { id: PaperStock; my: string; en: string; color: string }[] = [
  { id: 'ivory', my: 'ဆင်စွယ်ရောင်', en: 'Ivory', color: '#f2ead6' },
  { id: 'aged', my: 'ဟောင်းနွမ်း', en: 'Aged', color: '#e3cfa3' },
];

interface Props {
  treatment: Treatment;
  paper: PaperStock;
  onTreatment: (p: Partial<Treatment>) => void;
  onPaper: (p: PaperStock) => void;
}

export function TreatmentControls({ treatment, paper, onTreatment, onPaper }: Props) {
  return (
    <Section id="print-h" titleMy="ပုံနှိပ် အသွင်" titleEn="Print treatment">
      <div role="radiogroup" aria-label="Photo tone" className="grid grid-cols-3 gap-2">
        {TONES.map((t) => (
          <button
            key={t.id}
            type="button"
            role="radio"
            aria-checked={treatment.tone === t.id}
            onClick={() => onTreatment({ tone: t.id })}
            className="btn-line flex-col items-stretch gap-1 px-1.5 py-1.5"
          >
            <span className="h-5 w-full border border-current" style={{ background: t.swatch }} aria-hidden="true" />
            <span className="my text-[0.72rem] leading-snug">{t.my}</span>
            <span className="font-latin text-[0.7rem] leading-none">{t.en}</span>
          </button>
        ))}
      </div>

      <div className="mt-4 grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-3">
        <label htmlFor="grain" className="flex flex-col">
          <span className="font-latin text-sm">
            Film grain · <span className="my">ဖလင်အစက်</span>
          </span>
          <input
            id="grain"
            type="range"
            min={0}
            max={1}
            step={0.05}
            value={treatment.grain}
            onChange={(e) => onTreatment({ grain: Number(e.target.value) })}
            className="mt-1 w-full accent-ink"
          />
        </label>
        <output htmlFor="grain" className="w-10 text-right font-latin text-sm tabular-nums">
          {Math.round(treatment.grain * 100)}%
        </output>

        <span className="font-latin text-sm">
          Halftone screen · <span className="my">အစက်ပုံနှိပ်</span>
        </span>
        <button
          type="button"
          role="switch"
          aria-checked={treatment.halftone}
          aria-label="Halftone screen"
          onClick={() => onTreatment({ halftone: !treatment.halftone })}
          className={`relative h-6 w-11 border-2 border-ink ${treatment.halftone ? 'bg-ink' : 'bg-paper-light'}`}
        >
          <span
            className={`absolute top-0.5 h-3.5 w-3.5 transition-all ${treatment.halftone ? 'left-[1.45rem] bg-paper' : 'left-0.5 bg-ink'}`}
          />
        </button>
      </div>

      <div role="radiogroup" aria-label="Paper stock" className="mt-4 grid grid-cols-2 gap-2">
        {PAPERS.map((p) => (
          <button
            key={p.id}
            type="button"
            role="radio"
            aria-checked={paper === p.id}
            onClick={() => onPaper(p.id)}
            className="btn-line justify-start gap-2 px-2 py-1.5"
          >
            <span className="h-5 w-5 shrink-0 border border-current" style={{ background: p.color }} aria-hidden="true" />
            <span className="flex flex-col text-left">
              <span className="my text-[0.75rem] leading-snug">{p.my}</span>
              <span className="font-latin text-[0.7rem] leading-none">{p.en} paper</span>
            </span>
          </button>
        ))}
      </div>
    </Section>
  );
}
