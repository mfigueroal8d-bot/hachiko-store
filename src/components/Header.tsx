'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { ShoppingBag, Search, Menu, X, ArrowRight } from 'lucide-react';
import { useCart } from '@/context/CartContext';
import { PRODUCTS as DEFAULT_PRODUCTS } from '@/data/products';
import { Product } from '@/types';
import { formatCLP } from '@/lib/formatters';

export function Header() {
  const { itemsCount, setIsCartOpen, setQuickViewProduct } = useCart();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [products, setProducts] = useState<Product[]>(DEFAULT_PRODUCTS);

  useEffect(() => {
    fetch('/api/products')
      .then((res) => res.json())
      .then((data) => {
        if (data.products && Array.isArray(data.products)) {
          setProducts(data.products);
        }
      })
      .catch(console.error);
  }, []);

  useEffect(() => {
    if (isSearchOpen || isMobileMenuOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'unset';
    }
    return () => {
      document.body.style.overflow = 'unset';
    };
  }, [isSearchOpen, isMobileMenuOpen]);

  const navLinks = [
    { label: 'Colección', href: '/#catalogo' },
    { label: 'Outfit Inspo', href: '/#outfit-inspo' },
    { label: 'Sobre Hachiko', href: '/#nosotros' },
    { label: 'Pagos & Despacho', href: '/envios-y-pagos' },
    { label: 'Cambios', href: '/cambios-y-devoluciones' },
    { label: 'Ayuda', href: '/ayuda' },
  ];

  // Live search filtering from Supabase catalog
  const searchResults = searchQuery.trim()
    ? products
        .filter(
          (p) =>
            p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
            p.categoryLabel.toLowerCase().includes(searchQuery.toLowerCase()) ||
            p.description.toLowerCase().includes(searchQuery.toLowerCase())
        )
        .slice(0, 6)
    : [];

  return (
    <>
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-surface-200 transition-all">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-24 sm:h-28">
            {/* Mobile menu trigger */}
            <div className="flex items-center lg:hidden">
              <button
                onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
                className="p-2 text-black hover:text-red-600 transition"
                aria-label="Abrir menú"
              >
                {isMobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
              </button>

              <button
                onClick={() => setIsSearchOpen(true)}
                className="p-2 text-black hover:text-red-600 transition ml-1"
                aria-label="Buscar"
              >
                <Search className="w-5 h-5" />
              </button>
            </div>

            {/* Desktop search trigger */}
            <div className="hidden lg:flex items-center w-1/4">
              <button
                onClick={() => setIsSearchOpen(true)}
                className="flex items-center gap-2.5 px-4 py-2 text-xs bg-surface-100 hover:bg-surface-200 text-surface-500 rounded-full border border-surface-200 transition w-full max-w-xs text-left"
              >
                <Search className="w-3.5 h-3.5 text-surface-400" />
                <span>Buscar prendas, vestidos, corsets...</span>
              </button>
            </div>

            {/* Brand Logo */}
            <div className="flex-1 lg:flex-none flex justify-center">
              <Link href="/" className="flex flex-col items-center group py-2">
                <div className="relative h-14 w-64 sm:h-16 sm:w-80 md:h-20 md:w-96 transition-transform group-hover:scale-105 duration-300">
                  <Image
                    src="/logo-black.png"
                    alt="HACHIKO - By Daniela Durán"
                    fill
                    className="object-contain"
                    priority
                  />
                </div>
              </Link>
            </div>

            {/* Actions (Bag trigger only - no public admin access) */}
            <div className="flex items-center justify-end w-1/4">
              <button
                onClick={() => setIsCartOpen(true)}
                className="relative p-3 bg-black text-white rounded-full hover:bg-surface-900 transition shadow-sm group"
                aria-label="Abrir bolsa de compras"
              >
                <ShoppingBag className="w-5 h-5 group-hover:scale-110 transition-transform" />
                {itemsCount > 0 && (
                  <span className="absolute -top-1 -right-1 bg-red-600 text-white text-[10px] font-bold w-5 h-5 rounded-full flex items-center justify-center border-2 border-white animate-fade-in shadow">
                    {itemsCount}
                  </span>
                )}
              </button>
            </div>
          </div>

          {/* Desktop Navigation */}
          <nav className="hidden lg:flex items-center justify-center space-x-8 py-2.5 border-t border-surface-100">
            {navLinks.map((link) => (
              <Link
                key={link.label}
                href={link.href}
                className="text-xs uppercase tracking-widest font-semibold text-surface-700 hover:text-red-600 transition relative py-1 after:content-[''] after:absolute after:bottom-0 after:left-0 after:w-0 after:h-[1.5px] after:bg-red-600 hover:after:w-full after:transition-all after:duration-300"
              >
                {link.label}
              </Link>
            ))}
          </nav>
        </div>
      </header>

      {/* Live Search Modal */}
      {isSearchOpen && (
        <div className="fixed inset-0 z-50 flex items-start justify-center pt-20 px-4">
          <div
            className="fixed inset-0 bg-black/70 backdrop-blur-sm"
            onClick={() => setIsSearchOpen(false)}
          />
          <div className="relative bg-white w-full max-w-2xl rounded-3xl shadow-2xl border border-surface-200 overflow-hidden animate-fade-in z-10">
            <div className="p-4 border-b border-surface-200 flex items-center gap-3">
              <Search className="w-5 h-5 text-surface-400 flex-shrink-0" />
              <input
                type="text"
                placeholder="Escribe lo que buscas (ej: corset, vestido rojo, bikini, cuero)..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full text-sm font-medium focus:outline-none"
                autoFocus
              />
              <button
                onClick={() => setIsSearchOpen(false)}
                className="p-1.5 text-surface-400 hover:text-black transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-4 max-h-96 overflow-y-auto">
              {searchQuery.trim() === '' ? (
                <div className="py-8 text-center text-xs text-surface-400">
                  Escribe al menos una palabra para buscar en toda la tienda.
                </div>
              ) : searchResults.length === 0 ? (
                <div className="py-8 text-center text-xs text-surface-500">
                  No encontramos prendas con &ldquo;{searchQuery}&rdquo;. Intenta con otra palabra.
                </div>
              ) : (
                <div className="space-y-3">
                  <p className="text-[11px] uppercase font-bold tracking-wider text-surface-400">
                    Resultados ({searchResults.length})
                  </p>
                  {searchResults.map((product) => (
                    <div
                      key={product.id}
                      onClick={() => {
                        setQuickViewProduct(product);
                        setIsSearchOpen(false);
                      }}
                      className="flex items-center gap-3 p-2 rounded-2xl hover:bg-surface-50 cursor-pointer transition"
                    >
                      <div className="relative w-12 h-16 bg-surface-100 rounded-xl overflow-hidden flex-shrink-0">
                        <Image src={product.images[0]} alt={product.name} fill className="object-cover" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <h4 className="text-xs font-semibold uppercase text-black truncate">
                          {product.name}
                        </h4>
                        <p className="text-[11px] text-surface-500">{product.categoryLabel}</p>
                      </div>
                      <div className="text-xs font-bold text-black whitespace-nowrap">
                        {formatCLP(product.price)}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Mobile Drawer Menu */}
      {isMobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/70 backdrop-blur-sm"
            onClick={() => setIsMobileMenuOpen(false)}
          />
          <div className="relative w-4/5 max-w-sm bg-white h-full shadow-2xl flex flex-col justify-between p-6 overflow-y-auto animate-fade-in">
            <div>
              <div className="flex items-center justify-between pb-6 border-b border-surface-200">
                <div className="relative h-14 w-56">
                  <Image src="/logo-black.png" alt="HACHIKO" fill className="object-contain" />
                </div>
                <button
                  onClick={() => setIsMobileMenuOpen(false)}
                  className="p-2 text-surface-600 hover:text-black"
                >
                  <X className="w-6 h-6" />
                </button>
              </div>

              <div className="py-6 flex flex-col space-y-3">
                {navLinks.map((link) => (
                  <Link
                    key={link.label}
                    href={link.href}
                    onClick={() => setIsMobileMenuOpen(false)}
                    className="text-sm font-semibold tracking-wider uppercase text-surface-900 hover:text-red-600 py-2 border-b border-surface-100 flex items-center justify-between"
                  >
                    <span>{link.label}</span>
                    <ArrowRight className="w-4 h-4 text-surface-300" />
                  </Link>
                ))}
              </div>
            </div>

            <div className="pt-6 border-t border-surface-200 space-y-2 text-xs text-surface-500">
              <p className="font-semibold text-black">Atención al Cliente Chile:</p>
              <p>📱 WhatsApp: +56 9 8765 4321</p>
              <p>🚚 Envíos solo por Blue Express a todo Chile</p>
              <p>💳 Pago seguro con Mercado Pago</p>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
