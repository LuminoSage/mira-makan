// Bottom tabs on phones (translucent, clears the home indicator), a side rail
// in split view. The Tersimpan badge is the motion-free save confirmation.

import { Bookmark, Compass, House, Map as MapIcon } from 'lucide-react';
import type { ComponentType } from 'react';
import { NavLink, useLocation } from 'react-router';
import { usePrefersReducedMotion } from '../hooks/useMediaQuery';
import { useT } from '../i18n';
import { useUi } from '../state/Ui';
import { Cabe } from './Illustrations';
import { LanguageButton } from './Language';

interface Item {
  to: string;
  label: string;
  icon: ComponentType<{ size?: number; 'aria-hidden'?: boolean; className?: string }>;
  end?: boolean;
}

function Badge({ count }: { count: number }) {
  const t = useT();
  if (count <= 0) return null;
  return (
    <span
      className="absolute -top-1 -right-2 inline-flex min-w-5 items-center justify-center rounded-full border-2 border-[var(--c-canvas)] bg-primary px-1 text-[11px] leading-4 font-bold text-on-primary"
      data-testid="tab-badge"
    >
      <span aria-hidden="true">{count > 9 ? '9+' : count}</span>
      <span className="sr-only">{t.nav.newSaved(count)}</span>
    </span>
  );
}

export function TabBar() {
  const t = useT();
  const { unseenSaved } = useUi();
  const reduced = usePrefersReducedMotion();
  const tabs: Item[] = [
    { to: '/', label: t.nav.beranda, icon: House, end: true },
    { to: '/jelajahi', label: t.nav.jelajahi, icon: Compass },
    { to: '/peta', label: t.nav.peta, icon: MapIcon },
    { to: '/tersimpan', label: t.nav.tersimpan, icon: Bookmark },
  ];
  return (
    <nav
      aria-label={t.nav.label}
      className="tabbar-glass fixed inset-x-0 bottom-0 z-50 border-t hairline pb-[env(safe-area-inset-bottom)]"
    >
      <ul className="mx-auto grid h-16 max-w-xl grid-cols-4 px-[max(0.5rem,env(safe-area-inset-left))]">
        {tabs.map(({ to, label, icon: Icon, end }) => (
          <li key={to} className="flex">
            <NavLink
              to={to}
              end={end}
              className={({ isActive }) =>
                `press flex flex-1 flex-col items-center justify-center gap-0.5 rounded-2xl text-xs font-semibold ${
                  isActive ? 'text-primary-ink' : 'text-ink-2 hover:text-ink'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <span className={`relative ${isActive && !reduced ? 'animate-tab-bounce' : ''}`}>
                    <Icon size={24} aria-hidden={true} />
                    {to === '/tersimpan' && <Badge count={unseenSaved} />}
                  </span>
                  {label}
                </>
              )}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}

export function SideNav() {
  const t = useT();
  const { unseenSaved } = useUi();
  const { pathname } = useLocation();
  const rail: Item[] = [
    { to: '/', label: t.nav.beranda, icon: House, end: true },
    { to: '/jelajahi', label: t.nav.jelajahiPeta, icon: Compass },
    { to: '/tersimpan', label: t.nav.tersimpan, icon: Bookmark },
  ];
  return (
    <nav
      aria-label={t.nav.label}
      className="fixed inset-y-0 left-0 z-50 flex w-[88px] flex-col items-center gap-2 border-r hairline bg-surface/80 py-5 backdrop-blur"
    >
      <Cabe className="mb-3 h-12 w-12" />
      <ul className="flex w-full flex-col gap-1 px-2">
        {rail.map(({ to, label, icon: Icon, end }) => (
          <li key={to}>
            <NavLink
              to={to}
              end={end}
              className={({ isActive }) =>
                `press flex min-h-16 flex-col items-center justify-center gap-1 rounded-2xl text-center text-xs font-semibold ${
                  isActive || (to === '/jelajahi' && pathname === '/peta')
                    ? 'bg-primary-soft text-primary-ink'
                    : 'text-ink-2 hover:bg-surface-2 hover:text-ink'
                }`
              }
            >
              <span className="relative">
                <Icon size={24} aria-hidden={true} />
                {to === '/tersimpan' && <Badge count={unseenSaved} />}
              </span>
              {label}
            </NavLink>
          </li>
        ))}
      </ul>
      <LanguageButton stacked className="mt-auto w-[72px]" />
    </nav>
  );
}
