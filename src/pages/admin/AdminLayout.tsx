import React, { useState } from 'react';
import { Link, NavLink, Outlet } from 'react-router-dom';
import { Archive, ClipboardList, LayoutDashboard, Lock, LogOut, ShoppingBasket, Store } from 'lucide-react';
import { useAdminAuth } from '../../context/AdminAuthContext';

const ADMIN_NAV = [
  { to: '/admin', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/admin/orders', label: 'Orders', icon: ClipboardList, end: false },
  { to: '/admin/shop', label: 'Shop', icon: ShoppingBasket, end: false },
  { to: '/admin/archive', label: 'Archive', icon: Archive, end: false },
];

export function AdminLayout() {
  const { token, loading, needsBootstrap, envPasswordConfigured, claimPassword, login, logout } =
    useAdminAuth();
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    if (needsBootstrap && password !== confirmPassword) {
      setAuthError('Passwords do not match.');
      return;
    }
    setSubmitting(true);
    try {
      const result = needsBootstrap ? await claimPassword(password) : await login(password);
      if (!result.ok) {
        setAuthError(result.error || 'Authentication failed.');
      } else {
        setPassword('');
        setConfirmPassword('');
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#0F1115] text-sm text-slate-300">
        Verifying owner session...
      </div>
    );
  }

  if (!token) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#0F1115] px-4 py-12 text-slate-100">
        <div className="w-full max-w-md rounded-lg border border-slate-800 bg-[#161920] p-7">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
            <Lock className="h-3.5 w-3.5" aria-hidden="true" />
            <span>SUBCULTURES Private Owner Dashboard</span>
          </div>
          <h1 className="mt-2 text-2xl font-bold text-white">
            {needsBootstrap ? 'Claim Owner Password' : 'Owner Sign In'}
          </h1>
          <p className="mt-2 text-xs leading-relaxed text-slate-400">
            {needsBootstrap
              ? 'First-run setup: set a private owner password (at least 8 characters) to lock and protect your admin dashboard, customer questionnaires, and private uploads.'
              : envPasswordConfigured
                ? 'Enter the owner password configured in your server environment.'
                : 'Enter your private owner password to access orders, questionnaires, and Shop mode.'}
          </p>

          <form onSubmit={handleAuthSubmit} className="mt-6 space-y-4">
            <div>
              <label htmlFor="admin-pw" className="block text-xs font-semibold text-slate-200">
                {needsBootstrap ? 'Choose Owner Password *' : 'Owner Password *'}
              </label>
              <input
                id="admin-pw"
                type="password"
                required
                minLength={needsBootstrap ? 8 : 1}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="mt-1.5 w-full rounded-md border border-slate-700 bg-[#0F1115] px-3.5 py-2.5 text-sm text-white focus:border-slate-400 focus:outline-none"
              />
            </div>

            {needsBootstrap && (
              <div>
                <label htmlFor="admin-pw-confirm" className="block text-xs font-semibold text-slate-200">
                  Confirm Owner Password *
                </label>
                <input
                  id="admin-pw-confirm"
                  type="password"
                  required
                  minLength={8}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="mt-1.5 w-full rounded-md border border-slate-700 bg-[#0F1115] px-3.5 py-2.5 text-sm text-white focus:border-slate-400 focus:outline-none"
                />
              </div>
            )}

            {authError && (
              <p
                role="alert"
                className="rounded-md border border-red-500/50 bg-red-500/10 px-3 py-2 text-xs text-red-300"
              >
                {authError}
              </p>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-md bg-white py-2.5 text-sm font-semibold text-slate-950 transition-colors hover:bg-slate-200 disabled:opacity-60"
            >
              {submitting
                ? 'Working...'
                : needsBootstrap
                  ? 'Save Password & Enter Dashboard'
                  : 'Sign In to Dashboard'}
            </button>
          </form>

          <div className="mt-6 border-t border-slate-800 pt-4 text-center">
            <Link to="/" className="text-xs text-slate-400 hover:text-white hover:underline">
              Return to Public Storefront
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col bg-[#0F1115] text-slate-100 md:flex-row">
      {/* Desktop Sidebar */}
      <aside className="hidden w-60 shrink-0 flex-col justify-between border-r border-slate-800 bg-[#14171E] p-4 md:flex">
        <div>
          <div className="border-b border-slate-800 pb-4">
            <div className="text-sm font-bold tracking-[0.18em] text-white">SUBCULTURES</div>
            <div className="mt-1 text-xs text-slate-400">Private Owner Dashboard</div>
          </div>

          <nav aria-label="Admin navigation" className="mt-4 space-y-1">
            {ADMIN_NAV.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  className={({ isActive }) =>
                    `flex items-center gap-2.5 rounded-md px-3 py-2.5 text-sm font-medium transition-colors ${
                      isActive
                        ? 'bg-slate-800 text-white'
                        : 'text-slate-400 hover:bg-slate-800/50 hover:text-slate-100'
                    }`
                  }
                >
                  <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{item.label}</span>
                </NavLink>
              );
            })}
          </nav>
        </div>

        <div className="space-y-1 border-t border-slate-800 pt-4">
          <Link
            to="/shop"
            className="flex items-center gap-2 rounded-md px-3 py-2 text-xs font-medium text-slate-400 hover:bg-slate-800/50 hover:text-slate-100"
          >
            <Store className="h-4 w-4" aria-hidden="true" />
            <span>View Public Storefront</span>
          </Link>
          <button
            type="button"
            onClick={logout}
            className="flex w-full items-center gap-2 rounded-md px-3 py-2 text-xs font-medium text-slate-400 hover:bg-slate-800/50 hover:text-red-300"
          >
            <LogOut className="h-4 w-4" aria-hidden="true" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Mobile Top Header */}
      <header className="flex items-center justify-between border-b border-slate-800 bg-[#14171E] px-4 py-3 md:hidden">
        <div>
          <div className="text-xs font-bold tracking-[0.16em] text-white">SUBCULTURES ADMIN</div>
          <div className="text-[11px] text-slate-400">Private Owner Workspace</div>
        </div>
        <div className="flex items-center gap-2">
          <Link
            to="/shop"
            className="rounded border border-slate-700 px-2.5 py-1.5 text-xs text-slate-300"
          >
            Store
          </Link>
          <button
            type="button"
            onClick={logout}
            aria-label="Sign out of owner dashboard"
            className="rounded border border-slate-700 px-2.5 py-1.5 text-xs text-slate-300"
          >
            Sign Out
          </button>
        </div>
      </header>

      {/* Main Content Viewport */}
      <main className="flex-1 overflow-x-hidden px-4 pb-24 pt-5 sm:px-6 md:pb-10 lg:px-8">
        <Outlet />
      </main>

      {/* Mobile Bottom Navigation Bar (keeps Shop 1 tap away!) */}
      <nav
        aria-label="Mobile admin navigation"
        className="fixed bottom-0 left-0 right-0 z-40 grid grid-cols-4 border-t border-slate-800 bg-[#14171E] md:hidden"
      >
        {ADMIN_NAV.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                `flex flex-col items-center justify-center gap-1 py-2.5 text-[11px] font-medium ${
                  isActive ? 'text-white bg-slate-800/70' : 'text-slate-400'
                }`
              }
            >
              <Icon className="h-4 w-4" aria-hidden="true" />
              <span>{item.label}</span>
            </NavLink>
          );
        })}
      </nav>
    </div>
  );
}
