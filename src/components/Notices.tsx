// One-time notices: the iOS "add to home screen" hint and the honest
// "storage isn't available" warning (acceptance §8.6, §8.13).

import { HardDriveDownload, Share, X } from 'lucide-react';
import { useState } from 'react';
import { useT } from '../i18n';
import { isIOS, isStandalone } from '../lib/env';
import { usePrefs, useStorageStatus } from '../state/AppData';

export function InstallHint() {
  const t = useT();
  const { installHintDismissed, dismissInstallHint } = usePrefs();
  const [eligible] = useState(() => isIOS() && !isStandalone());
  if (!eligible || installHintDismissed) return null;
  return (
    <aside className="card flex items-start gap-3 p-4" aria-label={t.notices.installLabel} data-testid="install-hint">
      <span className="mt-0.5 inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-sage-soft text-sage-ink" aria-hidden="true">
        <Share size={20} />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-[15px] font-semibold text-ink">{t.notices.installTitle}</p>
        <p className="mt-0.5 text-[15px] text-ink-2">{t.notices.installBody}</p>
        <button
          type="button"
          onClick={dismissInstallHint}
          className="press mt-2 inline-flex min-h-11 items-center rounded-full bg-surface-2 px-4 text-[15px] font-semibold text-ink hover:bg-surface-3"
        >
          {t.notices.installOk}
        </button>
      </div>
    </aside>
  );
}

export function StorageNotice() {
  const t = useT();
  const { noticeVisible, dismissNotice } = useStorageStatus();
  if (!noticeVisible) return null;
  return (
    <div
      role="alert"
      className="fixed inset-x-3 top-[calc(env(safe-area-inset-top)+0.75rem)] z-[65] mx-auto flex max-w-lg items-start gap-3 rounded-2xl border border-danger/40 bg-surface p-3 pl-4 shadow-float"
      data-testid="storage-notice"
    >
      <HardDriveDownload size={20} className="mt-0.5 shrink-0 text-danger" aria-hidden="true" />
      <p className="flex-1 text-[15px] font-medium text-ink">{t.notices.storage}</p>
      <button
        type="button"
        onClick={dismissNotice}
        className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-ink-2 hover:bg-surface-2"
        aria-label={t.notices.closeWarning}
      >
        <X size={18} aria-hidden="true" />
      </button>
    </div>
  );
}
