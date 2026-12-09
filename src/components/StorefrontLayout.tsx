import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Menu, ShoppingBag, X } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { useTheme } from '../context/ThemeContext';
import type { AestheticId } from '../domain/types';
import { BrandLogo } from './BrandLogo';
import { CartDrawer } from './CartDrawer';

const MINI_DOORS: Array<{
  id: AestheticId;
  label: string;
  doorBg: string;
  frameColor: string;
  knobColor: string;
}> = [
  {
    id: 'y2k',
    label: 'Y2K',
    doorBg: 'linear-gradient(155deg, #ff79c1, #d40072)',
    frameColor: '#ffafd8',
    knobColor: '#ffffff',
  },
  {
    id: 'alternative',
    label: 'Alternative',
    doorBg: 'linear-gradient(155deg, #2d1f3a, #110c16)',
    frameColor: '#9b86b0',
    knobColor: '#c92a54',
  },
  {
    id: 'fairy',
    label: 'Fairy',
    doorBg: 'linear-gradient(155deg, #4b6142, #222b1e)',
    frameColor: '#9cb28a',
    knobColor: '#e8dec5',
  },
];

export function StorefrontLayout({ children }: { children: React.ReactNode }) {
  const { theme, switchTheme } = useTheme();
  const { totalCount, setDrawerOpen } = useCart();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const location = useLocation();

  const homeRoute = theme === 'y2k' ? '/y2k' : theme === 'alternative' ? '/alternative' : '/fairy';

  const navLinks = [
    { to: homeRoute, label: 'Home' },
    { to: '/shop', label: 'Shop' },
    { to: '/shop/outfit-bundle', label: 'Outfit Bundles' },
    { to: '/faq', label: 'FAQ' },
    { to: '/about', label: 'About' },
  ];

  return (
    <div
      data-theme={theme}
      className="font-theme-body flex min-h-screen flex-col transition-colors duration-200"
    >
      {/* Top Bar: Clean 3-zone storefront contract */}
      <header
        className="border-b"
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderColor: 'var(--border-subtle)',
        }}
      >
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-6 px-4 py-3.5 sm:px-6">
          {/* Zone 1: Aesthetic-specific SUBCULTURES wordmark */}
          <Link to={homeRoute} aria-label="SUBCULTURES Home" className="shrink-0">
            <BrandLogo variant={theme} />
          </Link>

          {/* Zone 2: 5 concise single-line text nav links */}
          <nav
            aria-label="Primary navigation"
            className="hidden items-center gap-7 text-sm font-medium md:flex"
          >
            {navLinks.map((link) => {
              const active = location.pathname === link.to;
              return (
                <Link
                  key={link.to}
                  to={link.to}
                  className="whitespace-nowrap shrink-0 transition-opacity hover:opacity-75"
                  style={{
                    color: active ? 'var(--accent)' : 'var(--text-primary)',
                    textDecoration: active ? 'underline' : 'none',
                    textUnderlineOffset: '6px',
                  }}
                >
                  {link.label}
                </Link>
              );
            })}
          </nav>

          {/* Zone 3: Primary action (Bag) + mobile menu toggle */}
          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label={`Open shopping bag, ${totalCount} item${totalCount === 1 ? '' : 's'}`}
              className="theme-btn-primary inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold whitespace-nowrap shrink-0 sm:text-sm"
            >
              <ShoppingBag className="h-4 w-4" aria-hidden="true" />
              <span>Bag</span>
              <span className="font-tabular">({totalCount})</span>
            </button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={mobileMenuOpen}
              className="flex h-10 w-10 items-center justify-center border md:hidden"
              style={{
                borderColor: 'var(--border-subtle)',
                borderRadius: 'var(--radius-btn)',
                color: 'var(--text-primary)',
              }}
            >
              {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {/* Mobile navigation drawer */}
        {mobileMenuOpen && (
          <nav
            aria-label="Mobile navigation"
            className="border-t px-4 py-3 md:hidden"
            style={{
              borderColor: 'var(--border-subtle)',
              backgroundColor: 'var(--bg-surface-alt)',
            }}
          >
            <div className="flex flex-col gap-1">
              {navLinks.map((link) => (
                <Link
                  key={link.to}
                  to={link.to}
                  onClick={() => setMobileMenuOpen(false)}
                  className="py-2 text-sm font-medium"
                  style={{ color: 'var(--text-primary)' }}
                >
                  {link.label}
                </Link>
              ))}
              <Link
                to="/retrieve-order"
                onClick={() => setMobileMenuOpen(false)}
                className="py-2 text-sm font-medium"
                style={{ color: 'var(--text-secondary)' }}
              >
                Retrieve Questionnaire
              </Link>
              <Link
                to="/contact"
                onClick={() => setMobileMenuOpen(false)}
                className="py-2 text-sm font-medium"
                style={{ color: 'var(--text-secondary)' }}
              >
                Contact
              </Link>
            </div>
          </nav>
        )}
      </header>

      {/* Subtle Miniature-Door Theme Switcher & "Go back outside" Strip */}
      <div
        className="border-b"
        style={{
          backgroundColor: 'var(--bg-surface-alt)',
          borderColor: 'var(--border-subtle)',
        }}
      >
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 py-2 text-xs sm:px-6">
          <div className="flex items-center gap-3">
            <span style={{ color: 'var(--text-muted)' }}>Change theme:</span>
            <div className="flex items-center gap-2" role="group" aria-label="Switch visual theme">
              {MINI_DOORS.map((door) => {
                const isSelected = theme === door.id;
                return (
                  <button
                    key={door.id}
                    type="button"
                    onClick={() => switchTheme(door.id)}
                    aria-pressed={isSelected}
                    aria-label={`Switch visual theme to ${door.label}`}
                    className="inline-flex items-center gap-1.5 px-2 py-1 transition-opacity hover:opacity-100 whitespace-nowrap shrink-0"
                    style={{
                      opacity: isSelected ? 1 : 0.72,
                      color: isSelected ? 'var(--text-primary)' : 'var(--text-secondary)',
                      fontWeight: isSelected ? 700 : 500,
                      borderBottom: isSelected ? '2px solid var(--accent)' : '2px solid transparent',
                    }}
                  >
                    {/* Miniature coded HTML/CSS door icon */}
                    <span
                      aria-hidden="true"
                      className="relative inline-block h-4 w-3 shrink-0"
                      style={{
                        background: door.doorBg,
                        border: `1px solid ${door.frameColor}`,
                        borderTopLeftRadius: door.id === 'fairy' ? '6px' : '1px',
                        borderTopRightRadius: door.id === 'fairy' ? '6px' : '1px',
                      }}
                    >
                      <span
                        className="absolute right-[2px] top-1/2 h-[2px] w-[2px] -translate-y-1/2 rounded-full"
                        style={{ backgroundColor: door.knobColor }}
                      />
                    </span>
                    <span>{door.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex items-center gap-4">
            <Link
              to="/retrieve-order"
              className="whitespace-nowrap hover:underline"
              style={{ color: 'var(--text-secondary)' }}
            >
              Find My Questionnaire
            </Link>
            <span aria-hidden="true" style={{ color: 'var(--border-strong)' }}>
              ·
            </span>
            <Link
              to="/"
              className="whitespace-nowrap hover:underline"
              style={{ color: 'var(--text-muted)' }}
            >
              Go back outside
            </Link>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <main className="flex-1">{children}</main>

      {/* Clean Footer */}
      <footer
        className="mt-16 border-t"
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderColor: 'var(--border-subtle)',
        }}
      >
        <div className="mx-auto grid max-w-6xl gap-8 px-4 py-12 sm:px-6 md:grid-cols-4">
          <div className="md:col-span-2">
            <BrandLogo variant={theme} compact />
            <p
              className="mt-3 max-w-md text-sm leading-relaxed"
              style={{ color: 'var(--text-secondary)' }}
            >
              Independent custom fashion bundle studio curating one-of-a-kind thrifted and vintage
              Y2K, Alternative, and Fairy clothing bundles around your exact sizes and style notes.
            </p>
            <p className="mt-3 text-xs" style={{ color: 'var(--text-muted)' }}>
              Free shipping · 21-day custom curation window · All curated bundles are final sale.
            </p>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
              Shop & Support
            </h3>
            <ul className="mt-3 space-y-2 text-sm">
              <li>
                <Link to="/shop" className="hover:underline">
                  All Bundles
                </Link>
              </li>
              <li>
                <Link to="/shop/outfit-bundle" className="hover:underline">
                  Outfit Bundles
                </Link>
              </li>
              <li>
                <Link to="/retrieve-order" className="hover:underline">
                  Order & Questionnaire Retrieval
                </Link>
              </li>
              <li>
                <Link to="/faq" className="hover:underline">
                  FAQ
                </Link>
              </li>
              <li>
                <Link to="/contact" className="hover:underline">
                  Contact
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
              Policies
            </h3>
            <ul className="mt-3 space-y-2 text-sm">
              <li>
                <Link to="/shipping-returns" className="hover:underline">
                  Shipping & Returns
                </Link>
              </li>
              <li>
                <Link to="/privacy" className="hover:underline">
                  Privacy & Image Retention
                </Link>
              </li>
              <li>
                <Link to="/terms" className="hover:underline">
                  Terms & Conditions
                </Link>
              </li>
              <li>
                <Link to="/" className="hover:underline">
                  Three-Door Entrance
                </Link>
              </li>
              <li>
                <Link
                  to="/admin"
                  className="text-xs hover:underline"
                  style={{ color: 'var(--text-muted)' }}
                >
                  Owner Dashboard
                </Link>
              </li>
            </ul>
          </div>
        </div>
        <div
          className="border-t px-4 py-4 text-center text-xs sm:px-6"
          style={{ borderColor: 'var(--border-subtle)', color: 'var(--text-muted)' }}
        >
          © {new Date().getFullYear()} SUBCULTURES · SubculturesStyleStudio · subculturesarcadia@gmail.com
        </div>
      </footer>

      <CartDrawer />
    </div>
  );
}
