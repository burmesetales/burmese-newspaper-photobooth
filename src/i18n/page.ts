/**
 * Words printed *on the newspaper page* — folio, ears, section banners and
 * the default copy — in each page language. This is separate from the
 * interface language: the reader may run the UI in German and still print
 * a Burmese page. User-written text never passes through here.
 */
import { formatMyanmarDate, toMyanmarDigits } from '../lib/myanmar';
import type { Lang } from './index';

export interface PageStrings {
  volume: string;
  price: string;
  tagline: string;
  earSpecial: string;
  /** Right-hand ear of the front page: today's phrase. */
  earPhrase: string;
  earWeather: string;
  earKeepsake: string;
  storyKicker: string;
  byline: string;
  advert: { label: string; name: string; services: string; cta: string };
  societyBanner: string;
  sideHeading: string;
  imprint: string;
  number: (n: number) => string;
  formatDate: (d: Date) => string;
  defaults: { headline: string; subhead: string; story: string; captions: string[] };
}

const intlDate = (locale: string) => (d: Date) =>
  new Intl.DateTimeFormat(locale, { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' }).format(d);

export const PAGE: Record<Lang, PageStrings> = {
  my: {
    volume: 'အတွဲ ၁ · အမှတ် ၁',
    price: 'တန်ဖိုး ကျပ် ၅၀',
    tagline: 'THE PONYEIK DAILY  ·  A Portrait Gazette  ·  Printed in Your Browser',
    earSpecial: 'သင့်အတွက်သာ\nသီးသန့် အထူးထုတ်',
    earPhrase: 'ယနေ့ စကားပုံ —\n“ပုံတစ်ပုံသည် စကားလုံး တစ်ထောင်နှင့် တန်သည်။”',
    earWeather: 'ယနေ့ ရာသီဥတု\nနေသာမည်',
    earKeepsake: 'ဓာတ်ပုံ အထူးထုတ်\nအမှတ်တရ',
    storyKicker: 'သတင်းထူး',
    byline: 'ပုံရိပ် daily သတင်းထောက်',
    advert: {
      label: 'ကြော်ငြာ',
      name: 'ပုံရိပ် ဓာတ်ပုံတိုက်',
      services: 'မင်္ဂလာ ဓာတ်ပုံ · မိသားစု ဓာတ်ပုံ · ကျောင်းသား ဓာတ်ပုံ',
      cta: 'ယနေ့ပင် လာရောက် ရိုက်ကူးပါ။',
    },
    societyBanner: 'လူမှုရေး ကဏ္ဍ  ·  SOCIETY & PORTRAITS',
    sideHeading: 'အမှတ်တရ',
    imprint: 'ပုံရိပ် daily ဓာတ်ပုံခန်း  ·  သင့်ဘရောက်ဇာတွင် ပုံနှိပ်ထုတ်ဝေသည်  ·  ဓာတ်ပုံများ ဤစက်မှ မထွက်ခဲ့ပါ',
    number: (n) => toMyanmarDigits(n),
    formatDate: formatMyanmarDate,
    defaults: {
      headline: 'ယနေ့ အထူးသတင်း — ပြုံးရွှင်သော မျက်နှာများ',
      subhead: 'ပုံရိပ် daily ဓာတ်ပုံခန်းတွင် အမှတ်တရ မှတ်တမ်းတင်',
      story:
        'ဤဓာတ်ပုံများကို ယနေ့ ပုံရိပ် daily ဓာတ်ပုံခန်းတွင် ရိုက်ကူးခဲ့သည်။ ပြုံးရွှင်သော မျက်နှာများနှင့် အမှတ်တရ အခိုက်အတန့်များကို ရှေးဟောင်း သတင်းစာ ပုံစံဖြင့် မှတ်တမ်းတင်ထားပါသည်။ ဓာတ်ပုံများကို မည်သည့် ဆာဗာသို့မျှ မပို့ဘဲ သင့်စက်ထဲတွင်သာ ပုံနှိပ်ထုတ်ဝေထားပါသည်။',
      captions: ['ပထမ အခိုက်အတန့်', 'ဒုတိယ အခိုက်အတန့်', 'တတိယ အခိုက်အတန့်', 'စတုတ္ထ အခိုက်အတန့်'],
    },
  },
  en: {
    volume: 'Vol. I · No. 1',
    price: 'Price 50 Kyats',
    tagline: 'THE PONYEIK DAILY  ·  A Portrait Gazette  ·  Printed in Your Browser',
    earSpecial: 'A Special Edition,\nJust for You',
    earPhrase: 'Today’s phrase:\n“A picture is worth a thousand words.”',
    earWeather: 'Today’s Weather\nFair and Bright',
    earKeepsake: 'Photographic Special\nA Keepsake Issue',
    storyKicker: 'Top Story',
    byline: 'By our Staff Photographer',
    advert: {
      label: 'Advertisement',
      name: 'Ponyeik Photo Studio',
      services: 'Weddings · Families · Graduations',
      cta: 'Sit for your portrait today.',
    },
    societyBanner: 'SOCIETY & PORTRAITS',
    sideHeading: 'Keepsakes',
    imprint: 'The Ponyeik Daily photobooth  ·  Printed & published in your browser  ·  No photographs left this device',
    number: (n) => String(n),
    formatDate: intlDate('en-GB'),
    defaults: {
      headline: 'Extra! Smiling Faces Make Today’s Front Page',
      subhead: 'A keepsake captured at the Ponyeik Daily photobooth',
      story:
        'These photographs were taken today at the Ponyeik Daily photobooth: smiling faces and moments worth keeping, set in the style of a vintage newspaper. Not one picture was sent to a server — this edition was printed entirely on your own device.',
      captions: ['The first moment', 'The second moment', 'The third moment', 'The fourth moment'],
    },
  },
  de: {
    volume: 'Jahrgang 1 · Nr. 1',
    price: 'Preis 50 Kyat',
    tagline: 'PONYEIK DAILY  ·  Die Porträt-Zeitung  ·  Gedruckt in Ihrem Browser',
    earSpecial: 'Eine Sonderausgabe,\nnur für Sie',
    earPhrase: 'Spruch des Tages:\n„Ein Bild sagt mehr als tausend Worte.“',
    earWeather: 'Wetter heute\nHeiter und sonnig',
    earKeepsake: 'Foto-Sonderausgabe\nZum Aufbewahren',
    storyKicker: 'Aufmacher',
    byline: 'Von unserem Fotoreporter',
    advert: {
      label: 'Anzeige',
      name: 'Fotoatelier Ponyeik',
      services: 'Hochzeiten · Familien · Abschlussfeiern',
      cta: 'Besuchen Sie uns noch heute.',
    },
    societyBanner: 'GESELLSCHAFT & PORTRÄTS',
    sideHeading: 'Erinnerungen',
    imprint: 'Fotokabine der Ponyeik Daily  ·  Gedruckt und verlegt in Ihrem Browser  ·  Kein Foto hat dieses Gerät verlassen',
    number: (n) => String(n),
    formatDate: intlDate('de-DE'),
    defaults: {
      headline: 'Extrablatt! Strahlende Gesichter auf der Titelseite',
      subhead: 'Herzliche Grüße aus der Fotokabine der Ponyeik Daily',
      story:
        'Diese Aufnahmen entstanden heute in der Fotokabine der Ponyeik Daily: fröhliche Gesichter und Augenblicke zum Aufbewahren, gesetzt im Stil einer alten Zeitung. Kein einziges Bild wurde an einen Server geschickt – diese Ausgabe wurde vollständig auf Ihrem Gerät gedruckt.',
      captions: ['Der erste Augenblick', 'Der zweite Augenblick', 'Der dritte Augenblick', 'Der vierte Augenblick'],
    },
  },
  ja: {
    volume: '第1巻 第1号',
    price: '定価 50チャット',
    tagline: 'ポンエイ・デイリー  ·  肖像写真新聞  ·  ブラウザで印刷',
    earSpecial: 'あなただけの\n特別号',
    earPhrase: '今日の言葉\n「一枚の写真は千の言葉に勝る」',
    earWeather: '本日の天気\n晴れ',
    earKeepsake: '写真特別号\n永久保存版',
    storyKicker: '特集',
    byline: '本紙写真部',
    advert: {
      label: '広告',
      name: 'ポンエイ写真館',
      services: '婚礼 · 家族 · 卒業記念',
      cta: '本日のご来館をお待ちしております。',
    },
    societyBanner: '社交欄  ·  SOCIETY & PORTRAITS',
    sideHeading: '思い出',
    imprint: 'ポンエイ・デイリー写真ブース  ·  あなたのブラウザで印刷・発行  ·  写真はこの端末から一切送信されていません',
    number: (n) => String(n),
    formatDate: intlDate('ja-JP'),
    defaults: {
      headline: '号外！笑顔が今日の一面を飾る',
      subhead: 'ポンエイ・デイリー写真ブースで撮影した記念の一枚',
      story:
        'これらの写真は本日、ポンエイ・デイリーの写真ブースで撮影されました。笑顔と思い出に残る瞬間を、昔ながらの新聞の体裁でお届けします。写真はサーバーに一切送信されず、この号はすべてお使いの端末の中で印刷されました。',
      captions: ['最初の一瞬', '二度目の一瞬', '三度目の一瞬', '四度目の一瞬'],
    },
  },
};
