import { CheckCircle2, Info, TriangleAlert, X } from 'lucide-react';
import { useT } from '../i18n';
import { useUi } from '../state/Ui';

const ICON = { sukses: CheckCircle2, info: Info, peringatan: TriangleAlert } as const;

export function Toaster() {
  const t = useT();
  const { toasts, dismissToast } = useUi();
  return (
    <div
      role="status"
      aria-live="polite"
      className="pointer-events-none fixed inset-x-0 top-[calc(env(safe-area-inset-top)+0.75rem)] z-[70] flex flex-col items-center gap-2 px-4"
    >
      {toasts.map((item) => {
        const Icon = ICON[item.tone];
        return (
          <div
            key={item.id}
            className="pointer-events-auto flex max-w-md animate-slide-up items-center gap-2 rounded-full border hairline bg-surface py-1.5 pr-1.5 pl-4 text-[15px] font-medium text-ink shadow-float"
          >
            <Icon
              size={18}
              aria-hidden="true"
              className={item.tone === 'sukses' ? 'text-sage-ink' : item.tone === 'peringatan' ? 'text-danger' : 'text-ink-2'}
            />
            <span className="py-1.5">{item.message}</span>
            <button
              type="button"
              onClick={() => dismissToast(item.id)}
              className="inline-flex h-11 w-11 items-center justify-center rounded-full text-ink-2 hover:bg-surface-2"
              aria-label={t.common.closeNotice}
            >
              <X size={16} aria-hidden="true" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
