import { useEffect, useState } from 'react';
import { toMyanmarDigits } from '../../lib/myanmar';
import { useYangonWeather } from '../../lib/useYangonWeather';
import {
  gregorianDayMy,
  gregorianYearMy,
  msUntilYangonMidnight,
  myanmarDayMy,
  myanmarYearMy,
  weekdayMy,
  yangonEdition,
} from '../../lib/yangonDate';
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

function DateBlock() {
  const { civil, myanmar } = useYangonEdition();
  const iso = `${civil.year}-${String(civil.month).padStart(2, '0')}-${String(civil.day).padStart(2, '0')}`;
  return (
    <div className="min-w-0">
      <p className="kicker text-[0.6rem] text-ink-mute">Yangon · <span className="my">ယနေ့</span></p>
      <time dateTime={iso} className="my block text-[0.82rem] leading-[1.75] font-semibold text-ink">
        {weekdayMy(civil)}
        <br />
        <span className="whitespace-nowrap">{gregorianYearMy(civil)}</span>{' '}
        <span className="whitespace-nowrap">{gregorianDayMy(civil)}</span>
      </time>
      <p className="my mt-0.5 border-t border-dotted border-ink/50 pt-0.5 text-[0.76rem] leading-[1.75] text-ink-soft">
        {myanmarYearMy(myanmar)}
        <br />
        <span className="whitespace-nowrap">{myanmarDayMy(myanmar)}</span>
      </p>
    </div>
  );
}

function WeatherBlock() {
  const w = useYangonWeather();
  return (
    <div className="min-w-0" aria-live="polite">
      <p className="kicker text-[0.6rem] text-ink-mute">Weather · <span className="my">မိုးလေဝသ</span></p>
      {w.status === 'ready' ? (
        <>
          <div className="flex items-center gap-2">
            <WeatherSymbol sky={w.data.sky} isDay={w.data.isDay} className="ink-icon h-8 w-8 shrink-0 text-ink" />
            <p className="font-display text-[1.6rem] leading-[1.5] font-black text-ink">
              {toMyanmarDigits(Math.round(w.data.tempC))}°
              <span className="ml-0.5 font-latin text-xs font-bold align-top">C</span>
            </p>
          </div>
          <p className="my text-[0.8rem] leading-[1.7] font-semibold">{w.data.conditionMy}</p>
          <p className="font-latin text-[0.72rem] leading-snug italic text-ink-mute">
            {w.data.conditionEn}
            {w.data.observedAt && <> · reported {w.data.observedAt} MMT</>}
          </p>
        </>
      ) : w.status === 'loading' ? (
        <div className="flex items-center gap-2 text-ink-mute">
          <WeatherSymbol sky="pending" className="h-8 w-8 shrink-0 animate-wire" />
          <p className="font-latin text-[0.76rem] leading-snug italic">
            <span className="my not-italic">သတင်းစောင့်နေဆဲ…</span>
            <br />
            Awaiting the wire
          </p>
        </div>
      ) : (
        <div className="flex items-center gap-2 text-ink-mute">
          <WeatherSymbol sky="pending" className="h-8 w-8 shrink-0" />
          <p className="font-latin text-[0.76rem] leading-snug italic">
            <span className="my not-italic">ယနေ့ သတင်း မရရှိပါ</span>
            <br />
            Report unavailable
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
