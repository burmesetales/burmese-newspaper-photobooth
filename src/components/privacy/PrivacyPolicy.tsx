import { useI18n } from '../../i18n';
import { AppHeader } from '../ui/AppHeader';
import { ShieldIcon } from './ShieldIcon';

interface Props {
  onBack: () => void;
  onHome: () => void;
}

/** The full privacy policy: every statement here matches what the code does. */
export function PrivacyPolicy({ onBack, onHome }: Props) {
  const { t, num } = useI18n();
  const p = t.privacy;
  return (
    <div className="flex min-h-dvh flex-col">
      <AppHeader onHome={onHome}>
        <button type="button" onClick={onBack} className="ui-btn ui-btn-ghost h-10 px-3 text-[0.85rem]">
          <span aria-hidden="true">←</span> {p.back}
        </button>
      </AppHeader>
      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-8 sm:px-6 sm:py-12">
        <article className="paper-in">
          <div className="flex items-center gap-3 text-ink">
            <ShieldIcon className="h-8 w-8 shrink-0" />
            <p className="kicker text-ink-mute">{p.kicker}</p>
          </div>
          <h1 className="welcome-title mt-4 font-display font-black text-ink">{p.title}</h1>
          <p className="welcome-lead mt-3 text-ink-soft">{p.intro}</p>
          <div className="rule-double mt-7" />
          {p.sections.map((s, i) => (
            <section key={i} className="policy-section border-b border-ink/20 py-6">
              <h2 className="flex items-baseline gap-3 font-display text-[1.25rem] font-bold text-ink">
                <span aria-hidden="true" className="text-ink-mute">
                  {num(i + 1)}
                </span>
                {s.heading}
              </h2>
              <div className="mt-3 space-y-3">
                {s.body.map((para, j) => (
                  <p key={j} className="policy-body text-ink-soft">
                    {para}
                  </p>
                ))}
              </div>
            </section>
          ))}
          <div className="mt-8">
            <button type="button" onClick={onBack} className="ui-btn ui-btn-primary min-h-12 px-6">
              <span aria-hidden="true">←</span> {p.back}
            </button>
          </div>
        </article>
      </main>
    </div>
  );
}
