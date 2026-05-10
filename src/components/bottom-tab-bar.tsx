'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';

interface TabConfig {
  value: string;
  label: string;
  href: string;
  disabled?: boolean;
}

const TABS: TabConfig[] = [
  { value: 'feed', label: 'Feed', href: '/' },
  { value: 'compare', label: 'Compare', href: '/compare', disabled: true },
  { value: 'insights', label: 'Insights', href: '/insights' },
  { value: 'profile', label: 'Profile', href: '/profile' },
];

export function BottomTabBar() {
  const pathname = usePathname();

  // Determine current tab
  let currentTab = 'feed';
  if (pathname === '/') {
    currentTab = 'feed';
  } else if (pathname.startsWith('/compare')) {
    currentTab = 'compare';
  } else if (pathname.startsWith('/insights')) {
    currentTab = 'insights';
  } else if (pathname.startsWith('/profile')) {
    currentTab = 'profile';
  }

  return (
    <div className="fixed bottom-0 left-0 right-0 bg-white border-t">
      <Tabs value={currentTab} className="w-full">
        <TabsList className="w-full rounded-none border-0 gap-0 bg-white h-auto p-0">
          {TABS.map((tab) => (
            <TabsTrigger
              key={tab.value}
              value={tab.value}
              asChild
              disabled={tab.disabled}
              className={`flex-1 rounded-none border-0 py-3 ${
                tab.disabled ? 'cursor-not-allowed opacity-50' : ''
              }`}
            >
              <Link
                href={tab.disabled ? '#' : tab.href}
                onClick={(e) => {
                  if (tab.disabled) {
                    e.preventDefault();
                  }
                }}
                className="w-full text-center"
              >
                {tab.label}
              </Link>
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>
    </div>
  );
}
