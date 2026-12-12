import { useI18n } from '../../i18n';

/**
 * Burmese and Japanese may break between any two syllables or characters;
 * keep each phrase whole. Phrases end at spaces (Burmese) or at zero-width
 * spaces written into the Japanese text.
 */
const phrases = (text: string) =>
  text.split(/( |\u200b)/).map((w, i) =>
    w === ' ' || w === '\u200b' ? w : (
      <span key={i} className="inline-block whitespace-nowrap">
        {w}
      </span>
    ),
  );

/**
 * In the camera booth on a phone held upright: frosted glass over the live
 * preview asking for landscape. Shown and hidden purely by CSS (see
 * .rotate-prompt), so it lifts the moment the phone turns; tablets and
 * computers never see it.
 */
export function RotatePrompt() {
  const { t, lang } = useI18n();
  return (
    <div className="rotate-prompt" role="alert" aria-live="assertive">
      <svg className="rotate-phone" width="72" height="72" viewBox="0 0 72 72" aria-hidden="true">
        <rect x="24" y="8" width="24" height="44" rx="4" fill="none" stroke="currentColor" strokeWidth="2.5" />
        <path d="M33 46h6" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
        <path d="M14 58a26 26 0 0 0 30 6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        <path d="M44 64l-1-6m1 6-6 1" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      </svg>
      <p className="font-display text-2xl leading-[1.6] font-black [text-wrap:balance]">
        {lang === 'my' || lang === 'ja' ? phrases(t.rotate.title) : t.rotate.title}
      </p>
      <p className="rotate-body max-w-[22rem] text-[0.95rem] [text-wrap:pretty]">{lang === 'my' || lang === 'ja' ? phrases(t.rotate.body) : t.rotate.body}</p>
    </div>
  );
}
