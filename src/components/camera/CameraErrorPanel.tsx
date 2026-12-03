import type { CameraError } from '../../camera/useCamera';

const COPY: Record<CameraError['kind'], { my: string; en: string; hint?: string }> = {
  denied: {
    my: 'ကင်မရာ အသုံးပြုခွင့် ပိတ်ထားသည်',
    en: 'Camera access was blocked.',
    hint: 'Allow the camera for this site from the icon in your browser’s address bar (or in your phone’s Settings → Browser → Camera), then try again.',
  },
  notfound: {
    my: 'ကင်မရာ မတွေ့ပါ',
    en: 'No camera was found on this device.',
    hint: 'Connect a webcam, or open this page on a phone or laptop with a camera.',
  },
  busy: {
    my: 'ကင်မရာကို အခြားအက်ပ်က အသုံးပြုနေသည်',
    en: 'The camera is busy.',
    hint: 'Another app or tab may be using it. Close it and try again.',
  },
  ended: {
    my: 'ကင်မရာ ချိတ်ဆက်မှု ပြတ်သွားသည်',
    en: 'The camera was disconnected.',
    hint: 'Reconnect it and try again.',
  },
  insecure: {
    my: 'လုံခြုံသော ချိတ်ဆက်မှု လိုအပ်သည်',
    en: 'Camera needs a secure connection.',
    hint: 'Open this page over https:// (or on localhost) so the browser will allow the camera.',
  },
  unsupported: {
    my: 'ဤဘရောက်ဇာတွင် ကင်မရာ မရနိုင်ပါ',
    en: 'This browser can’t use a camera.',
    hint: 'Try a recent version of Chrome, Safari, Firefox or Edge.',
  },
  unknown: {
    my: 'ကင်မရာ ဖွင့်၍ မရပါ',
    en: 'The camera couldn’t be started.',
  },
};

export function CameraErrorPanel({ error, onRetry, onHome }: { error: CameraError; onRetry: () => void; onHome: () => void }) {
  const c = COPY[error.kind];
  const canRetry = error.kind !== 'unsupported' && error.kind !== 'insecure';
  return (
    <div role="alert" className="mx-auto max-w-md border-2 border-paper bg-paper p-1 text-ink">
      <div className="border border-ink px-5 py-5">
        <p className="kicker text-stamp">Stop press · <span className="my">သတင်းထူး</span></p>
        <p className="my mt-1 font-display text-xl font-bold">{c.my}</p>
        <p className="font-latin text-lg">{c.en}</p>
        {c.hint && <p className="mt-2 font-latin text-sm leading-snug text-ink-soft">{c.hint}</p>}
        {error.detail && error.kind === 'unknown' && (
          <p className="mt-2 font-mono text-xs text-ink-mute">{error.detail}</p>
        )}
        <div className="mt-4 flex flex-wrap gap-3">
          {canRetry && (
            <button type="button" className="btn-ink font-latin" onClick={onRetry}>
              Try again · ထပ်ကြိုးစားရန်
            </button>
          )}
          <button type="button" className="btn-line font-latin" onClick={onHome}>
            Back to front page
          </button>
        </div>
      </div>
    </div>
  );
}
