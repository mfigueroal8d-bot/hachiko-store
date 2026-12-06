'use client';

import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { CartItem, Product } from '@/types';
import { FREE_SHIPPING_THRESHOLD } from '@/data/chile-regions';
import { safeClone } from '@/lib/security/sanitize';

interface Toast {
  id: string;
  message: string;
  type: 'success' | 'info' | 'error';
  productImage?: string;
}

interface CartContextType {
  items: CartItem[];
  addItem: (product: Product, size: string, color: { name: string; hex: string }, quantity?: number) => void;
  removeItem: (id: string) => void;
  updateQuantity: (id: string, quantity: number) => void;
  clearCart: () => void;
  isCartOpen: boolean;
  setIsCartOpen: (open: boolean) => void;
  quickViewProduct: Product | null;
  setQuickViewProduct: (product: Product | null) => void;
  subtotal: number;
  itemsCount: number;
  freeShippingThreshold: number;
  freeShippingProgress: {
    percentage: number;
    remaining: number;
    hasFreeShipping: boolean;
  };
  discountCode: string;
  discountAmount: number;
  applyDiscountCode: (code: string) => { success: boolean; message: string };
  removeDiscountCode: () => void;
  toasts: Toast[];
  removeToast: (id: string) => void;
}

const CartContext = createContext<CartContextType | undefined>(undefined);

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [quickViewProduct, setQuickViewProduct] = useState<Product | null>(null);
  const [discountCode, setDiscountCode] = useState('');
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [isLoaded, setIsLoaded] = useState(false);

  // Add toast notification
  const addToast = (message: string, type: 'success' | 'info' | 'error' = 'success', productImage?: string) => {
    const id = `toast-${Date.now()}-${Math.random()}`;
    setToasts((prev) => [...prev, { id, message, type, productImage }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3800);
  };

  const removeToast = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  // Load from localStorage safely
  useEffect(() => {
    try {
      const saved = localStorage.getItem('hachiko_cart');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          setItems(safeClone(parsed));
        }
      }
      const savedCode = localStorage.getItem('hachiko_discount');
      if (savedCode && typeof savedCode === 'string') {
        setDiscountCode(savedCode.slice(0, 30));
      }
    } catch (e) {
      console.error('Error loading cart:', e);
    }
    setIsLoaded(true);
  }, []);

  // Save to localStorage safely
  useEffect(() => {
    if (isLoaded) {
      try {
        localStorage.setItem('hachiko_cart', JSON.stringify(safeClone(items)));
      } catch (e) {
        console.error('Error saving cart:', e);
      }
    }
  }, [items, isLoaded]);

  const addItem = (
    product: Product,
    size: string,
    color: { name: string; hex: string },
    quantity = 1
  ) => {
    // Security check on quantity limits
    const safeQty = Math.min(10, Math.max(1, quantity));
    const id = `${product.id}-${size}-${color.name}`;

    setItems((prev) => {
      const existing = prev.find((item) => item.id === id);
      if (existing) {
        const updatedQty = Math.min(10, existing.quantity + safeQty);
        return prev.map((item) =>
          item.id === id ? { ...item, quantity: updatedQty } : item
        );
      }
      return [
        ...prev,
        {
          id,
          productId: product.id,
          product,
          selectedSize: size,
          selectedColor: color,
          quantity: safeQty,
          price: product.price,
        },
      ];
    });

    addToast(`"${product.name}" agregada a tu bolsa`, 'success', product.images[0]);
    setIsCartOpen(true);
  };

  const removeItem = (id: string) => {
    setItems((prev) => {
      const removed = prev.find((i) => i.id === id);
      if (removed) {
        addToast(`Prenda removida de tu bolsa`, 'info');
      }
      return prev.filter((item) => item.id !== id);
    });
  };

  const updateQuantity = (id: string, quantity: number) => {
    if (quantity <= 0) {
      removeItem(id);
      return;
    }
    const safeQty = Math.min(10, Math.max(1, quantity));
    setItems((prev) =>
      prev.map((item) => (item.id === id ? { ...item, quantity: safeQty } : item))
    );
  };

  const clearCart = useCallback(() => {
    setItems([]);
    setDiscountCode('');
    try {
      localStorage.removeItem('hachiko_cart');
      localStorage.removeItem('hachiko_discount');
    } catch (e) {}
  }, []);

  const subtotal = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const itemsCount = items.reduce((sum, item) => sum + item.quantity, 0);

  const remainingForFreeShipping = Math.max(0, FREE_SHIPPING_THRESHOLD - subtotal);
  const shippingPercentage = Math.min(100, Math.round((subtotal / FREE_SHIPPING_THRESHOLD) * 100));

  let discountAmount = 0;
  if (discountCode.toUpperCase() === 'HACHIKO10') {
    discountAmount = Math.round(subtotal * 0.1);
  }

  const applyDiscountCode = (code: string) => {
    const clean = code.trim().toUpperCase().slice(0, 20);
    if (clean === 'HACHIKO10') {
      setDiscountCode(clean);
      try {
        localStorage.setItem('hachiko_discount', clean);
      } catch (e) {}
      addToast('¡Cupón del 10% OFF aplicado!', 'success');
      return { success: true, message: '¡Cupón de 10% aplicado con éxito!' };
    }
    return { success: false, message: 'El cupón ingresado no es válido o expiró.' };
  };

  const removeDiscountCode = () => {
    setDiscountCode('');
    try {
      localStorage.removeItem('hachiko_discount');
    } catch (e) {}
  };

  return (
    <CartContext.Provider
      value={{
        items,
        addItem,
        removeItem,
        updateQuantity,
        clearCart,
        isCartOpen,
        setIsCartOpen,
        quickViewProduct,
        setQuickViewProduct,
        subtotal,
        itemsCount,
        freeShippingThreshold: FREE_SHIPPING_THRESHOLD,
        freeShippingProgress: {
          percentage: shippingPercentage,
          remaining: remainingForFreeShipping,
          hasFreeShipping: subtotal >= FREE_SHIPPING_THRESHOLD,
        },
        discountCode,
        discountAmount,
        applyDiscountCode,
        removeDiscountCode,
        toasts,
        removeToast,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error('useCart must be used within a CartProvider');
  }
  return context;
}
