import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';

interface AdminAuthContextValue {
  token: string | null;
  loading: boolean;
  needsBootstrap: boolean;
  envPasswordConfigured: boolean;
  refreshStatus: () => Promise<void>;
  claimPassword: (password: string) => Promise<{ ok: boolean; error?: string }>;
  login: (password: string) => Promise<{ ok: boolean; error?: string }>;
  logout: () => void;
  authFetch: (input: string, init?: RequestInit) => Promise<Response>;
}

const AdminAuthContext = createContext<AdminAuthContextValue | null>(null);

export function AdminAuthProvider({ children }: { children: React.ReactNode }) {
  // Token kept strictly in React memory (never localStorage or sessionStorage)
  const [token, setToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [needsBootstrap, setNeedsBootstrap] = useState(false);
  const [envPasswordConfigured, setEnvPasswordConfigured] = useState(false);

  const refreshStatus = useCallback(async () => {
    setLoading(true);
    try {
      const resp = await fetch('/api/admin/auth/status', {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      if (resp.ok) {
        const data = (await resp.json()) as {
          authenticated: boolean;
          needsBootstrap: boolean;
          envPasswordConfigured: boolean;
        };
        setNeedsBootstrap(data.needsBootstrap);
        setEnvPasswordConfigured(data.envPasswordConfigured);
        if (!data.authenticated && token) {
          setToken(null);
        }
      }
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    void refreshStatus();
  }, [refreshStatus]);

  const claimPassword = useCallback(async (password: string) => {
    const resp = await fetch('/api/admin/bootstrap', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password }),
    });
    const data = (await resp.json()) as { ok?: boolean; token?: string; error?: string };
    if (!resp.ok || !data.token) {
      return { ok: false, error: data.error || 'Could not claim owner password.' };
    }
    setToken(data.token);
    setNeedsBootstrap(false);
    return { ok: true };
  }, []);

  const login = useCallback(async (password: string) => {
    const resp = await fetch('/api/admin/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password }),
    });
    const data = (await resp.json()) as { ok?: boolean; token?: string; error?: string };
    if (!resp.ok || !data.token) {
      return { ok: false, error: data.error || 'Sign-in failed.' };
    }
    setToken(data.token);
    return { ok: true };
  }, []);

  const logout = useCallback(() => {
    setToken(null);
  }, []);

  const authFetch = useCallback(
    async (input: string, init: RequestInit = {}) => {
      const headers = new Headers(init.headers);
      if (token) {
        headers.set('Authorization', `Bearer ${token}`);
      }
      const resp = await fetch(input, { ...init, headers });
      if (resp.status === 401) {
        setToken(null);
      }
      return resp;
    },
    [token],
  );

  return (
    <AdminAuthContext.Provider
      value={{
        token,
        loading,
        needsBootstrap,
        envPasswordConfigured,
        refreshStatus,
        claimPassword,
        login,
        logout,
        authFetch,
      }}
    >
      {children}
    </AdminAuthContext.Provider>
  );
}

export function useAdminAuth() {
  const ctx = useContext(AdminAuthContext);
  if (!ctx) throw new Error('useAdminAuth must be used inside AdminAuthProvider');
  return ctx;
}
