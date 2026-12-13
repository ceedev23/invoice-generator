'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { createPortal } from 'react-dom';
import { House, Wallet, Clock, FileText, Menu, X } from 'lucide-react';
import { AuthButton } from '@/components/auth-button';
import { useAuth } from '@/components/auth-provider';

const apps = [
  {
    href: '/',
    label: 'Home',
    icon: House,
    match: (path: string) => path === '/',
  },
  {
    href: '/invoice',
    label: 'Invoices',
    icon: FileText,
    match: (path: string) => path.startsWith('/invoice'),
  },
  {
    href: '/tracker',
    label: 'Time tracker',
    icon: Clock,
    match: (path: string) => path.startsWith('/tracker'),
  },
  {
    href: '/agency',
    label: 'Agency pay',
    icon: Wallet,
    match: (path: string) => path === '/agency',
  },
] as const;

function InlineAppSwitcher() {
  const pathname = usePathname();

  return (
    <nav className="toplinks" aria-label="Switch app">
      {apps.map(({ href, label, icon: Icon, match }) => {
        const isActive = match(pathname);
        return (
          <Link
            key={href}
            aria-label={label}
            href={href}
            className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold transition-colors touch-manipulation ${
              isActive
                ? 'bg-white text-blue-600 shadow-sm'
                : 'text-gray-500 hover:text-gray-700 active:text-gray-800'
            }`}
            aria-current={isActive ? 'page' : undefined}
          >
            <Icon className="h-3.5 w-3.5 shrink-0" />
            <span className="hidden sm:inline">{label}</span>
          </Link>
        );
      })}
    </nav>
  );
}

function MobileAppMenu() {
  const pathname = usePathname();
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, [open]);

  const closeMenu = () => setOpen(false);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="flex items-center justify-center h-9 w-9 rounded-xl bg-gray-100/80 border border-gray-200/60 text-gray-700 transition-colors touch-manipulation hover:bg-gray-100 active:bg-gray-200"
        aria-label="Open menu"
        aria-expanded={open}
      >
        <Menu className="h-4.5 w-4.5" />
      </button>

      {open &&
        mounted &&
        createPortal(
          <div className="fixed inset-0 z-[90] lg:hidden" role="presentation">
            <button
              type="button"
              className="absolute inset-0 bg-slate-900/30 backdrop-blur-[2px]"
              onClick={closeMenu}
              aria-label="Close menu"
            />
            <div
              className="absolute top-0 right-0 h-full w-[min(280px,85vw)] bg-white shadow-2xl border-l border-gray-100 flex flex-col"
              role="dialog"
              aria-modal="true"
              aria-label="App menu"
            >
              <div className="flex items-center justify-between px-4 py-3 border-b border-gray-100 mobile-header-safe">
                <div className="min-w-0">
                  <p className="text-xs font-bold text-gray-800">Menu</p>
                  {user?.email && (
                    <p className="text-[10px] text-gray-500 truncate">
                      {user.email}
                    </p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={closeMenu}
                  className="flex items-center justify-center h-8 w-8 rounded-lg text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition-colors"
                  aria-label="Close menu"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <nav className="flex-1 py-2" aria-label="Switch app">
                {apps.map(({ href, label, icon: Icon, match }) => {
                  const isActive = match(pathname);
                  return (
                    <Link
                      key={href}
                      aria-label={label}
                      href={href}
                      onClick={closeMenu}
                      className={`flex items-center gap-3 px-4 py-3 text-sm font-semibold transition-colors touch-manipulation ${
                        isActive
                          ? 'bg-blue-50 text-blue-600'
                          : 'text-gray-700 hover:bg-gray-50 active:bg-gray-100'
                      }`}
                      aria-current={isActive ? 'page' : undefined}
                    >
                      <Icon className="h-4 w-4 shrink-0" />
                      <span>{label}</span>
                    </Link>
                  );
                })}
              </nav>

              <div className="border-t border-gray-100 py-1">
                <AuthButton variant="menu-item" onMenuAction={closeMenu} />
              </div>
            </div>
          </div>,
          document.body,
        )}
    </>
  );
}

export function AppSwitcher() {
  const { loading } = useAuth();

  return (
    <header className="workspace-nav no-print">
      <div>
        <Link href="/" className="wordmark" aria-label="Invoice Generator home">
          <span>
            <FileText size={22} />
          </span>
          Invoice Generator
        </Link>
        <div className="hidden lg:block">
          <InlineAppSwitcher />
        </div>
        <div className="hidden lg:flex justify-end">
          {!loading && <AuthButton />}
        </div>
        <div className="lg:hidden">
          <MobileAppMenu />
        </div>
      </div>
    </header>
  );
}
