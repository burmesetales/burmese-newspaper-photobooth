import { formatMyanmarDate, toMyanmarDigits } from '../../lib/myanmar';
import type { EditionText } from '../../render/types';
import type { Shot } from '../../session/types';
import { Section } from './Section';

interface Props {
  text: EditionText;
  photos: Shot[];
  onText: (p: Partial<EditionText>) => void;
  onCaption: (i: number, v: string) => void;
}

function Field({ id, label, children }: { id: string; label: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="flex flex-col">
      <label htmlFor={id} className="font-latin text-xs tracking-wide text-ink-soft uppercase">
        {label}
      </label>
      {children}
    </div>
  );
}

export function TextFields({ text, photos, onText, onCaption }: Props) {
  return (
    <Section id="copy-h" titleMy="စာသား" titleEn="Headlines & captions">
      <div className="flex flex-col gap-3">
        <Field id="f-head" label={<>Headline · <span className="my normal-case">ခေါင်းစီး</span></>}>
          <textarea
            id="f-head"
            lang="my"
            rows={2}
            maxLength={90}
            value={text.headline}
            onChange={(e) => onText({ headline: e.target.value })}
            className="field resize-none font-display text-lg font-bold"
          />
        </Field>
        <Field id="f-sub" label={<>Sub-headline · <span className="my normal-case">ခေါင်းစီးငယ်</span></>}>
          <input id="f-sub" lang="my" maxLength={90} value={text.subhead} onChange={(e) => onText({ subhead: e.target.value })} className="field" />
        </Field>
        <Field id="f-date" label={<>Publication date · <span className="my normal-case">ရက်စွဲ</span></>}>
          <div className="flex gap-2">
            <input id="f-date" lang="my" maxLength={60} value={text.date} onChange={(e) => onText({ date: e.target.value })} className="field" />
            <button type="button" className="btn-line shrink-0 px-2 py-1 text-xs" onClick={() => onText({ date: formatMyanmarDate() })}>
              Today
            </button>
          </div>
          <label className="mt-1 flex items-center gap-2 font-latin text-xs text-ink-mute">
            Pick a date:
            <input
              type="date"
              className="border-b border-ink/50 bg-transparent text-xs"
              onChange={(e) => {
                if (!e.target.value) return;
                const [y, m, d] = e.target.value.split('-').map(Number);
                onText({ date: formatMyanmarDate(new Date(y, m - 1, d)) });
              }}
            />
          </label>
        </Field>

        <fieldset className="flex flex-col gap-2 border-t border-ink/30 pt-2">
          <legend className="font-latin text-xs tracking-wide text-ink-soft uppercase">
            Captions · <span className="my normal-case">ပုံစာတန်း</span>
          </legend>
          {photos.map((p, i) => (
            <div key={p.id} className="flex items-center gap-2">
              <img src={p.thumbUrl} alt="" className="h-10 w-12 shrink-0 border border-ink object-cover" />
              <label htmlFor={`cap-${i}`} className="sr-only">
                Caption for photograph {i + 1}
              </label>
              <span className="font-display text-sm" aria-hidden="true">
                ({toMyanmarDigits(i + 1)})
              </span>
              <input
                id={`cap-${i}`}
                lang="my"
                maxLength={60}
                value={text.captions[i] ?? ''}
                onChange={(e) => onCaption(i, e.target.value)}
                className="field py-1"
              />
            </div>
          ))}
        </fieldset>

        <Field id="f-story" label={<>Story text · <span className="my normal-case">သတင်းစာသား</span></>}>
          <textarea
            id="f-story"
            lang="my"
            rows={4}
            maxLength={600}
            value={text.story}
            onChange={(e) => onText({ story: e.target.value })}
            className="field resize-y text-sm"
          />
        </Field>
        <Field id="f-mast" label={<>Masthead · <span className="my normal-case">သတင်းစာအမည်</span></>}>
          <input id="f-mast" lang="my" maxLength={24} value={text.masthead} onChange={(e) => onText({ masthead: e.target.value })} className="field font-display font-bold" />
        </Field>
      </div>
    </Section>
  );
}
