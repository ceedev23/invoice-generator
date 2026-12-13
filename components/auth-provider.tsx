'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import type { User } from '@supabase/supabase-js';
import { getSupabase } from '@/lib/supabase/client';
import { migrateLocalDataToSupabase } from '@/lib/supabase/reconcile';
import { handleAuthSignedOut } from '@/lib/clear-local-data';

interface AuthContextValue {
  user: User | null;
  loading: boolean;
  isConfigured: boolean;
  signIn: (email: string, password: string) => Promise<string | null>;
  signUp: (email: string, password: string) => Promise<string | null>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function isSupabaseConfigured(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  );
}

type AuthApiSession = {
  access_token: string;
  refresh_token: string;
  expires_at?: number;
};

type AuthApiResponse = {
  error?: string;
  message?: string | null;
  user?: { id: string; email?: string | null } | null;
  session?: AuthApiSession | null;
};

async function postAuth(
  path: '/api/auth/signin' | '/api/auth/signup',
  email: string,
  password: string
): Promise<{ ok: boolean; data: AuthApiResponse; status: number }> {
  const res = await fetch(path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
    cache: 'no-store',
  });

  let data: AuthApiResponse = {};
  try {
    data = (await res.json()) as AuthApiResponse;
  } catch {
    data = { error: 'Unexpected server response.' };
  }

  return { ok: res.ok, data, status: res.status };
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const isConfigured = isSupabaseConfigured();

  useEffect(() => {
    if (!isConfigured) {
      setLoading(false);
      return;
    }

    const supabase = getSupabase();

    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null);
    }).catch(() => {
      setUser(null);
    }).finally(() => setLoading(false));

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'SIGNED_OUT') {
        handleAuthSignedOut();
      }
      setUser(session?.user ?? null);
    });

    return () => subscription.unsubscribe();
  }, [isConfigured]);

  const signIn = useCallback(async (email: string, password: string) => {
    const { ok, data, status } = await postAuth('/api/auth/signin', email, password);
    if (!ok || !data.session) {
      if (status === 429) {
        return data.error || 'Too many sign-in attempts. Please wait and try again.';
      }
      return data.error || 'Invalid email or password.';
    }

    const supabase = getSupabase();
    const { data: sessionData, error } = await supabase.auth.setSession({
      access_token: data.session.access_token,
      refresh_token: data.session.refresh_token,
    });
    if (error) return error.message;

    const userId = sessionData.user?.id ?? data.user?.id;
    if (userId) {
      try {
        await migrateLocalDataToSupabase(userId);
      } catch (err) {
        console.error('Failed to migrate local data:', err);
      }
    }
    return null;
  }, []);

  const signUp = useCallback(async (email: string, password: string) => {
    const { ok, data, status } = await postAuth('/api/auth/signup', email, password);
    if (!ok) {
      if (status === 429) {
        return data.error || 'Too many sign-up attempts. Please wait and try again.';
      }
      return data.error || 'Could not create account. Please try again.';
    }

    if (!data.session) {
      return data.message || 'Check your email to confirm your account before signing in.';
    }

    const supabase = getSupabase();
    const { data: sessionData, error } = await supabase.auth.setSession({
      access_token: data.session.access_token,
      refresh_token: data.session.refresh_token,
    });
    if (error) return error.message;

    const userId = sessionData.user?.id ?? data.user?.id;
    if (userId) {
      try {
        await migrateLocalDataToSupabase(userId);
      } catch (err) {
        console.error('Failed to migrate local data:', err);
      }
    }
    return null;
  }, []);

  const signOut = useCallback(async () => {
    const supabase = getSupabase();
    await supabase.auth.signOut();
  }, []);

  const value = useMemo(
    () => ({ user, loading, isConfigured, signIn, signUp, signOut }),
    [user, loading, isConfigured, signIn, signUp, signOut]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
