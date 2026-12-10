/** Localised names for the traditional Myanmar lunisolar date shown on the front page. */
import type { Lang } from './index';
import { myanmarDayMy, myanmarYearMy, type MyanmarDate } from '../lib/yangonDate';

const ROMAN = ['First Waso', 'Tagu', 'Kason', 'Nayon', 'Waso', 'Wagaung', 'Tawthalin', 'Thadingyut', 'Tazaungmon', 'Nadaw', 'Pyatho', 'Tabodwe', 'Tabaung', 'Late Tagu', 'Late Kason'];
const ROMAN_DE = ['Erster Waso', ...ROMAN.slice(1, 13), 'Später Tagu', 'Später Kason'];
const KANA = ['第一ワーゾー', 'ダグー', 'カソン', 'ナヨン', 'ワーゾー', 'ワーガウン', 'トーダリン', 'ダディンジュッ', 'ダザウンモン', 'ナドー', 'ピャードー', 'ダボードゥエ', 'ダバウン', '後ダグー', '後カソン'];

function monthName(d: MyanmarDate, lang: Exclude<Lang, 'my'>) {
  const secondWaso = d.month === 4 && d.yearType > 0;
  if (lang === 'ja') return secondWaso ? '第二ワーゾー' : KANA[d.month];
  if (lang === 'de') return secondWaso ? 'Zweiter Waso' : ROMAN_DE[d.month];
  return secondWaso ? 'Second Waso' : ROMAN[d.month];
}

const ordinal = (n: number) => {
  const s = n % 100 >= 11 && n % 100 <= 13 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] ?? 'th';
  return `${n}${s}`;
};

/** e.g. "14th waxing of Nadaw", "Vollmond im Tazaungmon", "ナドー月 新月から14日目" */
export function myanmarDay(d: MyanmarDate, lang: Lang): string {
  if (lang === 'my') return myanmarDayMy(d);
  const m = monthName(d, lang);
  const n = d.fortnightDay;
  if (lang === 'ja') {
    if (d.phase === 1) return `${m}月の満月`;
    if (d.phase === 3) return `${m}月の新月`;
    return `${m}月 ${d.phase === 0 ? '新月' : '満月'}から${n}日目`;
  }
  if (lang === 'de') {
    if (d.phase === 1) return `Vollmond im ${m}`;
    if (d.phase === 3) return `Neumond im ${m}`;
    return `${m}, ${n}. Tag ${d.phase === 0 ? 'zunehmend' : 'abnehmend'}`;
  }
  if (d.phase === 1) return `Full moon of ${m}`;
  if (d.phase === 3) return `New moon of ${m}`;
  return `${ordinal(n)} ${d.phase === 0 ? 'waxing' : 'waning'} of ${m}`;
}

export function myanmarYear(d: MyanmarDate, lang: Lang): string {
  if (lang === 'my') return myanmarYearMy(d);
  if (lang === 'ja') return `ミャンマー暦${d.year}年`;
  if (lang === 'de') return `Myanmarische Ära ${d.year}`;
  return `Myanmar Era ${d.year}`;
}
