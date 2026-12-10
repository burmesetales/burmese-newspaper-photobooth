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

export type Condition =
  | 'clear'
  | 'mainlyClear'
  | 'partly'
  | 'overcast'
  | 'fog'
  | 'drizzle'
  | 'lightRain'
  | 'rain'
  | 'heavyRain'
  | 'storm'
  | 'cloudy';

export type Sky = 'clear' | 'partly' | 'cloudy' | 'fog' | 'drizzle' | 'rain' | 'storm';

export interface Weather {
  tempC: number;
  sky: Sky;
  isDay: boolean;
  /** Key into the localised `weather` messages. */
  condition: Condition;
  /** Local Yangon observation time, "HH:MM" */
  observedAt: string;
}

export type WeatherState = { status: 'loading' } | { status: 'unavailable' } | { status: 'ready'; data: Weather };

/** WMO weather code → our sky symbol and wording. */
function describe(code: number): Pick<Weather, 'sky' | 'condition'> {
  if (code === 0) return { sky: 'clear', condition: 'clear' };
  if (code === 1) return { sky: 'partly', condition: 'mainlyClear' };
  if (code === 2) return { sky: 'partly', condition: 'partly' };
  if (code === 3) return { sky: 'cloudy', condition: 'overcast' };
  if (code === 45 || code === 48) return { sky: 'fog', condition: 'fog' };
  if (code >= 51 && code <= 57) return { sky: 'drizzle', condition: 'drizzle' };
  if (code === 61 || code === 80) return { sky: 'rain', condition: 'lightRain' };
  if (code === 63 || code === 66 || code === 81) return { sky: 'rain', condition: 'rain' };
  if (code === 65 || code === 67 || code === 82) return { sky: 'rain', condition: 'heavyRain' };
  if (code >= 95) return { sky: 'storm', condition: 'storm' };
  return { sky: 'cloudy', condition: 'cloudy' };
}

async function fetchWeather(signal: AbortSignal): Promise<Weather> {
  // Send nothing beyond the fixed query: no cookies or credentials, no Referer.
  const res = await fetch(URL, { signal, credentials: 'omit', referrerPolicy: 'no-referrer', mode: 'cors' });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  if (!res.headers.get('content-type')?.includes('json')) throw new Error('Unexpected response');
  const json = (await res.json()) as {
    current?: { time?: string; temperature_2m?: number; weather_code?: number; is_day?: number };
  };
  const c = json.current;
  // Treat the upstream as untrusted: only plausible numbers and a well-formed time get through.
  if (
    !c ||
    typeof c.temperature_2m !== 'number' ||
    !Number.isFinite(c.temperature_2m) ||
    c.temperature_2m < -60 ||
    c.temperature_2m > 70 ||
    typeof c.weather_code !== 'number' ||
    !Number.isInteger(c.weather_code) ||
    c.weather_code < 0 ||
    c.weather_code > 99
  )
    throw new Error('Malformed');
  return {
    tempC: c.temperature_2m,
    isDay: c.is_day !== 0,
    observedAt: typeof c.time === 'string' && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(c.time) ? c.time.slice(11, 16) : '',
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
