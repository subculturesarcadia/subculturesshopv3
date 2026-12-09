import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import type { CartItem } from '../domain/types';

interface CartContextValue {
  items: CartItem[];
  drawerOpen: boolean;
  setDrawerOpen: (open: boolean) => void;
  addItem: (item: Omit<CartItem, 'cartItemId'>) => void;
  updateQuantity: (cartItemId: string, delta: number) => void;
  removeItem: (cartItemId: string) => void;
  clearCart: () => void;
  totalCount: number;
  subtotalCents: number;
}

const CART_STORAGE_KEY = 'subcultures_cart_v2';
const CartContext = createContext<CartContextValue | null>(null);

function loadCart(): CartItem[] {
  try {
    const raw = window.localStorage.getItem(CART_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CartItem[]>(() => loadCart());
  const [drawerOpen, setDrawerOpen] = useState(false);

  useEffect(() => {
    try {
      window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(items));
    } catch {
      // Ignore storage errors
    }
  }, [items]);

  const addItem = useCallback((incoming: Omit<CartItem, 'cartItemId'>) => {
    setItems((prev) => {
      const blendKey = [...incoming.styleBlend].sort().join(',');
      const matchIdx = prev.findIndex(
        (existing) =>
          existing.productId === incoming.productId &&
          existing.optionId === incoming.optionId &&
          existing.primaryAesthetic === incoming.primaryAesthetic &&
          [...existing.styleBlend].sort().join(',') === blendKey,
      );
      if (matchIdx >= 0) {
        const updated = [...prev];
        updated[matchIdx] = {
          ...updated[matchIdx],
          quantity: Math.min(5, updated[matchIdx].quantity + incoming.quantity),
        };
        return updated;
      }
      return [
        ...prev,
        {
          ...incoming,
          cartItemId: `${incoming.productId}-${incoming.optionId}-${incoming.primaryAesthetic}-${Date.now()}`,
        },
      ];
    });
    setDrawerOpen(true);
  }, []);

  const updateQuantity = useCallback((cartItemId: string, delta: number) => {
    setItems((prev) =>
      prev
        .map((it) =>
          it.cartItemId === cartItemId
            ? { ...it, quantity: Math.min(5, Math.max(0, it.quantity + delta)) }
            : it,
        )
        .filter((it) => it.quantity > 0),
    );
  }, []);

  const removeItem = useCallback((cartItemId: string) => {
    setItems((prev) => prev.filter((it) => it.cartItemId !== cartItemId));
  }, []);

  const clearCart = useCallback(() => {
    setItems([]);
  }, []);

  const totalCount = items.reduce((sum, it) => sum + it.quantity, 0);
  const subtotalCents = items.reduce((sum, it) => sum + it.priceCents * it.quantity, 0);

  return (
    <CartContext.Provider
      value={{
        items,
        drawerOpen,
        setDrawerOpen,
        addItem,
        updateQuantity,
        removeItem,
        clearCart,
        totalCount,
        subtotalCents,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used inside CartProvider');
  return ctx;
}
