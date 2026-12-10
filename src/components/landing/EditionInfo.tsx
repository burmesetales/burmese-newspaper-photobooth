import { useEffect, useState } from 'react';
import { useI18n } from '../../i18n';
import { myanmarDay, myanmarYear } from '../../i18n/calendar';
import { useYangonWeather } from '../../lib/useYangonWeather';
import { gregorianDayMy, gregorianYearMy, msUntilYangonMidnight, weekdayMy, YANGON_TZ, yangonEdition } from '../../lib/yangonDate';
import { WeatherSymbol } from './WeatherSymbol';

/** Today in Yangon, rolled over at Yangon midnight. */
function useYangonEdition() {
  const [ed, setEd] = useState(() => yangonEdition());
  useEffect(() => {
    let t: number;
    const schedule = () => {
      t = window.setTimeout(() => {
        setEd(yangonEdition());
        schedule();
      }, msUntilYangonMidnight());
    };
    schedule();
    // A laptop waking from sleep may have skipped midnight.
    const onVisible = () => document.visibilityState === 'visible' && setEd(yangonEdition());
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      clearTimeout(t);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, []);
  return ed;
}

const LOCALE = { en: 'en-GB', de: 'de-DE', ja: 'ja-JP' } as const;

function DateBlock() {
  const { lang, t } = useI18n();
  const { civil, myanmar } = useYangonEdition();
  const iso = `${civil.year}-${String(civil.month).padStart(2, '0')}-${String(civil.day).padStart(2, '0')}`;
  let weekday: string;
  let rest: string;
  if (lang === 'my') {
    weekday = weekdayMy(civil);
    rest = `${gregorianYearMy(civil)} ${gregorianDayMy(civil)}`;
  } else {
    // Noon UTC on the Yangon civil date is the same calendar day in Yangon.
    const at = new Date(Date.UTC(civil.year, civil.month - 1, civil.day, 12));
    weekday = new Intl.DateTimeFormat(LOCALE[lang], { weekday: 'long', timeZone: YANGON_TZ }).format(at);
    rest = new Intl.DateTimeFormat(LOCALE[lang], { day: 'numeric', month: 'long', year: 'numeric', timeZone: YANGON_TZ }).format(at);
  }
  return (
    <div className="min-w-0">
      <p className="ear-label">{t.landing.dateLabel}</p>
      <time dateTime={iso} className="block text-[0.86rem] leading-[1.7] font-semibold text-ink">
        {weekday}
        <br />
        <span className="text-balance">{rest}</span>
      </time>
      <p className="mt-1 border-t border-dotted border-ink/50 pt-1 text-[0.76rem] leading-[1.7] text-ink-soft">
        <span className="sr-only">{t.landing.myanmarCalendar}: </span>
        {myanmarYear(myanmar, lang)}
        <br />
        {myanmarDay(myanmar, lang)}
      </p>
    </div>
  );
}

function WeatherBlock() {
  const { t, num } = useI18n();
  const w = useYangonWeather();
  return (
    <div className="min-w-0" aria-live="polite">
      <p className="ear-label">{t.landing.weatherLabel}</p>
      {w.status === 'ready' ? (
        <div className="fade-in">
          <div className="flex items-center gap-2">
            <WeatherSymbol sky={w.data.sky} isDay={w.data.isDay} className="ink-icon h-8 w-8 shrink-0 text-ink" />
            <p className="font-display text-[1.6rem] leading-[1.5] font-black text-ink">
              {num(Math.round(w.data.tempC))}°<span className="ml-0.5 align-top font-latin text-xs font-bold">C</span>
            </p>
          </div>
          <p className="text-[0.82rem] leading-[1.6] font-semibold">{t.weather[w.data.condition]}</p>
          {w.data.observedAt && (
            <p className="text-[0.72rem] leading-snug text-ink-mute">{t.landing.weatherReported(w.data.observedAt)}</p>
          )}
        </div>
      ) : (
        <div className="flex items-center gap-2 text-ink-mute">
          <WeatherSymbol sky="pending" className={`h-8 w-8 shrink-0 ${w.status === 'loading' ? 'animate-wire' : ''}`} />
          <p className="text-[0.78rem] leading-snug">
            {w.status === 'loading' ? t.landing.weatherWaiting : t.landing.weatherUnavailable}
          </p>
        </div>
      )}
    </div>
  );
}

/** The masthead's right-hand "ear": date in both calendars, then the weather. */
export function EditionInfo() {
  return (
    <div className="grid grid-cols-2 gap-x-4 md:grid-cols-1 md:gap-y-2">
      <DateBlock />
      <div className="border-l border-ink/60 pl-4 md:border-t md:border-l-0 md:pt-2 md:pl-0">
        <WeatherBlock />
      </div>
    </div>
  );
}
