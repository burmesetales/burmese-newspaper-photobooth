import { useId, type ReactNode } from 'react';

interface Option<T> {
  value: T;
  label: ReactNode;
  disabled?: boolean;
  title?: string;
  lang?: string;
}

/** Segmented control (an ARIA radio group) with a sliding ink indicator. */
export function Segmented<T extends string | number>({
  label,
  value,
  options,
  onChange,
  className = '',
  size = 'md',
}: {
  label: string;
  value: T;
  options: Option<T>[];
  onChange: (v: T) => void;
  className?: string;
  size?: 'sm' | 'md';
}) {
  const index = Math.max(0, options.findIndex((o) => o.value === value));
  const onKey = (e: React.KeyboardEvent) => {
    const dir = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0;
    if (!dir) return;
    e.preventDefault();
    for (let k = 1; k <= options.length; k++) {
      const o = options[(index + dir * k + options.length) % options.length];
      if (!o.disabled) {
        onChange(o.value);
        const group = e.currentTarget as HTMLElement;
        requestAnimationFrame(() => group.querySelector<HTMLElement>('[aria-checked="true"]')?.focus());
        return;
      }
    }
  };
  return (
    <div
      role="radiogroup"
      aria-label={label}
      onKeyDown={onKey}
      className={`seg seg-${size} relative grid ${className}`}
      style={{ gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))`, ['--i' as string]: index, ['--n' as string]: options.length }}
    >
      <span aria-hidden="true" className="seg-thumb" />
      {options.map((o) => {
        const checked = o.value === value;
        return (
          <button
            key={String(o.value)}
            type="button"
            role="radio"
            aria-checked={checked}
            tabIndex={checked ? 0 : -1}
            disabled={o.disabled}
            title={o.title}
            lang={o.lang}
            onClick={() => onChange(o.value)}
            className="seg-item relative z-10"
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}

/** On/off tick box with a visible label. */
export function Checkbox({ checked, onChange, label, hint }: { checked: boolean; onChange: (v: boolean) => void; label: string; hint?: string }) {
  const id = useId();
  return (
    <div className="flex items-start justify-between gap-3">
      <span className="flex min-w-0 flex-col">
        <label htmlFor={id} className="ui-label cursor-pointer">
          {label}
        </label>
        {hint && <span className="ui-hint">{hint}</span>}
      </span>
      <button
        id={id}
        type="button"
        role="checkbox"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className="tickbox shrink-0"
      >
        <svg viewBox="0 0 20 20" aria-hidden="true" focusable="false">
          <path d="M4.5 10.5 8.5 14.5 15.5 5.5" pathLength={1} />
        </svg>
      </button>
    </div>
  );
}

/** Small uppercase-free group heading used across panels. */
export function GroupLabel({ children, id }: { children: ReactNode; id?: string }) {
  return (
    <p id={id} className="ui-group-label">
      {children}
    </p>
  );
}
