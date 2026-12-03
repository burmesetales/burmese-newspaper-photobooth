/**
 * Today's date as it is in Yangon (Asia/Yangon, UTC+6:30), in both the
 * Gregorian and the traditional Myanmar lunisolar calendar.
 *
 * The Myanmar calendar arithmetic follows the published algorithm by
 * Yan Naing Aye ("Modern Myanmar Calendrical Calculations", MIT-licensed
 * reference implementation), restricted to the third era (1312 ME onwards),
 * which covers every date this app will ever be asked about.
 */
import { MY_MONTHS, MY_WEEKDAYS, toMyanmarDigits } from './myanmar';

export const YANGON_TZ = 'Asia/Yangon';

export interface CivilDate {
  year: number;
  /** 1–12 */
  month: number;
  day: number;
  /** 0 = Sunday */
  weekday: number;
}

const fmt = new Intl.DateTimeFormat('en-US', {
  timeZone: YANGON_TZ,
  year: 'numeric',
  month: 'numeric',
  day: 'numeric',
  weekday: 'short',
});
const WEEKDAY_INDEX: Record<string, number> = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };

/** The calendar date in Yangon at instant `now`, whatever the device's own timezone. */
export function yangonToday(now = new Date()): CivilDate {
  const parts = Object.fromEntries(fmt.formatToParts(now).map((p) => [p.type, p.value]));
  return {
    year: Number(parts.year),
    month: Number(parts.month),
    day: Number(parts.day),
    weekday: WEEKDAY_INDEX[parts.weekday] ?? 0,
  };
}

/** Milliseconds until the next Yangon midnight (used to roll the date over). */
export function msUntilYangonMidnight(now = new Date()): number {
  const offsetMs = 390 * 60_000; // Myanmar has no daylight saving
  const local = now.getTime() + offsetMs;
  const day = 86_400_000;
  return day - (local % day) + 500;
}

/** "ကြာသပတေးနေ့" */
export const weekdayMy = (d: CivilDate) => `${MY_WEEKDAYS[d.weekday]}နေ့`;

/** "၂၀၂၆ ခုနှစ်၊" */
export const gregorianYearMy = (d: CivilDate) => `${toMyanmarDigits(d.year)} ခုနှစ်၊`;
/** "ဒီဇင်ဘာလ ၃ ရက်" */
export const gregorianDayMy = (d: CivilDate) => `${MY_MONTHS[d.month - 1]}လ ${toMyanmarDigits(d.day)} ရက်`;
/** "၂၀၂၆ ခုနှစ်၊ ဒီဇင်ဘာလ ၃ ရက်" */
export const gregorianMy = (d: CivilDate) => `${gregorianYearMy(d)} ${gregorianDayMy(d)}`;

/* ------------------------------------------------------------------ */
/* Myanmar calendar                                                    */
/* ------------------------------------------------------------------ */

const SY = 1577917828 / 4320000; // solar year (365.2587565 days)
const LM = 1577917828 / 53433336; // lunar month (29.53058795 days)
const MO = 1954168.050623; // beginning of 0 ME, Julian date

/** Julian day number of a Gregorian date. */
export function julianDay({ year, month, day }: Pick<CivilDate, 'year' | 'month' | 'day'>) {
  const a = Math.floor((14 - month) / 12);
  const y = year + 4800 - a;
  const m = month + 12 * a - 3;
  return day + Math.floor((153 * m + 2) / 5) + 365 * y + Math.floor(y / 4) - Math.floor(y / 100) + Math.floor(y / 400) - 32045;
}

/** Third-era constants plus the published exceptions. */
function eraConstants(my: number) {
  let WO = -0.5; // full-moon offset
  const NM = 8; // intercalary threshold month count
  if (my === 1377) WO += 1; // full-moon day exception
  const EW = my === 1344 || my === 1345 ? 1 : 0; // watat exceptions
  return { WO, NM, EW };
}

/** Is `my` a watat (leap) year, and when is its (second) Waso full moon? */
function watat(my: number) {
  const c = eraConstants(my);
  const TA = (SY / 12 - LM) * (12 - c.NM);
  let ed = (SY * (my + 3739)) % LM; // excess days
  if (ed < TA) ed += LM;
  const fm = Math.round(SY * my + MO - ed + 4.5 * LM + c.WO);
  const TW = LM - (SY / 12 - LM) * c.NM;
  let w = ed >= TW ? 1 : 0;
  if (c.EW) w ^= 1;
  return { fm, watat: w };
}

/** Year type (0 common, 1 little watat, 2 big watat) and the day before 1 Tagu. */
function yearInfo(my: number) {
  const y2 = watat(my);
  let yd = 0;
  let y1: ReturnType<typeof watat>;
  do {
    yd++;
    y1 = watat(my - yd);
  } while (y1.watat === 0 && yd < 3);
  let myt = y2.watat;
  if (myt) {
    const nd = (y2.fm - y1.fm) % 354;
    myt = Math.floor(nd / 31) + 1;
  }
  const tg1 = y1.fm + 354 * yd - 102;
  return { myt, tg1 };
}

export interface MyanmarDate {
  /** Myanmar Era year (changes at Thingyan). */
  year: number;
  /** 0 first Waso, 1 Tagu … 12 Tabaung, 13 late Tagu, 14 late Kason */
  month: number;
  /** 1–30 day of the lunar month */
  day: number;
  /** 0 waxing, 1 full moon, 2 waning, 3 new moon */
  phase: 0 | 1 | 2 | 3;
  /** Day within the fortnight (1–15) */
  fortnightDay: number;
  /** 0 common, 1 little watat, 2 big watat */
  yearType: number;
}

/** Myanmar calendar date for a Julian day number. */
export function toMyanmarCalendar(jdn: number): MyanmarDate {
  let my = Math.floor((jdn - 0.5 - MO) / SY);
  let yo = yearInfo(my);
  // The lunar year may start a little after Thingyan: step back if so.
  if (jdn - yo.tg1 + 1 < 1) yo = yearInfo(--my);

  let dd = jdn - yo.tg1 + 1;
  const b = Math.floor(yo.myt / 2);
  const c = Math.floor(1 / (yo.myt + 1));
  const myl = 354 + (1 - c) * 30 + b;
  const mmt = Math.floor((dd - 1) / myl); // 1 = late Tagu / Kason
  dd -= mmt * myl;
  const a = Math.floor((dd + 423) / 512);
  let mm = Math.floor((dd - b * a + c * a * 30 + 29.26) / 29.544);
  const e = Math.floor((mm + 12) / 16);
  const f = Math.floor((mm + 11) / 16);
  const md = dd - Math.floor(29.544 * mm - 29.26) - b * e + c * f * 30;
  mm += f * 3 - e * 4 + 12 * mmt;

  let mml = 30 - (mm % 2);
  if (mm === 3) mml += b; // Nayon has 30 days in a big watat year
  const phase = (Math.floor((md + 1) / 16) + Math.floor(md / 16) + Math.floor(md / mml)) as MyanmarDate['phase'];

  // Era year: the new year begins the day after the atat (sun enters Aries) time.
  const newYearDay = Math.round(SY * (my + 1) + MO) + 1;
  const year = jdn >= newYearDay ? my + 1 : my;

  return { year, month: mm, day: md, phase, fortnightDay: md - 15 * Math.floor(md / 16), yearType: yo.myt };
}

const MM_MONTHS = [
  'ပဝါဆို',
  'တန်ခူး',
  'ကဆုန်',
  'နယုန်',
  'ဝါဆို',
  'ဝါခေါင်',
  'တော်သလင်း',
  'သီတင်းကျွတ်',
  'တန်ဆောင်မုန်း',
  'နတ်တော်',
  'ပြာသို',
  'တပို့တွဲ',
  'တပေါင်း',
  'နှောင်းတန်ခူး',
  'နှောင်းကဆုန်',
];

export function myanmarMonthName(d: MyanmarDate) {
  if (d.month === 4 && d.yearType > 0) return 'ဒုဝါဆို'; // second Waso in a watat year
  return MM_MONTHS[d.month];
}

/** "ကောဇာ ၁၃၈၈ ခု" */
export const myanmarYearMy = (d: MyanmarDate) => `ကောဇာ ${toMyanmarDigits(d.year)} ခု`;

/** "နတ်တော်လဆန်း ၁၄ ရက်", "တန်ဆောင်မုန်းလပြည့်နေ့" */
export function myanmarDayMy(d: MyanmarDate) {
  const m = myanmarMonthName(d);
  if (d.phase === 1) return `${m}လပြည့်နေ့`;
  if (d.phase === 3) return `${m}လကွယ်နေ့`;
  return `${m}${d.phase === 0 ? 'လဆန်း' : 'လဆုတ်'} ${toMyanmarDigits(d.fortnightDay)} ရက်`;
}

/** Today in Yangon, both calendars. */
export function yangonEdition(now = new Date()) {
  const civil = yangonToday(now);
  return { civil, myanmar: toMyanmarCalendar(julianDay(civil)) };
}
