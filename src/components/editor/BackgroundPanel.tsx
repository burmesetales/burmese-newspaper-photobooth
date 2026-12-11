import { useId, useRef, useState } from 'react';
import { LandmarkImage } from '../ui/LandmarkImage';
import { LANGS, useI18n } from '../../i18n';
import {
  BG_TREATMENTS,
  LANDMARK_IDS,
  LANG_LANDMARK,
  readUpload,
  UPLOAD_ACCEPT,
  type BackgroundSettings,
  type BgTreatment,
  type LandmarkId,
  type UploadError,
} from '../../render/landmarks';
import type { EditionApi } from '../../session/useEdition';
import { Checkbox, GroupLabel, Segmented } from '../ui/Controls';

/** A labelled range input with its value shown, matching the grain slider. */
function Slider({
  label,
  value,
  min,
  max,
  step,
  onChange,
  format,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  onChange: (v: number) => void;
  format: (v: number) => string;
}) {
  return (
    <label className="flex flex-col gap-1">
      <span className="flex items-baseline justify-between gap-2">
        <span className="ui-label">{label}</span>
        <output className="text-[0.8rem] text-ink-mute tabular-nums">{format(value)}</output>
      </span>
      <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))} className="range" />
    </label>
  );
}

/** The "Landmark background" controls for the layout being edited. */
export function BackgroundPanel({ editionApi }: { editionApi: EditionApi }) {
  const { t, num } = useI18n();
  const { edition, setBackground, applyBackgroundToAll, resetBackground, setUpload } = editionApi;
  const s = edition.backgrounds[edition.templateId];
  const e = t.editor;
  const fileRef = useRef<HTMLInputElement>(null);
  const hintId = useId();
  const [error, setError] = useState<UploadError | null>(null);
  // Settings as they were when copied to every layout; the note shows until anything changes.
  const [appliedAs, setAppliedAs] = useState<string | null>(null);
  const [reading, setReading] = useState(false);
  const [soft, setSoft] = useState(false);

  const applied = appliedAs === `${edition.templateId}|${JSON.stringify(s)}`;

  const languageLandmark = LANG_LANDMARK[edition.lang];
  const active: LandmarkId | 'upload' = s.choice === 'upload' && edition.upload ? 'upload' : s.choice && s.choice !== 'upload' ? s.choice : languageLandmark;
  const pageLangName = LANGS.find((l) => l.code === edition.lang)?.endonym ?? edition.lang;
  const pct = (v: number) => `${num(Math.round(v * 100))}%`;
  const signed = (v: number) => `${v > 0 ? '+' : ''}${num(Math.round(v * 100))}`;
  const set = (patch: Partial<BackgroundSettings>) => setBackground(patch);

  const onFile = async (file: File | undefined) => {
    if (!file) return;
    setError(null);
    setSoft(false);
    setReading(true);
    try {
      const { id, soft: isSoft } = await readUpload(file);
      setUpload(id);
      setSoft(isSoft);
    } catch (err) {
      setError(typeof err === 'string' ? (err as UploadError) : 'read');
    } finally {
      setReading(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  return (
    <div className="flex flex-col gap-4">
      <Checkbox checked={s.enabled} onChange={(enabled) => set({ enabled })} label={e.bgToggle} hint={e.bgToggleHint} />
      <p className="ui-hint -mt-2">{e.bgLayoutNote(t.layouts[edition.templateId].name)}</p>

      {s.enabled && (
        <>
          {/* Picture */}
          <div>
            <GroupLabel>{e.bgChoose}</GroupLabel>
            <div role="radiogroup" aria-label={e.bgChoose} className="grid grid-cols-3 gap-2">
              {LANDMARK_IDS.map((id) => (
                <button
                  key={id}
                  type="button"
                  role="radio"
                  aria-checked={active === id}
                  onClick={() => set({ choice: id })}
                  className="swatch flex min-w-0 flex-col gap-1 p-1 text-left"
                >
                  <span className="swatch-img block aspect-square overflow-hidden">
                    <LandmarkImage id={id} width={360} className="h-full w-full object-cover grayscale-[0.4] sepia-[0.25]" />
                  </span>
                  <span className="px-0.5 text-[0.72rem] leading-snug">{t.landmarks[id].name}</span>
                </button>
              ))}
              <button
                type="button"
                role="radio"
                aria-checked={active === 'upload'}
                onClick={() => (edition.upload ? set({ choice: 'upload' }) : fileRef.current?.click())}
                className="swatch flex min-w-0 flex-col gap-1 p-1 text-left"
              >
                <span className="swatch-img flex aspect-square items-center justify-center overflow-hidden border border-dashed border-ink/35 text-ink-mute">
                  <svg width="26" height="26" viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M3 18 9 11l4 5 3-3 5 5M3 4h18v16H3z" fill="none" stroke="currentColor" strokeWidth="1.5" />
                    <circle cx="16" cy="8.5" r="1.7" fill="currentColor" />
                  </svg>
                </span>
                <span className="px-0.5 text-[0.72rem] leading-snug">{e.bgYourPhoto}</span>
              </button>
            </div>

            <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1">
              <input
                ref={fileRef}
                type="file"
                accept={UPLOAD_ACCEPT}
                className="sr-only"
                tabIndex={-1}
                aria-describedby={hintId}
                onChange={(ev) => onFile(ev.target.files?.[0])}
              />
              <button type="button" className="ui-btn ui-btn-outline h-9 px-3 text-[0.8rem]" disabled={reading} onClick={() => fileRef.current?.click()}>
                {edition.upload ? e.bgReplace : e.bgUpload}
              </button>
              {s.choice !== null && (
                <button type="button" className="ui-btn ui-btn-ghost h-9 px-2 text-[0.8rem] whitespace-normal" onClick={() => set({ choice: null })}>
                  {e.bgUseDefault}
                </button>
              )}
            </div>
            <p id={hintId} className="ui-hint mt-1.5">
              {e.bgUploadHint}
            </p>
            {soft && !error && s.choice === 'upload' && <p className="ui-hint mt-1.5">{e.bgSoftNote}</p>}
            {error && (
              <p role="alert" className="mt-1.5 text-[0.8rem] leading-normal text-stamp">
                {e.bgErr[error]}
              </p>
            )}
            <p className="ui-hint mt-1.5" aria-live="polite">
              {s.choice === null ? e.bgFollowing(pageLangName) : e.bgChosen}
            </p>
          </div>

          {/* Appearance */}
          <div>
            <GroupLabel>{e.bgTreatment}</GroupLabel>
            <Segmented<BgTreatment>
              label={e.bgTreatment}
              size="sm"
              value={s.treatment}
              onChange={(treatment) => set({ treatment })}
              options={BG_TREATMENTS.map((v) => ({ value: v, label: e.bgTreatments[v] }))}
            />
          </div>
          <Slider label={e.bgOpacity} value={s.opacity} min={0.05} max={1} step={0.01} onChange={(opacity) => set({ opacity })} format={pct} />

          {/* Position and size */}
          <div className="flex flex-col gap-3 border-t border-ink/15 pt-3">
            <GroupLabel>{e.bgPosition}</GroupLabel>
            <Segmented<BackgroundSettings['fit']>
              label={e.bgFit}
              size="sm"
              value={s.fit}
              onChange={(fit) => set({ fit })}
              options={[
                { value: 'cover', label: e.bgFitCover },
                { value: 'contain', label: e.bgFitContain },
              ]}
            />
            <Slider label={e.bgX} value={s.x} min={0} max={1} step={0.01} onChange={(x) => set({ x })} format={pct} />
            <Slider label={e.bgY} value={s.y} min={0} max={1} step={0.01} onChange={(y) => set({ y })} format={pct} />
            <Slider label={e.bgZoom} value={s.zoom} min={1} max={3} step={0.05} onChange={(zoom) => set({ zoom })} format={(v) => `${num(Math.round(v * 100))}%`} />
            <p className="ui-hint">{e.bgDragHint}</p>
          </div>

          <details className="group border-t border-ink/15 pt-3">
            <summary className="ui-label flex cursor-pointer list-none items-center gap-2 [&::-webkit-details-marker]:hidden">
              <svg width="10" height="10" viewBox="0 0 10 10" aria-hidden="true" className="chev group-open:rotate-90">
                <path d="M3 1.5 6.5 5 3 8.5" fill="none" stroke="currentColor" strokeWidth="1.5" />
              </svg>
              {e.bgAdvanced}
            </summary>
            <div className="mt-3 flex flex-col gap-3">
              <Slider label={e.bgBrightness} value={s.brightness} min={-1} max={1} step={0.02} onChange={(brightness) => set({ brightness })} format={signed} />
              <Slider label={e.bgContrast} value={s.contrast} min={-1} max={1} step={0.02} onChange={(contrast) => set({ contrast })} format={signed} />
              <Slider label={e.bgBlur} value={s.blur} min={0} max={1} step={0.02} onChange={(blur) => set({ blur })} format={pct} />
            </div>
          </details>

          <div className="flex flex-wrap items-center gap-2 border-t border-ink/15 pt-3">
            <button
              type="button"
              className="ui-btn ui-btn-outline h-9 px-3 text-[0.8rem]"
              onClick={() => {
                applyBackgroundToAll();
                setAppliedAs(`${edition.templateId}|${JSON.stringify(s)}`);
              }}
            >
              {e.bgApplyAll}
            </button>
            <button type="button" className="ui-btn ui-btn-ghost h-9 px-3 text-[0.8rem]" onClick={resetBackground}>
              {e.bgReset}
            </button>
            <p className="ui-hint w-full" aria-live="polite">
              {applied ? e.bgApplied : ''}
            </p>
          </div>
        </>
      )}
    </div>
  );
}
