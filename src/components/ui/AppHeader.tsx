import type { ReactNode } from 'react';
import { useI18n } from '../../i18n';
import { LanguageMenu } from './LanguageMenu';
import { Logo } from './Logo';

type Step = 'shoot' | 'compose' | 'print';
const STEPS: Step[] = ['shoot', 'compose', 'print'];

function Stepper({ step }: { step: Step }) {
  const { t, num } = useI18n();
  const at = STEPS.indexOf(step);
  return (
    <ol aria-label={t.steps.label} className="hidden items-center gap-1 md:flex">
      {STEPS.map((s, i) => {
        const state = i < at ? 'done' : i === at ? 'current' : 'todo';
        return (
          <li key={s} className="flex items-center gap-1" aria-current={state === 'current' ? 'step' : undefined}>
            {i > 0 && <span aria-hidden="true" className={`h-px w-6 ${i <= at ? 'bg-ink' : 'bg-ink/25'}`} />}
            <span className={`step step-${state} flex items-center gap-1.5 px-1.5 py-0.5 text-[0.8rem]`}>
              <span aria-hidden="true" className="step-dot flex h-5 w-5 items-center justify-center rounded-full text-[0.68rem] font-semibold">
                {state === 'done' ? '✓' : num(i + 1)}
              </span>
              {t.steps[s]}
            </span>
          </li>
        );
      })}
    </ol>
  );
}

interface Props {
  onHome: () => void;
  step?: Step;
  /** Screen-specific actions, placed before the language selector. */
  children?: ReactNode;
}

/** One header for every screen: brand far left, actions and language on the right. */
export function AppHeader({ onHome, step, children }: Props) {
  const { t } = useI18n();
  return (
    <header className="app-header sticky top-0 z-40 shrink-0">
      <div className="mx-auto flex h-14 max-w-7xl items-center gap-3 px-3 sm:h-16 sm:px-6">
        <a
          href="#/"
          onClick={(e) => {
            e.preventDefault();
            onHome();
          }}
          aria-label={t.brand.home}
          className="brand group flex min-w-0 shrink-0 items-center gap-2.5"
        >
          <Logo className="brand-mark h-8 w-8 shrink-0 sm:h-9 sm:w-9" />
          <span className="flex min-w-0 flex-col">
            <span lang="my" className="brand-name whitespace-nowrap font-display text-[1.15rem] font-black text-ink sm:text-[1.3rem]">
              ပုံရိပ်<span className="ml-1 font-latin text-[0.8em] font-bold italic">daily</span>
            </span>
            <span className="brand-sub hidden truncate text-[0.68rem] text-ink-mute xs:block">{t.brand.sub}</span>
          </span>
        </a>
        <div className="flex min-w-0 flex-1 justify-center">{step && <Stepper step={step} />}</div>
        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          {children}
          <LanguageMenu />
        </div>
      </div>
    </header>
  );
}
