/**
 * Script detection and line-breaking helpers shared by the canvas renderer.
 *
 * The page can carry Burmese, Latin (English / German) and Japanese text,
 * often mixed in one line. Each script wants different leading, a different
 * first-choice typeface and different rules about where a line may break.
 */

export type Script = 'myanmar' | 'cjk' | 'latin';

const MYANMAR = /[က-႟ꧠ-꧿ꩠ-ꩿ]/;
const CJK = /[　-ヿ㐀-䶿一-鿿豈-﫿＀-￯]/;

/** Which scripts a string contains. */
export function scriptsOf(text: string) {
  return { myanmar: MYANMAR.test(text), cjk: CJK.test(text) };
}

/**
 * The script that should drive leading and font choice for `text`.
 * Myanmar wins over CJK because its stacked marks need the most room.
 */
export function dominantScript(text: string): Script {
  const s = scriptsOf(text);
  if (s.myanmar) return 'myanmar';
  if (s.cjk) return 'cjk';
  return 'latin';
}

type Segmenter = { segment(input: string): Iterable<{ segment: string }> };
const segmenters = new Map<string, Segmenter | null>();

function getSegmenter(granularity: 'word' | 'grapheme'): Segmenter | null {
  if (segmenters.has(granularity)) return segmenters.get(granularity)!;
  const Ctor = (Intl as unknown as { Segmenter?: new (l: string, o: object) => Segmenter }).Segmenter;
  // ICU's word breaker is dictionary-based for both Burmese and Japanese whatever the locale tag.
  const seg = Ctor ? new Ctor('my', { granularity }) : null;
  segmenters.set(granularity, seg);
  return seg;
}

/**
 * Unicode grapheme clusters keep a base letter with its vowel signs, but
 * UAX #29 does *not* join Myanmar stacked consonants: the virama U+1039 is
 * an "Extend" mark, so "က္က" or a kinzi "င်္ဂ" is split after the virama.
 * Splitting there draws a dangling mark. Re-join any cluster ending in a
 * virama with the cluster that follows it.
 */
export function clusters(text: string): string[] {
  const seg = getSegmenter('grapheme');
  const raw = seg ? Array.from(seg.segment(text), (s) => s.segment) : Array.from(text);
  const out: string[] = [];
  for (const g of raw) {
    const prev = out[out.length - 1];
    if (prev !== undefined && prev.endsWith('္')) out[out.length - 1] = prev + g;
    else out.push(g);
  }
  return out;
}

/** Japanese characters that must not begin a line (kinsoku shori, "strict" set). */
const NO_START = new Set(
  Array.from('、。，．・：；？！ー〜…‥）］｝〕〉》」』】〙〗〟’”｠»ゝゞヽヾぁぃぅぇぉっゃゅょゎゕゖァィゥェォッャュョヮヵヶ々〻.,:;!?)]}%'),
);
/** …and characters that must not end a line. */
const NO_END = new Set(Array.from('（［｛〔〈《「『【〘〖〝‘“｟«([{'));

/**
 * Break text into units at which a line may wrap.
 * - Burmese rarely uses spaces, so we use ICU word segmentation (it ships a
 *   Burmese dictionary) instead of splitting on spaces.
 * - Japanese may break between any two characters; kinsoku rules then glue
 *   closing punctuation to the previous unit and opening brackets to the next.
 * - Without Intl.Segmenter, fall back to spaces (Burmese then breaks only
 *   at spaces, and over-long runs by syllable cluster in the renderer).
 */
export function breakUnits(text: string): string[] {
  const seg = getSegmenter('word');
  const words = seg ? Array.from(seg.segment(text), (s) => s.segment) : text.split(/(\s+)/).filter(Boolean);
  // Japanese is set on a character grid, as newspapers do: a line may break
  // between any two characters (kinsoku permitting), which keeps columns full.
  const units: string[] = [];
  for (const w of words) {
    if (CJK.test(w)) units.push(...clusters(w));
    else units.push(w);
  }
  const out: string[] = [];
  for (const u of units) {
    const prev = out[out.length - 1];
    if (prev !== undefined && (NO_START.has(u[0]) || NO_END.has(prev[prev.length - 1]))) out[out.length - 1] = prev + u;
    else out.push(u);
  }
  return out;
}
