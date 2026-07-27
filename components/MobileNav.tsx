'use client';

import { FileText, Settings, History, MoreHorizontal } from 'lucide-react';

export type MobileScreen = 'invoice' | 'settings' | 'drafts' | 'more';

interface MobileNavProps {
  active: MobileScreen;
  onChange: (screen: MobileScreen) => void;
  draftCount: number;
}

const tabs: { id: MobileScreen; label: string; icon: typeof FileText }[] = [
  { id: 'invoice', label: 'Invoice', icon: FileText },
  { id: 'settings', label: 'Style', icon: Settings },
  { id: 'drafts', label: 'Drafts', icon: History },
  { id: 'more', label: 'More', icon: MoreHorizontal },
];

export function MobileNav({ active, onChange, draftCount }: MobileNavProps) {
  return (
    <nav
      className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-white/95 backdrop-blur-md border-t border-gray-200/80 mobile-nav-safe"
      aria-label="Main navigation"
    >
      <div className="flex items-stretch justify-around max-w-lg mx-auto">
        {tabs.map(({ id, label, icon: Icon }) => {
          const isActive = active === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => onChange(id)}
              className={`flex-1 flex flex-col items-center justify-center gap-0.5 py-2 min-h-[56px] transition-colors touch-manipulation ${
                isActive ? 'text-blue-600' : 'text-gray-500 active:text-gray-700'
              }`}
              aria-current={isActive ? 'page' : undefined}
            >
              <span className="relative">
                <Icon className={`h-5 w-5 ${isActive ? 'stroke-[2.5]' : ''}`} />
                {id === 'drafts' && draftCount > 0 && (
                  <span className="absolute -top-1.5 -right-2 min-w-[16px] h-4 px-1 text-[9px] font-bold bg-blue-600 text-white rounded-full flex items-center justify-center">
                    {draftCount > 9 ? '9+' : draftCount}
                  </span>
                )}
              </span>
              <span className={`text-[10px] font-semibold ${isActive ? 'text-blue-600' : 'text-gray-500'}`}>
                {label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
