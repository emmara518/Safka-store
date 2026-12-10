import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { CartItem, SafkaProduct, SafkaProperty } from '../types/safka';

const CART_STORAGE_KEY = 'safka_storefront_cart_v1';

interface CartContextValue {
  items: CartItem[];
  totalCount: number;
  subtotal: number;
  drawerOpen: boolean;
  openDrawer: () => void;
  closeDrawer: () => void;
  addItem: (product: SafkaProduct, property: SafkaProperty, qty?: number) => void;
  updateQty: (productId: string, propertyId: string, qty: number) => void;
  removeItem: (productId: string, propertyId: string) => void;
  clearCart: () => void;
  lastAddedTick: number;
}

const CartContext = createContext<CartContextValue | null>(null);

function isValidCartItem(entry: unknown): entry is CartItem {
  if (!entry || typeof entry !== 'object') return false;
  const item = entry as Partial<CartItem>;
  return (
    typeof item.productId === 'string' &&
    item.productId.length > 0 &&
    typeof item.propertyId === 'string' &&
    typeof item.productName === 'string' &&
    typeof item.quantity === 'number' &&
    Number.isFinite(item.quantity) &&
    item.quantity >= 1 &&
    item.quantity <= 50 &&
    typeof item.unitPriceSnapshot === 'number' &&
    Number.isFinite(item.unitPriceSnapshot) &&
    item.unitPriceSnapshot >= 0
  );
}

function loadInitialCart(): CartItem[] {
  try {
    const raw = localStorage.getItem(CART_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(isValidCartItem).map((item) => ({
      ...item,
      quantity: Math.max(1, Math.min(50, Math.floor(item.quantity))),
      supplierPriceSnapshot: 0,
      commissionSnapshot: null,
    }));
  } catch {
    return [];
  }
}

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CartItem[]>(loadInitialCart);
  const [lastAddedTick, setLastAddedTick] = useState(0);
  const [drawerOpen, setDrawerOpen] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(items));
    } catch {
      // ignore storage quota errors
    }
  }, [items]);

  const openDrawer = useCallback(() => setDrawerOpen(true), []);
  const closeDrawer = useCallback(() => setDrawerOpen(false), []);

  const addItem = useCallback(
    (product: SafkaProduct, property: SafkaProperty, qty = 1) => {
      const safeQty = Math.max(1, Math.min(50, Math.floor(qty)));
      const suggestedPrice = product.pricing.suggestedPrice;
      if (suggestedPrice === null) return;

      setItems((prev) => {
        const idx = prev.findIndex(
          (i) => i.productId === product._id && i.propertyId === property._id
        );
        if (idx >= 0) {
          const next = [...prev];
          next[idx] = {
            ...next[idx],
            quantity: Math.min(50, next[idx].quantity + safeQty),
            supplierPriceSnapshot: 0,
            suggestedPriceSnapshot: suggestedPrice,
            commissionSnapshot: null,
            unitPriceSnapshot: suggestedPrice,
            pricingAvailable: true,
          };
          return next;
        }
        return [
          ...prev,
          {
            productId: product._id,
            propertyId: property._id,
            productName: product.name,
            propertyLabel: property.key ? `${property.key}: ${property.value}` : property.value,
            image: product.image,
            quantity: safeQty,
            supplierPriceSnapshot: 0,
            suggestedPriceSnapshot: suggestedPrice,
            commissionSnapshot: null,
            unitPriceSnapshot: suggestedPrice,
            pricingAvailable: true,
          },
        ];
      });
      setLastAddedTick((t) => t + 1);
    },
    []
  );

  const updateQty = useCallback((productId: string, propertyId: string, qty: number) => {
    if (qty <= 0) {
      setItems((prev) =>
        prev.filter((i) => !(i.productId === productId && i.propertyId === propertyId))
      );
      return;
    }
    const safeQty = Math.max(1, Math.min(50, Math.floor(qty)));
    setItems((prev) =>
      prev.map((i) =>
        i.productId === productId && i.propertyId === propertyId
          ? { ...i, quantity: safeQty }
          : i
      )
    );
  }, []);

  const removeItem = useCallback((productId: string, propertyId: string) => {
    setItems((prev) =>
      prev.filter((i) => !(i.productId === productId && i.propertyId === propertyId))
    );
  }, []);

  const clearCart = useCallback(() => {
    setItems([]);
  }, []);

  const totals = useMemo(() => {
    let totalCount = 0;
    let subtotal = 0;
    for (const item of items) {
      totalCount += item.quantity;
      subtotal += item.unitPriceSnapshot * item.quantity;
    }
    return {
      totalCount,
      subtotal: Math.round(subtotal * 100) / 100,
    };
  }, [items]);

  return (
    <CartContext.Provider
      value={{
        items,
        totalCount: totals.totalCount,
        subtotal: totals.subtotal,
        drawerOpen,
        openDrawer,
        closeDrawer,
        addItem,
        updateQty,
        removeItem,
        clearCart,
        lastAddedTick,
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
