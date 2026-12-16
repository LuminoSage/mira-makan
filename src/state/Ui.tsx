// Small cross-screen UI state: toasts, the "new in Tersimpan" badge and the
// last roulette result (kept when she switches tabs).

import { createContext, useCallback, useContext, useMemo, useRef, useState, type ReactNode } from 'react';

export interface Toast {
  id: number;
  message: string;
  tone: 'sukses' | 'info' | 'peringatan';
}

export interface RouletteState {
  /** The last suggestion, so the next spin can skip it. */
  previousId: string | null;
  result: { venueId: string; single: boolean } | { none: true } | null;
}

interface UiApi {
  toasts: Toast[];
  toast: (message: string, tone?: Toast['tone']) => void;
  dismissToast: (id: number) => void;
  unseenSaved: number;
  markSavedSeen: () => void;
  bumpUnseenSaved: () => void;
  roulette: RouletteState;
  setRoulette: (next: RouletteState) => void;
}

const UiContext = createContext<UiApi | null>(null);

export function UiProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [unseenSaved, setUnseenSaved] = useState(0);
  const [roulette, setRoulette] = useState<RouletteState>({ previousId: null, result: null });
  const nextId = useRef(1);

  const dismissToast = useCallback((id: number) => setToasts((list) => list.filter((t) => t.id !== id)), []);

  const toast = useCallback(
    (message: string, tone: Toast['tone'] = 'sukses') => {
      const id = nextId.current++;
      // Keep at most three on screen; the newest wins.
      setToasts((list) => [...list.slice(-2), { id, message, tone }]);
      window.setTimeout(() => dismissToast(id), 4000);
    },
    [dismissToast],
  );

  const api = useMemo<UiApi>(
    () => ({
      toasts,
      toast,
      dismissToast,
      unseenSaved,
      markSavedSeen: () => setUnseenSaved(0),
      bumpUnseenSaved: () => setUnseenSaved((n) => n + 1),
      roulette,
      setRoulette,
    }),
    [toasts, toast, dismissToast, unseenSaved, roulette],
  );
  return <UiContext.Provider value={api}>{children}</UiContext.Provider>;
}

export function useUi(): UiApi {
  const ctx = useContext(UiContext);
  if (!ctx) throw new Error('useUi dipakai di luar UiProvider');
  return ctx;
}
