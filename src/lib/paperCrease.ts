/**
 * The crease a fold leaves in the paper, like a sheet that has been folded
 * and opened out: a thin, broken, jagged crack across the page, with the
 * paper a shade lighter on one side of it and a shade darker on the other.
 * It sits where the reader was looking, scrolls with the page as a mark in
 * the paper would, and stays for the rest of the visit.
 */
const NS = 'http://www.w3.org/2000/svg';
const W = 1000; // viewBox width; stretched to the page width
const H = 80;
const MID = H / 2;

type Pt = [number, number];

function svgEl<K extends keyof SVGElementTagNameMap>(tag: K, attrs: Record<string, string | number>) {
  const el = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, String(v));
  return el;
}

const d = (pts: Pt[]) => pts.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(2)}`).join('');

export function leaveCrease() {
  if (document.querySelector('.paper-crease')) return;
  let seed = (Date.now() % 100000) + 7;
  const rand = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;

  // The crack: a slow wander with fine, sharp jags, the way paper fibres break.
  const tilt = (rand() - 0.5) * 6;
  const pts: Pt[] = [];
  let drift = 0;
  for (let x = 0; x < W; x += 3 + rand() * 6) {
    drift += (rand() - 0.5) * 0.9;
    drift *= 0.9;
    const jag = rand() < 0.12 ? (rand() - 0.5) * 2.4 : (rand() - 0.5) * 0.7;
    pts.push([x, MID + (x / W - 0.5) * tilt + Math.sin((x / W) * 5.3 + rand() * 0.1) * 1.4 + drift + jag]);
  }
  pts.push([W, pts[pts.length - 1][1]]);

  const svg = svgEl('svg', { viewBox: `0 0 ${W} ${H}`, preserveAspectRatio: 'none', 'aria-hidden': 'true', class: 'paper-crease' });
  svg.style.top = `${Math.round(window.scrollY + window.innerHeight / 2 - MID)}px`;
  const defs = svgEl('defs', {});
  const vgrad = (id: string, rgb: string, from: number, to: number, a: number) => {
    const g = svgEl('linearGradient', { id, gradientUnits: 'userSpaceOnUse', x1: 0, x2: 0, y1: from, y2: to });
    g.append(svgEl('stop', { offset: 0, 'stop-color': `rgb(${rgb})`, 'stop-opacity': a }));
    g.append(svgEl('stop', { offset: 1, 'stop-color': `rgb(${rgb})`, 'stop-opacity': 0 }));
    defs.append(g);
    return `url(#${id})`;
  };
  // Pressure along the crack: dark in most places, nearly gone in a few.
  const depth = svgEl('linearGradient', { id: 'crease-depth', gradientUnits: 'userSpaceOnUse', x1: 0, x2: W, y1: 0, y2: 0 });
  for (let i = 0; i <= 16; i++) {
    const o = i === 0 || i === 16 ? 0.15 : rand() < 0.15 ? 0.04 + rand() * 0.06 : 0.15 + rand() * 0.1;
    depth.append(svgEl('stop', { offset: (i / 16).toFixed(3), 'stop-color': 'rgb(70 42 14)', 'stop-opacity': o.toFixed(2) }));
  }
  defs.append(depth);

  // The two faces of the fold: lighter above, a little shadowed below.
  const above: Pt[] = [[0, 0], ...pts, [W, 0]];
  const below: Pt[] = [[0, H], ...pts, [W, H]];
  svg.append(
    defs,
    svgEl('path', { d: d(above) + 'Z', fill: vgrad('crease-lit', '255 248 228', MID, MID - 24, 0.11) }),
    svgEl('path', { d: d(below) + 'Z', fill: vgrad('crease-shade', '110 72 30', MID, MID + 20, 0.035) }),
  );

  // The crack itself, thin and uneven, with a pale lip along its upper edge.
  const lip = pts.map(([x, y]) => [x, y - 0.9] as Pt);
  svg.append(svgEl('path', { d: d(lip), fill: 'none', stroke: 'rgb(255 250 235 / 0.25)', 'stroke-width': 0.7, 'vector-effect': 'non-scaling-stroke' }));
  svg.append(svgEl('path', { d: d(pts), fill: 'none', stroke: 'url(#crease-depth)', 'stroke-width': 0.8, 'stroke-linejoin': 'miter', 'vector-effect': 'non-scaling-stroke' }));

  // A few hairline side cracks where the fibres split away from the fold.
  for (let i = 0, n = 2 + Math.floor(rand() * 3); i < n; i++) {
    const at = 6 + Math.floor(rand() * (pts.length - 12));
    let [x, y] = pts[at];
    const dir = rand() < 0.5 ? -1 : 1;
    const branch: Pt[] = [[x, y]];
    for (let k = 0, len = 3 + Math.floor(rand() * 5); k < len; k++) {
      x += 4 + rand() * 7;
      y += dir * (0.6 + rand() * 1.6);
      branch.push([x, y]);
    }
    svg.append(svgEl('path', { d: d(branch), fill: 'none', stroke: 'rgb(70 42 14 / 0.09)', 'stroke-width': 0.6, 'vector-effect': 'non-scaling-stroke' }));
  }

  document.body.append(svg);
  svg.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 700, easing: 'cubic-bezier(0.25, 0.1, 0.25, 1)' });
}
