import type { CameraError } from '../../camera/useCamera';
import { useI18n } from '../../i18n';

export function CameraErrorPanel({ error, onRetry, onHome }: { error: CameraError; onRetry: () => void; onHome: () => void }) {
  const { t } = useI18n();
  const c = t.cameraError[error.kind];
  const canRetry = error.kind !== 'unsupported' && error.kind !== 'insecure';
  return (
    <div role="alert" className="panel-in mx-auto max-w-md bg-paper p-1 text-ink shadow-2xl">
      <div className="border border-ink px-5 py-5">
        <p className="kicker text-stamp">{t.cameraError.stopPress}</p>
        <p className="mt-1 font-display text-xl leading-[1.6] font-bold">{c.title}</p>
        {c.hint && <p className="mt-2 text-sm leading-normal text-ink-soft">{c.hint}</p>}
        {error.detail && error.kind === 'unknown' && <p className="mt-2 font-mono text-xs text-ink-mute">{error.detail}</p>}
        <div className="mt-4 flex flex-wrap gap-2">
          {canRetry && (
            <button type="button" className="ui-btn ui-btn-primary h-10 px-4" onClick={onRetry}>
              {t.cameraError.tryAgain}
            </button>
          )}
          <button type="button" className="ui-btn ui-btn-outline h-10 px-4" onClick={onHome}>
            {t.cameraError.backHome}
          </button>
        </div>
      </div>
    </div>
  );
}
