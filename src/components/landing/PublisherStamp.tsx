import { useId, useLayoutEffect, useRef } from 'react';
import { useI18n } from '../../i18n';

/** The developer's mark: never translated. */
const NAME = 'MIN KHANT THAW';
const RING_TEXT = 'THE PONYEIK DAILY · EST. 2026';
const INK = '#9e3b2c';

/** Seeded wobble so the borders look hand-cut rather than compass-drawn. */
function wobblyCircle(r: number, seed: number, amp: number): string {
  const n = 96;
  const pts: [number, number][] = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    const d =
      amp * (0.55 * Math.sin(a * 3 + seed) + 0.3 * Math.sin(a * 7 + seed * 2.3) + 0.15 * Math.sin(a * 13 + seed * 0.7));
    pts.push([100 + (r + d) * Math.cos(a), 100 + (r + d) * Math.sin(a)]);
  }
  const mid = (p: [number, number], q: [number, number]) => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2].map((v) => v.toFixed(2));
  let path = `M${mid(pts[n - 1], pts[0]).join(' ')}`;
  for (let i = 0; i < n; i++) {
    const p = pts[i];
    path += `Q${p[0].toFixed(2)} ${p[1].toFixed(2)} ${mid(p, pts[(i + 1) % n]).join(' ')}`;
  }
  return path + 'Z';
}

function star(cx: number, cy: number, r: number): string {
  let d = '';
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const rr = i % 2 ? r * 0.42 : r;
    d += `${i ? 'L' : 'M'}${(cx + rr * Math.cos(a)).toFixed(2)} ${(cy + rr * Math.sin(a)).toFixed(2)}`;
  }
  return d + 'Z';
}

const OUTER = wobblyCircle(93, 1.3, 0.9);
const INNER = wobblyCircle(66, 4.1, 0.7);
const STARS = [star(100, 55, 4.6), star(86, 57.5, 2.8), star(114, 57.5, 2.8)].join('');
const BOTTOM_STARS = [star(100, 179, 4.2), star(87, 177.2, 2.6), star(113, 177.2, 2.6)].join('');
const LEFT_DOT = star(21.5, 100, 3);
const RIGHT_DOT = star(178.5, 100, 3);

/**
 * A red rubber publisher's seal: double border, publication name round the
 * rim, MKT monogram and a developer credit in the page language. Drawn as SVG
 * so the wording stays live text; a turbulence filter roughens and blotches
 * the ink like a real impression on newsprint.
 */
/**
 * Narrows any line wider than its room (data-fit, in viewBox units), once the
 * page fonts have loaded, so long wording in any language stays inside the rings.
 */
function useFitText(ref: React.RefObject<SVGSVGElement | null>, key: string) {
  useLayoutEffect(() => {
    const svg = ref.current;
    if (!svg) return;
    let live = true;
    const fit = () => {
      if (!live) return;
      svg.querySelectorAll<SVGTextContentElement>('[data-fit]').forEach((el) => {
        el.removeAttribute('textLength');
        el.removeAttribute('lengthAdjust');
        const max = Number(el.dataset.fit);
        if (el.getComputedTextLength() > max) {
          el.setAttribute('textLength', String(max));
          el.setAttribute('lengthAdjust', 'spacingAndGlyphs');
        }
      });
    };
    fit();
    document.fonts?.ready.then(fit);
    return () => {
      live = false;
    };
  }, [ref, key]);
}

export function PublisherStamp({ className = '' }: { className?: string }) {
  const { lang, t } = useI18n();
  const uid = useId().replace(/:/g, '');
  const svgRef = useRef<SVGSVGElement>(null);
  useFitText(svgRef, lang);
  const { credit, localName } = t.landing.stamp;
  const isMy = lang === 'my';
  const isJa = lang === 'ja';
  const creditFont = isMy ? 'var(--font-body)' : isJa ? "'Noto Serif JP', var(--font-latin)" : 'var(--font-latin)';
  const creditSize = isMy ? 8.6 : isJa ? 9 : 7.2;
  // Burmese credit runs to two lines, and carries the name in Burmese too.
  const creditY = credit.length > 1 ? [112, 123] : [113];
  const nameY = isMy ? 145 : 130;
  const label = `${credit.join(' ')} ${localName ?? ''} ${NAME} — ${RING_TEXT}`.replace(/\s+/g, ' ');

  return (
    <svg
      ref={svgRef}
      viewBox="0 0 200 200"
      role="img"
      aria-label={label}
      className={`publisher-stamp ${className}`}
      lang="en"
    >
      <defs>
        <filter id={`ink-${uid}`} x="-6%" y="-6%" width="112%" height="112%">
          {/* Uneven edges: the rubber never presses perfectly flat. */}
          <feTurbulence type="fractalNoise" baseFrequency="0.55" numOctaves="2" seed="7" result="grain" />
          <feDisplacementMap in="SourceGraphic" in2="grain" scale="1.9" xChannelSelector="R" yChannelSelector="G" result="rough" />
          {/* Broad patches where the ink ran thin. */}
          <feTurbulence type="fractalNoise" baseFrequency="0.045" numOctaves="3" seed="4" result="blot" />
          <feColorMatrix in="blot" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  -3.2 0 0 0 2.75" result="blotMask" />
          {/* Fine speckle where paper fibres didn't take the ink. */}
          <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="3" result="fibre" />
          <feColorMatrix in="fibre" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  -14 0 0 0 10.4" result="fibreMask" />
          <feComposite in="rough" in2="blotMask" operator="in" result="a" />
          <feComposite in="a" in2="fibreMask" operator="in" />
        </filter>
        <path id={`top-${uid}`} d="M 100 179.5 A 79.5 79.5 0 1 1 100 20.5 A 79.5 79.5 0 1 1 100 179.5" />
      </defs>

      <g filter={`url(#ink-${uid})`} fill={INK} stroke={INK}>
        <path d={OUTER} fill="none" strokeWidth="3.6" />
        <path d={INNER} fill="none" strokeWidth="1.5" />

        <text
          stroke="none"
          fontFamily="var(--font-latin)"
          fontWeight="700"
          fontSize="12.4"
          letterSpacing="1.15"
          dominantBaseline="central"
        >
          <textPath href={`#top-${uid}`} startOffset="50%" textAnchor="middle" data-fit="318">
            {RING_TEXT}
          </textPath>
        </text>
        <path d={BOTTOM_STARS + LEFT_DOT + RIGHT_DOT} stroke="none" />

        <path d={STARS} stroke="none" />
        <text
          x="100"
          y="96"
          textAnchor="middle"
          stroke="none"
          fontFamily="var(--font-latin)"
          fontWeight="700"
          fontSize="40"
          letterSpacing="0.5"
        >
          MKT
        </text>
        <path d="M 66 102.5 L 134 102.5" strokeWidth="0.9" />

        {credit.map((line, i) => (
          <text
            key={i}
            x="100"
            y={creditY[i]}
            textAnchor="middle"
            stroke="none"
            fontFamily={creditFont}
            fontWeight={isMy ? 600 : 700}
            fontSize={creditSize}
            letterSpacing={isMy || isJa ? 0.2 : 0.55}
            lang={lang}
            data-fit={i === 0 && credit.length === 1 ? 108 : 112}
          >
            {line}
          </text>
        ))}
        {localName && (
          <text
            x="100"
            y="134.5"
            textAnchor="middle"
            stroke="none"
            fontFamily="var(--font-body)"
            fontWeight="700"
            fontSize="9.4"
            lang={lang}
          >
            {localName}
          </text>
        )}
        <text
          x="100"
          y={nameY}
          textAnchor="middle"
          stroke="none"
          fontFamily="var(--font-latin)"
          fontWeight="700"
          fontSize={isMy ? 8.2 : 10.4}
          letterSpacing="1.1"
          data-fit={isMy ? 92 : 108}
        >
          {NAME}
        </text>
      </g>
    </svg>
  );
}
