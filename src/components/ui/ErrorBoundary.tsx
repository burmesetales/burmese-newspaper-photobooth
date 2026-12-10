import { Component, type ErrorInfo, type ReactNode } from 'react';

/** Kept outside the i18n context on purpose: it must work even if that fails. */
const COPY = {
  en: { title: 'Something went wrong', body: 'The page hit an unexpected problem. Your photos were never uploaded. Reloading starts a fresh session.', reload: 'Reload' },
  my: { title: 'တစ်ခုခု မှားယွင်းသွားသည်', body: 'စာမျက်နှာတွင် မမျှော်လင့်သော ပြဿနာ ဖြစ်သွားသည်။ သင့်ဓာတ်ပုံများကို ဘယ်တော့မှ အပ်လုဒ် မလုပ်ခဲ့ပါ။ ပြန်ဖွင့်လျှင် အသစ်မှ စတင်မည်။', reload: 'ပြန်ဖွင့်ရန်' },
  de: { title: 'Etwas ist schiefgelaufen', body: 'Auf der Seite ist ein unerwarteter Fehler aufgetreten. Ihre Fotos wurden nie hochgeladen. Neu laden startet eine neue Sitzung.', reload: 'Neu laden' },
  ja: { title: '問題が発生しました', body: 'ページで予期しない問題が発生しました。写真がアップロードされたことはありません。再読み込みすると新しいセッションが始まります。', reload: '再読み込み' },
} as const;

interface State {
  failed: boolean;
}

/**
 * Last-resort screen for render errors. Shows no error details to visitors;
 * the error itself (never any image data) goes to the console in development.
 */
export class ErrorBoundary extends Component<{ children: ReactNode }, State> {
  state: State = { failed: false };

  static getDerivedStateFromError(): State {
    return { failed: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    if (import.meta.env.DEV) console.error(error, info.componentStack);
  }

  render() {
    if (!this.state.failed) return this.props.children;
    const lang = document.documentElement.lang as keyof typeof COPY;
    const c = COPY[lang] ?? COPY.en;
    return (
      <main role="alert" className="mx-auto flex min-h-dvh max-w-lg flex-col items-start justify-center gap-4 px-6">
        <h1 className="font-display text-3xl font-black text-ink">{c.title}</h1>
        <p className="text-ink-soft">{c.body}</p>
        <button type="button" onClick={() => window.location.reload()} className="ui-btn ui-btn-primary h-11 px-6">
          {c.reload}
        </button>
      </main>
    );
  }
}
