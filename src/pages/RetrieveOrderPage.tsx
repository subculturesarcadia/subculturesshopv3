import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { KeyRound } from 'lucide-react';

export function RetrieveOrderPage() {
  const navigate = useNavigate();
  const [orderNumber, setOrderNumber] = useState('');
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleRecover = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const resp = await fetch('/api/orders/recover', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ orderNumber, email }),
      });
      const data = (await resp.json()) as {
        ok?: boolean;
        token?: string;
        error?: string;
      };
      if (!resp.ok || !data.token) {
        setError(data.error || 'Could not verify your order.');
        return;
      }
      navigate(`/order-questionnaire/${data.token}`);
    } catch {
      setError('Connection error while verifying your order. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-xl px-4 py-12 sm:px-6">
      <p className="text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--accent)' }}>
        Order &amp; Questionnaire Retrieval
      </p>
      <h1 className="font-theme-display mt-2 text-3xl font-bold">Find Your Questionnaire</h1>
      <p className="mt-2.5 text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
        Enter your order number from your confirmation email along with your purchaser email. We
        will verify access and return you straight to your saved stage (Part 1, Part 2, or Summary)
        without losing any answers.
      </p>

      <form onSubmit={handleRecover} className="theme-card mt-7 space-y-4 p-6">
        <div>
          <label htmlFor="rec-order" className="block text-xs font-semibold">
            Order Number *
          </label>
          <input
            id="rec-order"
            required
            placeholder="e.g. SUB-1001"
            value={orderNumber}
            onChange={(e) => setOrderNumber(e.target.value)}
            className="font-tabular mt-1.5 w-full border px-3 py-2.5 text-sm uppercase"
            style={{
              backgroundColor: 'var(--bg-surface-alt)',
              borderColor: 'var(--border-subtle)',
              borderRadius: 'var(--radius-btn)',
            }}
          />
        </div>

        <div>
          <label htmlFor="rec-email" className="block text-xs font-semibold">
            Purchaser Email Address *
          </label>
          <input
            id="rec-email"
            type="email"
            required
            placeholder="you@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="mt-1.5 w-full border px-3 py-2.5 text-sm"
            style={{
              backgroundColor: 'var(--bg-surface-alt)',
              borderColor: 'var(--border-subtle)',
              borderRadius: 'var(--radius-btn)',
            }}
          />
        </div>

        {error && (
          <p
            role="alert"
            className="border border-red-500/70 bg-red-500/10 px-3.5 py-2.5 text-xs text-red-400"
            style={{ borderRadius: 'var(--radius-btn)' }}
          >
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={loading}
          className="theme-btn-primary flex w-full items-center justify-center gap-2 py-3 text-sm font-semibold disabled:opacity-60"
        >
          <KeyRound className="h-4 w-4" aria-hidden="true" />
          <span>{loading ? 'Verifying...' : 'Resume My Questionnaire'}</span>
        </button>
      </form>
    </div>
  );
}
