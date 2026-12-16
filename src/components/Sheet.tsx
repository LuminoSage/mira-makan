// Bottom sheet on phones, centred card on wider screens. Built on the native
// modal <dialog>: focus trapping, Esc and an inert background come for free.

import { X } from 'lucide-react';
import { useEffect, useRef, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { useT } from '../i18n';

let openCount = 0;

export function Sheet({
  onClose,
  labelledBy,
  children,
}: {
  onClose: () => void;
  labelledBy: string;
  children: ReactNode;
}) {
  const t = useT();
  const ref = useRef<HTMLDialogElement>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    const previouslyFocused = document.activeElement as HTMLElement | null;
    if (!dialog.open) dialog.showModal();
    openCount++;
    document.documentElement.classList.add('sheet-open');
    return () => {
      if (dialog.open) dialog.close();
      openCount--;
      if (openCount === 0) document.documentElement.classList.remove('sheet-open');
      previouslyFocused?.focus?.({ preventScroll: true });
    };
  }, []);

  return createPortal(
    <dialog
      ref={ref}
      aria-labelledby={labelledBy}
      className="sheet"
      onCancel={(e) => {
        e.preventDefault();
        onCloseRef.current();
      }}
      onClick={(e) => {
        // A click on the backdrop targets the <dialog> itself.
        if (e.target === e.currentTarget) onCloseRef.current();
      }}
    >
      <div className="sheet-scroll">
        <div className="sticky top-0 z-10 flex justify-center bg-surface/90 pt-2 pb-1 backdrop-blur-sm" aria-hidden="true">
          <span className="h-1.5 w-10 rounded-full bg-surface-3" />
        </div>
        <button
          type="button"
          onClick={() => onCloseRef.current()}
          className="press absolute top-3 right-3 z-20 inline-flex h-11 w-11 items-center justify-center rounded-full bg-surface-2 text-ink hover:bg-surface-3"
          aria-label={t.common.close}
        >
          <X size={20} aria-hidden="true" />
        </button>
        <div className="px-5 pt-2 pb-[calc(1.5rem+env(safe-area-inset-bottom))]">{children}</div>
      </div>
    </dialog>,
    document.body,
  );
}
