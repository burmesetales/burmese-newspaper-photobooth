import type { Sky } from '../../lib/useYangonWeather';

const CLOUD = 'M6.6 17.5h10.6a3.9 3.9 0 0 0 .4-7.8 5.4 5.4 0 0 0-10.3-1 4.4 4.4 0 0 0-.7 8.8z';

/** Engraved-style weather marks, as an almanac column would print them. */
export function WeatherSymbol({ sky, isDay = true, className = '' }: { sky: Sky | 'pending'; isDay?: boolean; className?: string }) {
  const sun = (cx: number, cy: number, r: number) => (
    <g>
      <circle cx={cx} cy={cy} r={r} />
      {/* engraved hatching */}
      <path d={`M${cx - r * 0.55} ${cy + r * 0.2}h${r * 1.1}M${cx - r * 0.35} ${cy + r * 0.55}h${r * 0.7}`} strokeWidth="0.7" />
      {Array.from({ length: 8 }, (_, i) => {
        const a = (i / 8) * Math.PI * 2;
        const r2 = r + (i % 2 ? 2 : 3.2);
        return (
          <line key={i} x1={cx + Math.cos(a) * (r + 1.3)} y1={cy + Math.sin(a) * (r + 1.3)} x2={cx + Math.cos(a) * r2} y2={cy + Math.sin(a) * r2} />
        );
      })}
    </g>
  );
  const moon = (cx: number, cy: number) => (
    <path d={`M${cx + 2.5} ${cy - 5.5}a6 6 0 1 0 3.4 9.6 5 5 0 0 1-3.4-9.6z`} />
  );
  const cloud = (
    <g>
      <path d={CLOUD} fill="var(--color-paper-light)" />
      <path d="M8 15.6h8.6M9.4 13.8h5.4" strokeWidth="0.7" />
    </g>
  );

  let body: React.ReactNode;
  switch (sky) {
    case 'clear':
      body = isDay ? sun(12, 12, 4.4) : moon(11, 12);
      break;
    case 'partly':
      body = (
        <>
          <g transform="translate(-2.5 -3.5) scale(0.9)">{isDay ? sun(10, 9, 3.6) : moon(10, 9)}</g>
          <g transform="translate(2 2.5) scale(0.85)">{cloud}</g>
        </>
      );
      break;
    case 'cloudy':
      body = cloud;
      break;
    case 'fog':
      body = <path d="M4 8h16M6 11.5h12M3.5 15h17M7 18.5h10" />;
      break;
    case 'drizzle':
      body = (
        <>
          <g transform="translate(0 -3)">{cloud}</g>
          <path d="M8 18.5v.1M12 19.5v.1M16 18.5v.1M10 21.5v.1M14 21.5v.1" strokeWidth="1.8" />
        </>
      );
      break;
    case 'rain':
      body = (
        <>
          <g transform="translate(0 -3)">{cloud}</g>
          <path d="M8.5 17.5l-1.2 3.6M12.3 17.5l-1.2 3.6M16.1 17.5l-1.2 3.6" />
        </>
      );
      break;
    case 'storm':
      body = (
        <>
          <g transform="translate(0 -3)">{cloud}</g>
          <path d="M12.6 15.2l-2.4 3.7h2.3l-1.6 3.6 4-4.8h-2.3l1.7-2.5z" fill="currentColor" strokeWidth="0.6" />
        </>
      );
      break;
    default:
      body = <circle cx="12" cy="12" r="6.5" strokeDasharray="1.6 2.2" />;
  }

  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round">
      {body}
    </svg>
  );
}
