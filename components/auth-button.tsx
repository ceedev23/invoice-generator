'use client';

import { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { LogIn, LogOut, X, Cloud } from 'lucide-react';
import { useAuth } from '@/components/auth-provider';

interface AuthButtonProps {
  variant?: 'button' | 'menu-item';
  onMenuAction?: () => void;
}

export function AuthButton({ variant = 'button', onMenuAction }: AuthButtonProps) {
  const { user, loading, isConfigured, signIn, signUp, signOut } = useAuth();
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!open || variant === 'menu-item') return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, [open, variant]);

  if (!isConfigured) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      if (mode === 'signin') {
        const err = await signIn(email, password);
        if (err) {
          setError(err);
        } else {
          setOpen(false);
          setEmail('');
          setPassword('');
          setConfirmPassword('');
          onMenuAction?.();
        }
      } else {
        if (password !== confirmPassword) {
          setError('Passwords do not match.');
          return;
        }
        const err = await signUp(email, password);
        if (err) {
          setError(err);
        } else {
          setOpen(false);
          setEmail('');
          setPassword('');
          setConfirmPassword('');
          onMenuAction?.();
        }
      }
    } catch {
      setError('Unable to connect. Check your connection and try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSignInClick = async () => {
    if (user) {
      await signOut();
      onMenuAction?.();
      return;
    }
    setOpen(true);
  };

  const handleOpenSignIn = () => {
    setOpen(true);
  };

  if (loading) {
    return (
      <div
        className={variant === 'menu-item' ? 'h-10 rounded-lg bg-gray-100 animate-pulse' : 'h-8 w-8 rounded-lg bg-gray-100 animate-pulse'}
        aria-hidden
      />
    );
  }

  if (variant === 'menu-item') {
    return (
      <>
        {user ? (
          <button
            type="button"
            onClick={handleSignInClick}
            className="flex w-full items-center gap-3 px-4 py-3 text-sm font-semibold text-red-600 transition-colors touch-manipulation hover:bg-red-50 active:bg-red-100"
          >
            <LogOut className="h-4 w-4 shrink-0" />
            <span>Sign out</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={handleOpenSignIn}
            className="flex w-full items-center gap-3 px-4 py-3 text-sm font-semibold text-gray-700 transition-colors touch-manipulation hover:bg-gray-50 active:bg-gray-100"
          >
            <Cloud className="h-4 w-4 shrink-0 text-blue-600" />
            <span>Sign in to sync</span>
          </button>
        )}
        {authDialog()}
      </>
    );
  }

  return (
    <>
      <button
        type="button"
        onClick={handleSignInClick}
        className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold transition-colors touch-manipulation bg-white text-gray-600 border border-gray-200/60 hover:text-blue-600 hover:border-blue-200"
        title={user ? 'Sign out' : 'Sign in to sync data'}
      >
        {user ? (
          <>
            <LogOut className="h-3.5 w-3.5 shrink-0" />
            <span className="hidden sm:inline max-w-[100px] truncate">
              {user.email?.split('@')[0]}
            </span>
          </>
        ) : (
          <>
            <Cloud className="h-3.5 w-3.5 shrink-0" />
            <span className="hidden sm:inline">Sync</span>
          </>
        )}
      </button>

      {authDialog()}
    </>
  );

  function authDialog() {
    if (!open || !mounted) return null;

    return createPortal(
      <div
        className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-xs"
        onClick={() => setOpen(false)}
        role="presentation"
      >
        <div
          className="bg-white rounded-2xl shadow-xl w-full max-w-sm max-h-[90dvh] overflow-y-auto border border-gray-100"
          onClick={(e) => e.stopPropagation()}
          role="dialog"
          aria-modal="true"
          aria-labelledby="auth-dialog-title"
        >
          <div className="flex items-center justify-between p-4 border-b border-gray-100">
            <div className="flex items-center gap-2">
              <LogIn className="h-4 w-4 text-blue-600" />
              <h2 id="auth-dialog-title" className="text-sm font-bold text-gray-800">
                {mode === 'signin' ? 'Sign in' : 'Create account'}
              </h2>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="p-1 rounded-lg text-gray-400 hover:text-gray-600 hover:bg-gray-100"
              aria-label="Close"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <form onSubmit={handleSubmit} className="p-4 space-y-3">
            <p className="text-xs text-gray-500">
              Signing in syncs local invoices and billable hours to your account. Agency timesheets stay in this browser.
            </p>

            <div>
              <label htmlFor="auth-email" className="block text-xs font-semibold text-gray-600 mb-1">
                Email
              </label>
              <input
                id="auth-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-400"
                placeholder="you@example.com"
              />
            </div>

            <div>
              <label htmlFor="auth-password" className="block text-xs font-semibold text-gray-600 mb-1">
                Password
              </label>
              <input
                id="auth-password"
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-400"
                placeholder="At least 6 characters"
              />
            </div>

            {mode === 'signup' && (
              <div>
                <label htmlFor="auth-confirm-password" className="block text-xs font-semibold text-gray-600 mb-1">
                  Confirm password
                </label>
                <input
                  id="auth-confirm-password"
                  type="password"
                  required
                  minLength={6}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-400"
                  placeholder="Re-enter your password"
                />
              </div>
            )}

            {error && (
              <p className="text-xs text-red-600 bg-red-50 px-3 py-2 rounded-lg">{error}</p>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-2.5 text-sm font-bold text-white bg-blue-600 rounded-xl hover:bg-blue-700 disabled:opacity-60 transition-colors"
            >
              {submitting ? 'Please wait…' : mode === 'signin' ? 'Sign in' : 'Create account'}
            </button>

            <p className="text-center text-xs text-gray-500">
              {mode === 'signin' ? (
                <>
                  No account?{' '}
                  <button
                    type="button"
                    onClick={() => { setMode('signup'); setError(null); setConfirmPassword(''); }}
                    className="text-blue-600 font-semibold hover:underline"
                  >
                    Sign up
                  </button>
                </>
              ) : (
                <>
                  Already have an account?{' '}
                  <button
                    type="button"
                    onClick={() => { setMode('signin'); setError(null); setConfirmPassword(''); }}
                    className="text-blue-600 font-semibold hover:underline"
                  >
                    Sign in
                  </button>
                </>
              )}
            </p>
          </form>
        </div>
      </div>,
      document.body
    );
  }
}
