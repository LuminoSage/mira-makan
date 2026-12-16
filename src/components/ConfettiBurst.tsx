// A tiny confetti pop. Never rendered with reduced motion — the toast and the
// tab badge are the confirmation then (spec §5.1, acceptance §8.12).

import { useEffect, useState, type CSSProperties } from 'react';
import { usePrefersReducedMotion } from '../hooks/useMediaQuery';

const COLORS = ['var(--c-primary)', 'var(--c-sage-ink)', 'var(--c-star)', '#f29c82', 'var(--c-primary-soft)'];

interface Piece {
  id: string;
  style: CSSProperties;
}

export function ConfettiBurst({ burst }: { burst: number }) {
  const reduced = usePrefersReducedMotion();
  const [pieces, setPieces] = useState<Piece[]>([]);

  useEffect(() => {
    if (!burst || reduced) return;
    const count = 14;
    setPieces(
      Array.from({ length: count }, (_, i) => {
        const angle = (i / count) * Math.PI * 2 + Math.random() * 0.4;
        const distance = 30 + Math.random() * 32;
        return {
          id: `${burst}-${i}`,
          style: {
            '--dx': `${Math.cos(angle) * distance}px`,
            '--dy': `${Math.sin(angle) * distance - 12}px`,
            '--rot': `${Math.round(Math.random() * 540 - 270)}deg`,
            background: COLORS[i % COLORS.length],
            borderRadius: i % 3 === 0 ? '9999px' : '3px',
          } as CSSProperties,
        };
      }),
    );
  }, [burst, reduced]);

  // The clock starts once the pieces are on screen, so a slow render can never
  // clear a burst before it has appeared.
  useEffect(() => {
    if (pieces.length === 0) return;
    const timer = window.setTimeout(() => setPieces([]), 800);
    return () => window.clearTimeout(timer);
  }, [pieces]);

  if (reduced || pieces.length === 0) return null;
  return (
    <span aria-hidden="true" className="pointer-events-none absolute inset-0" data-testid="confetti">
      {pieces.map((p) => (
        <span key={p.id} className="confetti-piece" style={p.style} />
      ))}
    </span>
  );
}
