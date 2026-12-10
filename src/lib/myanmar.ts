/** Myanmar-script helpers: numerals, Gregorian dates in Burmese, segmentation. */

const MY_DIGITS = ['၀', '၁', '၂', '၃', '၄', '၅', '၆', '၇', '၈', '၉'];

export function toMyanmarDigits(input: string | number): string {
  return String(input).replace(/[0-9]/g, (d) => MY_DIGITS[Number(d)]);
}

export const MY_MONTHS = [
  'ဇန်နဝါရီ',
  'ဖေဖော်ဝါရီ',
  'မတ်',
  'ဧပြီ',
  'မေ',
  'ဇွန်',
  'ဇူလိုင်',
  'ဩဂုတ်',
  'စက်တင်ဘာ',
  'အောက်တိုဘာ',
  'နိုဝင်ဘာ',
  'ဒီဇင်ဘာ',
];

export const MY_WEEKDAYS = ['တနင်္ဂနွေ', 'တနင်္လာ', 'အင်္ဂါ', 'ဗုဒ္ဓဟူး', 'ကြာသပတေး', 'သောကြာ', 'စနေ'];

/** e.g. "ကြာသပတေးနေ့၊ ၂၀၂၆ ခုနှစ်၊ ဒီဇင်ဘာလ ၃ ရက်" */
export function formatMyanmarDate(date = new Date()): string {
  const wd = MY_WEEKDAYS[date.getDay()];
  const y = toMyanmarDigits(date.getFullYear());
  const m = MY_MONTHS[date.getMonth()];
  const d = toMyanmarDigits(date.getDate());
  return `${wd}နေ့၊ ${y} ခုနှစ်၊ ${m}လ ${d} ရက်`;
}

/** Short form used in folios: "၃ ဒီဇင်ဘာ ၂၀၂၆" */
export function formatMyanmarDateShort(date = new Date()): string {
  return `${toMyanmarDigits(date.getDate())} ${MY_MONTHS[date.getMonth()]} ${toMyanmarDigits(date.getFullYear())}`;
}
