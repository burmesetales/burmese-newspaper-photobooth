import { formatMyanmarDate } from '../lib/myanmar';
import { PUBLICATION } from '../lib/publication';
import type { EditionText, PaperStock, TemplateId, Treatment } from '../render/types';

export const DEFAULT_CAPTIONS = [
  'ပထမ အခိုက်အတန့်',
  'ဒုတိယ အခိုက်အတန့်',
  'တတိယ အခိုက်အတန့်',
  'စတုတ္ထ အခိုက်အတန့်',
];

export function defaultEditionText(): EditionText {
  return {
    masthead: PUBLICATION.nameMy,
    headline: 'ယနေ့ အထူးသတင်း — ပြုံးရွှင်သော မျက်နှာများ',
    subhead: 'ပုံရိပ်နေ့စဉ် ဓာတ်ပုံခန်းတွင် အမှတ်တရ မှတ်တမ်းတင်',
    story:
      'ဤဓာတ်ပုံများကို ယနေ့ ပုံရိပ်နေ့စဉ် ဓာတ်ပုံခန်းတွင် ရိုက်ကူးခဲ့သည်။ ပြုံးရွှင်သော မျက်နှာများနှင့် အမှတ်တရ အခိုက်အတန့်များကို ရှေးဟောင်း သတင်းစာ ပုံစံဖြင့် မှတ်တမ်းတင်ထားပါသည်။ ဓာတ်ပုံများကို မည်သည့် ဆာဗာသို့မျှ မပို့ဘဲ သင့်စက်ထဲတွင်သာ ပုံနှိပ်ထုတ်ဝေထားပါသည်။',
    date: formatMyanmarDate(),
    captions: [...DEFAULT_CAPTIONS],
  };
}

export const DEFAULT_TREATMENT: Treatment = { tone: 'bw', grain: 0.35, halftone: false };
export const DEFAULT_PAPER: PaperStock = 'ivory';
export const DEFAULT_TEMPLATE: TemplateId = 'front-page';
