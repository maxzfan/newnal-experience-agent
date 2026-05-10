'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Home, Network, Bell, User, type LucideIcon } from 'lucide-react';

interface TabConfig {
  key: 'home' | 'graph' | 'notifications' | 'profile';
  label: string;
  href: string;
  icon: LucideIcon;
  disabled?: boolean;
  showDot?: boolean;
}

const TABS: TabConfig[] = [
  { key: 'home', label: 'Home', href: '/', icon: Home },
  { key: 'graph', label: 'Graph', href: '/insights', icon: Network },
  {
    key: 'notifications',
    label: 'Notifications',
    href: '#',
    icon: Bell,
    disabled: true,
    showDot: true,
  },
  { key: 'profile', label: 'Profile', href: '/profile', icon: User },
];

function activeKey(pathname: string): TabConfig['key'] {
  if (pathname.startsWith('/insights')) return 'graph';
  if (pathname.startsWith('/profile')) return 'profile';
  // Home tab covers everything else (including /experiences/*) so the
  // active highlight has a sensible fallback on detail/create pages.
  return 'home';
}

export function BottomTabBar() {
  const pathname = usePathname();
  const current = activeKey(pathname);

  return (
    <nav
      className="absolute bottom-0 left-0 right-0 z-30"
      style={{
        background: 'rgba(7, 5, 15, 0.85)',
        backdropFilter: 'blur(16px)',
        WebkitBackdropFilter: 'blur(16px)',
        borderTop: '1px solid var(--border-subtle)',
      }}
      aria-label="Primary"
    >
      <ul className="flex items-stretch justify-around px-2 pt-2 pb-3">
        {TABS.map((tab) => {
          const isActive = tab.key === current;
          const isDisabled = tab.disabled === true;
          return (
            <li key={tab.key} className="flex-1">
              <TabLink tab={tab} isActive={isActive} isDisabled={isDisabled} />
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

function TabLink({
  tab,
  isActive,
  isDisabled,
}: {
  tab: TabConfig;
  isActive: boolean;
  isDisabled: boolean;
}) {
  const Icon = tab.icon;
  const color = isActive
    ? 'var(--accent-amber)'
    : isDisabled
      ? 'var(--text-subtle)'
      : 'var(--text-muted)';

  const content = (
    <span
      className="relative flex flex-col items-center justify-center gap-1 py-1"
      style={{
        color,
        opacity: isDisabled ? 0.55 : 1,
        textShadow: isActive ? '0 0 12px rgba(245, 168, 107, 0.55)' : 'none',
        transition: 'color 150ms ease',
      }}
    >
      <span className="relative">
        <Icon size={22} strokeWidth={isActive ? 2 : 1.6} aria-hidden />
        {tab.showDot && (
          <span
            className="absolute rounded-full"
            style={{
              top: -2,
              right: -2,
              width: 7,
              height: 7,
              background: 'var(--accent-rose)',
              boxShadow: '0 0 6px var(--accent-rose)',
            }}
            aria-hidden
          />
        )}
      </span>
      <span className="text-[11px] font-medium tracking-wide">{tab.label}</span>
    </span>
  );

  if (isDisabled) {
    return (
      <span
        className="block w-full cursor-not-allowed select-none"
        aria-disabled="true"
      >
        {content}
      </span>
    );
  }

  return (
    <Link
      href={tab.href}
      className="block w-full"
      aria-current={isActive ? 'page' : undefined}
    >
      {content}
    </Link>
  );
}
