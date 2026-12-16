import { LoaderCircle } from 'lucide-react';
import { useT } from '../i18n';

/** Shown in the parts of a screen that need the venue data while it arrives. */
export function DataLoading({ className = '' }: { className?: string }) {
  const t = useT();
  return (
    <div role="status" className={`flex items-center justify-center gap-2 py-8 text-[15px] text-ink-2 ${className}`}>
      <LoaderCircle size={20} className="animate-spin" aria-hidden="true" />
      {t.common.loadingData}
    </div>
  );
}
