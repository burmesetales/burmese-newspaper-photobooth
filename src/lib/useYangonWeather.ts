import { useEffect, useState } from 'react';

/**
 * Current conditions in Yangon from Open-Meteo (free, keyless, CORS-enabled).
 * The request carries only the city's fixed coordinates: nothing about the reader.
 */
const URL =
  'https://api.open-meteo.com/v1/forecast?latitude=16.8661&longitude=96.1951' +
  '&current=temperature_2m,weather_code,is_day&timezone=Asia%2FYangon';
const REFRESH_MS = 15 * 60_000;
const TIMEOUT_MS = 10_000;

export type Sky = 'clear' | 'partly' | 'cloudy' | 'fog' | 'drizzle' | 'rain' | 'storm';

export interface Weather {
  tempC: number;
  sky: Sky;
  isDay: boolean;
  conditionMy: string;
  conditionEn: string;
  /** Local Yangon observation time, "HH:MM" */
  observedAt: string;
}

export type WeatherState = { status: 'loading' } | { status: 'unavailable' } | { status: 'ready'; data: Weather };

/** WMO weather code → our sky symbol and wording. */
function describe(code: number): Pick<Weather, 'sky' | 'conditionMy' | 'conditionEn'> {
  if (code === 0) return { sky: 'clear', conditionMy: 'ကောင်းကင် ကြည်လင်', conditionEn: 'Clear skies' };
  if (code === 1) return { sky: 'partly', conditionMy: 'အများအားဖြင့် ကြည်လင်', conditionEn: 'Mainly clear' };
  if (code === 2) return { sky: 'partly', conditionMy: 'တိမ်အသင့်အတင့်', conditionEn: 'Partly cloudy' };
  if (code === 3) return { sky: 'cloudy', conditionMy: 'တိမ်ထူ', conditionEn: 'Overcast' };
  if (code === 45 || code === 48) return { sky: 'fog', conditionMy: 'မြူဆိုင်း', conditionEn: 'Fog' };
  if (code >= 51 && code <= 57) return { sky: 'drizzle', conditionMy: 'မိုးဖွဲဖွဲ', conditionEn: 'Drizzle' };
  if (code === 61 || code === 80) return { sky: 'rain', conditionMy: 'မိုးအနည်းငယ်', conditionEn: 'Light rain' };
  if (code === 63 || code === 66 || code === 81) return { sky: 'rain', conditionMy: 'မိုးရွာ', conditionEn: 'Rain' };
  if (code === 65 || code === 67 || code === 82) return { sky: 'rain', conditionMy: 'မိုးသည်း', conditionEn: 'Heavy rain' };
  if (code >= 95) return { sky: 'storm', conditionMy: 'မိုးကြိုးမုန်တိုင်း', conditionEn: 'Thunderstorm' };
  return { sky: 'cloudy', conditionMy: 'တိမ်ထူ', conditionEn: 'Cloudy' };
}

async function fetchWeather(signal: AbortSignal): Promise<Weather> {
  const res = await fetch(URL, { signal });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const json = (await res.json()) as {
    current?: { time?: string; temperature_2m?: number; weather_code?: number; is_day?: number };
  };
  const c = json.current;
  if (!c || typeof c.temperature_2m !== 'number' || typeof c.weather_code !== 'number') throw new Error('Malformed');
  return {
    tempC: c.temperature_2m,
    isDay: c.is_day !== 0,
    observedAt: c.time?.slice(11, 16) ?? '',
    ...describe(c.weather_code),
  };
}

export function useYangonWeather(): WeatherState {
  const [state, setState] = useState<WeatherState>({ status: 'loading' });

  useEffect(() => {
    let alive = true;
    let ctrl: AbortController | undefined;

    const load = () => {
      ctrl?.abort();
      ctrl = new AbortController();
      const timeout = window.setTimeout(() => ctrl?.abort(), TIMEOUT_MS);
      fetchWeather(ctrl.signal)
        .then((data) => alive && setState({ status: 'ready', data }))
        // Keep the last good reading if a refresh fails; otherwise say it's unavailable.
        .catch(() => alive && setState((s) => (s.status === 'ready' ? s : { status: 'unavailable' })))
        .finally(() => clearTimeout(timeout));
    };

    load();
    const timer = window.setInterval(load, REFRESH_MS);
    const onOnline = () => load();
    window.addEventListener('online', onOnline);
    return () => {
      alive = false;
      ctrl?.abort();
      clearInterval(timer);
      window.removeEventListener('online', onOnline);
    };
  }, []);

  return state;
}
