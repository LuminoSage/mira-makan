// Hand-drawn style illustrations, inline SVG (never hotlinked). Colours come
// from the theme variables, so they work in light and dark mode.

interface ArtProps {
  className?: string;
}

const ink = 'var(--c-ink)';
const ink2 = 'var(--c-ink-2)';
const primary = 'var(--c-primary)';
const surface = 'var(--c-surface)';
const blush = 'var(--c-primary-soft)';
const sage = 'var(--c-sage-ink)';

/** Cabe, the little chili mascot. */
export function Cabe({ className, mood = 'senang' }: ArtProps & { mood?: 'senang' | 'ngantuk' }) {
  return (
    <svg viewBox="0 0 120 120" className={className} aria-hidden="true" focusable="false">
      <path
        d="M71 30c17 1 25 17 22 34-4 21-22 37-48 43-11 2-15-4-7-9 18-10 24-24 22-40-1-14 1-27 11-28z"
        fill={primary}
        stroke={ink}
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
      <path d="M61 31c4-6 15-8 22 0-6 5-16 5-22 0z" fill={sage} stroke={ink} strokeWidth="2.5" strokeLinejoin="round" />
      <path d="M72 27c0-8 4-13 11-15" fill="none" stroke={sage} strokeWidth="5" strokeLinecap="round" />
      <ellipse cx="66" cy="59" rx="5" ry="3.2" fill={blush} />
      <ellipse cx="89" cy="55" rx="5" ry="3.2" fill={blush} />
      {mood === 'senang' ? (
        <>
          <circle cx="71" cy="52" r="3.4" fill={ink} />
          <circle cx="83" cy="50" r="3.4" fill={ink} />
          <circle cx="72" cy="51" r="1" fill={surface} />
          <circle cx="84" cy="49" r="1" fill={surface} />
          <path d="M71 60c4 5 10 5 13-1" fill="none" stroke={ink} strokeWidth="2.5" strokeLinecap="round" />
        </>
      ) : (
        <>
          <path d="M67 52c2 2.5 6 2.5 8 0" fill="none" stroke={ink} strokeWidth="2.5" strokeLinecap="round" />
          <path d="M79 50c2 2.5 6 2.5 8 0" fill="none" stroke={ink} strokeWidth="2.5" strokeLinecap="round" />
          <ellipse cx="78" cy="61" rx="2.4" ry="3" fill="none" stroke={ink} strokeWidth="2.2" />
          <path d="M98 22h9l-9 10h9" fill="none" stroke={ink2} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M104 6h6l-6 7h6" fill="none" stroke={ink2} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </>
      )}
    </svg>
  );
}

/** A sad empty plate, for "nothing matches". */
export function PiringKosong({ className }: ArtProps) {
  return (
    <svg viewBox="0 0 160 120" className={className} aria-hidden="true" focusable="false">
      <ellipse cx="80" cy="104" rx="52" ry="7" fill={ink} opacity="0.08" />
      <circle cx="80" cy="60" r="44" fill={surface} stroke={ink2} strokeWidth="3" />
      <circle cx="80" cy="60" r="31" fill="none" stroke={ink2} strokeWidth="2" strokeDasharray="4 6" opacity="0.5" />
      <circle cx="69" cy="56" r="3.2" fill={ink} />
      <circle cx="91" cy="56" r="3.2" fill={ink} />
      <path d="M70 75c6-6 14-6 20 0" fill="none" stroke={ink} strokeWidth="2.8" strokeLinecap="round" />
      <path d="M100 47c2 4 2 7-1 9-3-2-3-5 1-9z" fill="var(--c-focus)" opacity="0.55" />
      <ellipse cx="62" cy="64" rx="4.5" ry="2.6" fill={blush} />
      <ellipse cx="98" cy="64" rx="4.5" ry="2.6" fill={blush} />
      <path d="M22 30v22M17 30v12c0 5 10 5 10 0V30M22 52v40" fill="none" stroke={ink2} strokeWidth="3" strokeLinecap="round" />
      <ellipse cx="139" cy="38" rx="7" ry="10" fill="none" stroke={ink2} strokeWidth="3" />
      <path d="M139 48v44" fill="none" stroke={ink2} strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

/** A happy coffee cup, for the empty wishlist. */
export function CangkirSenang({ className }: ArtProps) {
  return (
    <svg viewBox="0 0 160 140" className={className} aria-hidden="true" focusable="false">
      <ellipse cx="80" cy="120" rx="54" ry="10" fill="var(--c-surface-3)" stroke={ink2} strokeWidth="2.5" />
      <path
        d="M40 58h80l-8 46c-2 8-7 11-14 11H62c-7 0-12-3-14-11z"
        fill={primary}
        stroke={ink}
        strokeWidth="2.8"
        strokeLinejoin="round"
      />
      <path d="M119 70c22 1 22 31-4 29" fill="none" stroke={ink} strokeWidth="2.8" strokeLinecap="round" />
      <path d="M118 74c14 2 14 18-2 18" fill="none" stroke={primary} strokeWidth="5" strokeLinecap="round" />
      <path d="M63 81c3-5 8-5 11 0M86 81c3-5 8-5 11 0" fill="none" stroke={surface} strokeWidth="2.8" strokeLinecap="round" />
      <path d="M71 92c6 6 13 6 18 0" fill="none" stroke={surface} strokeWidth="2.8" strokeLinecap="round" />
      <ellipse cx="60" cy="90" rx="5" ry="3" fill={blush} opacity="0.9" />
      <ellipse cx="100" cy="90" rx="5" ry="3" fill={blush} opacity="0.9" />
      <path
        d="M66 46c-7-7 0-13-2-20M82 44c-7-8 1-14-1-22M98 46c-7-7 0-13-2-20"
        fill="none"
        stroke={ink2}
        strokeWidth="3"
        strokeLinecap="round"
        opacity="0.55"
      />
    </svg>
  );
}

/** A sleepy chili, for "no results" and quiet states. */
export function CabeNgantuk({ className }: ArtProps) {
  return <Cabe className={className} mood="ngantuk" />;
}
