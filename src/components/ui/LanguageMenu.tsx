import { useEffect, useId, useRef, useState } from 'react';
import { LANGS, useI18n, type Lang } from '../../i18n';

/**
 * Header language switcher. Each language is listed in its own script
 * (with the current interface's name for it underneath), so readers can
 * find theirs whatever language the page is in. Switching re-renders in
 * place — no remount — so a running camera or a half-edited page is kept.
 */
export function LanguageMenu() {
  const { lang, setLang, t } = useI18n();
  const [open, setOpen] = useState(false);
  const wrap = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const items = useRef<(HTMLButtonElement | null)[]>([]);
  const menuId = useId();
  const current = LANGS.find((l) => l.code === lang)!;

  useEffect(() => {
    if (!open) return;
    // Focus the current language once the menu is visible.
    const i = LANGS.findIndex((l) => l.code === lang);
    requestAnimationFrame(() => items.current[i]?.focus());
    const onDown = (e: PointerEvent) => {
      if (!wrap.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('pointerdown', onDown);
    return () => document.removeEventListener('pointerdown', onDown);
  }, [open, lang]);

  const choose = (l: Lang) => {
    setLang(l);
    setOpen(false);
    button.current?.focus();
  };

  const onMenuKey = (e: React.KeyboardEvent) => {
    const i = items.current.findIndex((el) => el === document.activeElement);
    const move = (to: number) => {
      e.preventDefault();
      items.current[(to + LANGS.length) % LANGS.length]?.focus();
    };
    if (e.key === 'ArrowDown') move(i + 1);
    else if (e.key === 'ArrowUp') move(i - 1);
    else if (e.key === 'Home') move(0);
    else if (e.key === 'End') move(LANGS.length - 1);
    else if (e.key === 'Escape') {
      e.preventDefault();
      setOpen(false);
      button.current?.focus();
    } else if (e.key === 'Tab') setOpen(false);
  };

  return (
    <div ref={wrap} className="relative">
      <button
        ref={button}
        type="button"
        className="ui-btn ui-btn-quiet h-9 gap-1.5 px-2.5"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={menuId}
        aria-label={`${t.lang.choose} — ${current.endonym}`}
        onClick={() => setOpen((o) => !o)}
        onKeyDown={(e) => {
          if (e.key === 'ArrowDown' && !open) {
            e.preventDefault();
            setOpen(true);
          }
        }}
      >
        <svg width="17" height="17" viewBox="0 0 24 24" aria-hidden="true" className="shrink-0">
          <circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" strokeWidth="1.5" />
          <path d="M3 12h18M12 3c2.6 2.6 3.9 5.6 3.9 9s-1.3 6.4-3.9 9c-2.6-2.6-3.9-5.6-3.9-9S9.4 5.6 12 3z" fill="none" stroke="currentColor" strokeWidth="1.5" />
        </svg>
        <span lang={lang} className="hidden text-[0.85rem] sm:inline">
          {current.endonym}
        </span>
        <span className="text-[0.78rem] font-semibold tracking-wide sm:hidden">{current.short}</span>
        <svg width="10" height="10" viewBox="0 0 10 10" aria-hidden="true" className={`chev shrink-0 ${open ? 'rotate-180' : ''}`}>
          <path d="M1.5 3.5 5 7l3.5-3.5" fill="none" stroke="currentColor" strokeWidth="1.4" />
        </svg>
      </button>

      <div
        id={menuId}
        role="menu"
        aria-label={t.lang.label}
        data-open={open}
        onKeyDown={onMenuKey}
        className="popover absolute right-0 z-50 mt-2 w-56 p-1"
      >
        {LANGS.map((l, i) => {
          const selected = l.code === lang;
          return (
            <button
              key={l.code}
              ref={(el) => {
                items.current[i] = el;
              }}
              type="button"
              role="menuitemradio"
              aria-checked={selected}
              tabIndex={-1}
              onClick={() => choose(l.code)}
              className="menu-item flex w-full items-center gap-3 px-3 py-2 text-left"
            >
              <span className="flex min-w-0 flex-1 flex-col">
                <span lang={l.code} className="text-[0.95rem] leading-normal text-ink">
                  {l.endonym}
                </span>
                {l.code !== lang && (
                  <span className="text-[0.72rem] leading-normal text-ink-mute">{t.languages[l.code]}</span>
                )}
              </span>
              <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true" className={selected ? 'opacity-100' : 'opacity-0'}>
                <path d="M3 8.5 6.5 12 13 4.5" fill="none" stroke="currentColor" strokeWidth="1.8" />
              </svg>
            </button>
          );
        })}
      </div>
    </div>
  );
}
