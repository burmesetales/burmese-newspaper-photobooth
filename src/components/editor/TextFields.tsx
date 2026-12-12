import { useI18n, type Lang } from '../../i18n';
import { PAGE } from '../../i18n/page';
import type { EditionText } from '../../render/types';
import type { Shot } from '../../session/types';

interface Props {
  text: EditionText;
  photos: Shot[];
  pageLang: Lang;
  onText: (p: Partial<EditionText>) => void;
  onCaption: (i: number, v: string) => void;
}

function Field({ id, label, children }: { id: string; label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={id} className="ui-label">
        {label}
      </label>
      {children}
    </div>
  );
}

/**
 * The reader's own copy. Inputs carry no `lang` of their own and use a font
 * stack that covers all four scripts, so Burmese, Latin and Japanese can be
 * mixed in one field. Nothing here is ever translated.
 */
export function TextFields({ text, photos, pageLang, onText, onCaption }: Props) {
  const { t, num } = useI18n();
  const formatDate = PAGE[pageLang].formatDate;
  return (
    <div className="flex flex-col gap-4">
      <p className="ui-hint">{t.editor.textNote}</p>
      <Field id="f-head" label={t.editor.headline}>
        <textarea
          id="f-head"
          rows={2}
          maxLength={90}
          value={text.headline}
          onChange={(e) => onText({ headline: e.target.value })}
          className="field field-display resize-none text-lg font-bold"
        />
      </Field>
      <Field id="f-sub" label={t.editor.subhead}>
        <input id="f-sub" maxLength={90} value={text.subhead} onChange={(e) => onText({ subhead: e.target.value })} className="field" />
      </Field>
      <Field id="f-date" label={t.editor.date}>
        <div className="flex gap-2">
          <input id="f-date" maxLength={60} value={text.date} onChange={(e) => onText({ date: e.target.value })} className="field min-w-0" />
          <button type="button" className="ui-btn ui-btn-outline h-10 shrink-0 px-3 text-[0.8rem]" onClick={() => onText({ date: formatDate(new Date()) })}>
            {t.editor.today}
          </button>
        </div>
        <label className="mt-1 flex items-center gap-2 text-[0.78rem] text-ink-mute">
          {t.editor.pickDate}
          <input
            type="date"
            className="ios-zoom-safe rounded-md border border-ink/25 bg-paper-light/70 px-2 py-0.5 text-[0.78rem]"
            onChange={(e) => {
              if (!e.target.value) return;
              const [y, m, d] = e.target.value.split('-').map(Number);
              onText({ date: formatDate(new Date(y, m - 1, d)) });
            }}
          />
        </label>
      </Field>

      <fieldset className="flex flex-col gap-2">
        <legend className="ui-label mb-1">{t.editor.captions}</legend>
        {photos.map((p, i) => (
          <div key={p.id} className="flex items-center gap-2">
            <img src={p.thumbUrl} alt="" className="h-10 w-12 shrink-0 rounded-[3px] object-cover" />
            <label htmlFor={`cap-${i}`} className="sr-only">
              {t.editor.captionFor(i + 1)}
            </label>
            <span className="w-6 shrink-0 text-center font-display text-sm" aria-hidden="true">
              {num(i + 1)}
            </span>
            <input id={`cap-${i}`} maxLength={60} value={text.captions[i] ?? ''} onChange={(e) => onCaption(i, e.target.value)} className="field min-w-0" />
          </div>
        ))}
      </fieldset>

      <Field id="f-story" label={t.editor.story}>
        <textarea id="f-story" rows={5} maxLength={600} value={text.story} onChange={(e) => onText({ story: e.target.value })} className="field ios-zoom-safe resize-y text-sm" />
      </Field>
      <Field id="f-mast" label={t.editor.masthead}>
        <input id="f-mast" maxLength={24} value={text.masthead} onChange={(e) => onText({ masthead: e.target.value })} className="field field-display font-bold" />
      </Field>
    </div>
  );
}
