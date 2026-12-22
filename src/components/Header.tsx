'use client';

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { usePathname, useRouter } from 'next/navigation';
import { ShoppingBag, Search, Menu, X, ChevronDown, ArrowRight } from 'lucide-react';
import { useCart } from '@/context/CartContext';
import { useSiteTexts } from '@/context/SiteTextsContext';
import { CATEGORIES as DEFAULT_CATEGORIES } from '@/data/products';
import { Product } from '@/types';
import { formatCLP } from '@/lib/formatters';

interface CategoryItem {
  id: string;
  label: string;
}

export function Header() {
  const { itemsCount, setIsCartOpen, setQuickViewProduct } = useCart();
  const t = useSiteTexts();
  const pathname = usePathname();
  const router = useRouter();

  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isMobileProductsOpen, setIsMobileProductsOpen] = useState(true);
  const [isDesktopProductsOpen, setIsDesktopProductsOpen] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const [isHeaderHovered, setIsHeaderHovered] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<CategoryItem[]>(DEFAULT_CATEGORIES);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const isHome = pathname === '/';
  const isTransparent =
    isHome &&
    !isScrolled &&
    !isHeaderHovered &&
    !isMobileMenuOpen &&
    !isDesktopProductsOpen &&
    !isSearchOpen;

  useEffect(() => {
    const onScroll = () => {
      setIsScrolled(window.scrollY > 24);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    fetch('/api/products', { cache: 'no-store' })
      .then((res) => res.json())
      .then((data) => {
        if (data.products && Array.isArray(data.products)) {
          setProducts(data.products);
        }
        if (data.categories && Array.isArray(data.categories) && data.categories.length > 0) {
          setCategories(data.categories);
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

  useEffect(() => {
    const handleOutsideClick = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setIsDesktopProductsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  const productSubcategories = categories.filter((c) => c.id !== 'todos');

  const navigateToCatalog = (filterKey: string) => {
    setIsDesktopProductsOpen(false);
    setIsMobileMenuOpen(false);

    if (pathname === '/') {
      window.dispatchEvent(
        new CustomEvent('hachiko:catalog-filter', { detail: { filter: filterKey } })
      );
      const el = document.getElementById('catalogo');
      if (el) {
        el.scrollIntoView({ behavior: 'smooth' });
      }
    } else {
      router.push(`/?categoria=${encodeURIComponent(filterKey)}#catalogo`);
    }
  };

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

  const formattedWhatsapp = t.whatsappNumber
    ? `+${t.whatsappNumber.slice(0, 2)} ${t.whatsappNumber.slice(2, 3)} ${t.whatsappNumber.slice(3, 7)} ${t.whatsappNumber.slice(7)}`
    : '+56 9 7668 9003';

  const navLinkClass = isTransparent
    ? 'text-[10px] xl:text-[11px] uppercase tracking-[0.14em] xl:tracking-[0.18em] font-semibold text-white/95 hover:text-white transition whitespace-nowrap drop-shadow-[0_1px_4px_rgba(0,0,0,0.35)]'
    : 'text-[10px] xl:text-[11px] uppercase tracking-[0.14em] xl:tracking-[0.18em] font-semibold text-black hover:opacity-65 transition whitespace-nowrap';

  const iconBtnClass = isTransparent
    ? 'text-white hover:opacity-75 transition drop-shadow-[0_1px_4px_rgba(0,0,0,0.35)]'
    : 'text-black hover:opacity-60 transition';

  return (
    <>
      <header
        onMouseEnter={() => setIsHeaderHovered(true)}
        onMouseLeave={() => setIsHeaderHovered(false)}
        className={`sticky top-0 z-40 w-full max-w-full transition-all duration-300 ${
          isHome ? '-mb-16 sm:-mb-20' : ''
        } ${
          isTransparent
            ? 'bg-transparent border-b border-transparent'
            : 'bg-white/95 backdrop-blur-md border-b border-surface-200/80'
        }`}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-[1fr_auto_1fr] items-center h-16 sm:h-20 gap-2">
            {/* Left: Mobile triggers OR Desktop Navigation */}
            <div className="flex items-center min-w-0">
              {/* Mobile buttons */}
              <div className="flex items-center gap-0.5 lg:hidden">
                <button
                  onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
                  className={`p-2.5 -ml-2 ${iconBtnClass}`}
                  aria-label="Abrir menú"
                >
                  {isMobileMenuOpen ? (
                    <X className="w-5 h-5" strokeWidth={1.75} />
                  ) : (
                    <Menu className="w-5 h-5" strokeWidth={1.75} />
                  )}
                </button>
                <button
                  onClick={() => setIsSearchOpen(true)}
                  className={`p-2.5 ${iconBtnClass}`}
                  aria-label="Buscar"
                >
                  <Search className="w-[18px] h-[18px]" strokeWidth={1.75} />
                </button>
              </div>

              {/* Desktop / Laptop Main Navigation (Exact sections requested) */}
              <nav className="hidden lg:flex items-center gap-4 xl:gap-7" aria-label="Menú principal">
                <button
                  type="button"
                  onClick={() => navigateToCatalog('nuevos')}
                  className={navLinkClass}
                >
                  Nuevos ingresos
                </button>

                <button
                  type="button"
                  onClick={() => navigateToCatalog('mas-vendidos')}
                  className={navLinkClass}
                >
                  Más vendidos
                </button>

                {/* Productos Dropdown */}
                <div
                  ref={dropdownRef}
                  className="relative"
                  onMouseEnter={() => setIsDesktopProductsOpen(true)}
                  onMouseLeave={() => setIsDesktopProductsOpen(false)}
                >
                  <button
                    type="button"
                    onClick={() => setIsDesktopProductsOpen((v) => !v)}
                    className={`flex items-center gap-1 py-2 ${navLinkClass}`}
                  >
                    <span>Productos</span>
                    <ChevronDown
                      className={`w-3.5 h-3.5 transition-transform duration-200 ${
                        isDesktopProductsOpen ? 'rotate-180' : ''
                      }`}
                      strokeWidth={1.75}
                    />
                  </button>

                  {isDesktopProductsOpen && (
                    <div className="absolute left-0 top-full pt-1 w-56 z-50 animate-fade-in">
                      <div className="bg-white border border-surface-200 shadow-lg py-2">
                        <button
                          type="button"
                          onClick={() => navigateToCatalog('todos')}
                          className="w-full text-left px-5 py-2.5 text-[11px] uppercase tracking-[0.16em] text-black font-semibold hover:bg-surface-50 transition flex items-center justify-between border-b border-surface-100"
                        >
                          <span>Ver todo</span>
                          <ArrowRight className="w-3 h-3 text-surface-400" strokeWidth={1.5} />
                        </button>
                        {productSubcategories.map((cat) => (
                          <button
                            key={cat.id}
                            type="button"
                            onClick={() => navigateToCatalog(cat.id)}
                            className="w-full text-left px-5 py-2.5 text-xs tracking-wide text-black/80 hover:text-black hover:bg-surface-50 transition"
                          >
                            {cat.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </nav>
            </div>

            {/* Center: Brand Logo (switches seamlessly between white over hero and black on solid header) */}
            <div className="flex justify-center">
              <Link href="/" className="group py-1" aria-label="HACHIKO Inicio">
                <div className="relative h-8 w-32 sm:h-10 sm:w-40 lg:h-10 lg:w-40 xl:h-12 xl:w-48 transition-opacity group-hover:opacity-75">
                  <Image
                    src={isTransparent ? '/logo-white.png' : '/logo-black.png'}
                    alt="HACHIKO — By Daniela Durán"
                    fill
                    className={`object-contain ${
                      isTransparent ? 'drop-shadow-[0_1px_6px_rgba(0,0,0,0.35)]' : ''
                    }`}
                    priority
                  />
                </div>
              </Link>
            </div>

            {/* Right: Minimal Utility Icons */}
            <div className="flex items-center justify-end gap-2 sm:gap-4 min-w-0">
              <Link href="/seguimiento" className={`hidden lg:inline-block ${navLinkClass}`}>
                Seguir pedido
              </Link>

              <Link href="/nosotros" className={`hidden lg:inline-block mr-1 ${navLinkClass}`}>
                Nosotros
              </Link>

              <button
                onClick={() => setIsSearchOpen(true)}
                className={`hidden lg:inline-flex p-2 ${iconBtnClass}`}
                aria-label="Buscar prendas"
              >
                <Search className="w-[18px] h-[18px]" strokeWidth={1.75} />
              </button>

              <button
                onClick={() => setIsCartOpen(true)}
                className={`relative p-2 -mr-2 sm:mr-0 ${iconBtnClass}`}
                aria-label="Abrir bolsa de compras"
              >
                <ShoppingBag className="w-5 h-5" strokeWidth={1.75} />
                {itemsCount > 0 && (
                  <span
                    className={`absolute top-0.5 right-0.5 text-[9px] font-bold min-w-[16px] h-4 px-1 rounded-full flex items-center justify-center ${
                      isTransparent ? 'bg-white text-black' : 'bg-black text-white'
                    }`}
                  >
                    {itemsCount}
                  </span>
                )}
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Minimal Live Search Modal */}
      {isSearchOpen && (
        <div className="fixed inset-0 z-50 flex items-start justify-center pt-16 sm:pt-24 px-4">
          <div
            className="fixed inset-0 bg-black/50 backdrop-blur-[2px]"
            onClick={() => setIsSearchOpen(false)}
          />
          <div className="relative bg-white w-full max-w-xl border border-surface-200 shadow-2xl overflow-hidden animate-fade-in z-10">
            <div className="px-5 py-4 border-b border-surface-200 flex items-center gap-3">
              <Search className="w-4 h-4 text-surface-400 flex-shrink-0" strokeWidth={1.5} />
              <input
                type="text"
                placeholder="Buscar vestidos, tops, bikinis, faldas, accesorios..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full text-base sm:text-sm font-light text-black placeholder:text-surface-400 focus:outline-none"
                autoFocus
              />
              <button
                onClick={() => setIsSearchOpen(false)}
                className="p-1 text-surface-400 hover:text-black transition"
                aria-label="Cerrar búsqueda"
              >
                <X className="w-4 h-4" strokeWidth={1.5} />
              </button>
            </div>

            <div className="p-5 max-h-96 overflow-y-auto">
              {searchQuery.trim() === '' ? (
                <div className="py-6 text-center space-y-4">
                  <p className="text-[11px] uppercase tracking-[0.2em] text-surface-400">
                    Explorar categorías
                  </p>
                  <div className="flex flex-wrap justify-center gap-2">
                    {productSubcategories.map((cat) => (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => {
                          setIsSearchOpen(false);
                          navigateToCatalog(cat.id);
                        }}
                        className="px-3.5 py-1.5 border border-surface-200 text-xs text-surface-700 hover:border-black hover:text-black transition"
                      >
                        {cat.label}
                      </button>
                    ))}
                  </div>
                </div>
              ) : searchResults.length === 0 ? (
                <div className="py-10 text-center text-xs text-surface-500 font-light">
                  No encontramos resultados para &ldquo;{searchQuery}&rdquo;.
                </div>
              ) : (
                <div className="space-y-2">
                  <p className="text-[10px] uppercase tracking-[0.2em] text-surface-400 mb-3">
                    Resultados ({searchResults.length})
                  </p>
                  {searchResults.map((product) => (
                    <div
                      key={product.id}
                      onClick={() => {
                        setQuickViewProduct(product);
                        setIsSearchOpen(false);
                      }}
                      className="flex items-center gap-4 p-2 hover:bg-surface-50 cursor-pointer transition"
                    >
                      <div className="relative w-12 h-16 bg-surface-100 overflow-hidden flex-shrink-0">
                        <Image
                          src={product.images[0] || '/logo-black.png'}
                          alt={product.name}
                          fill
                          className="object-cover"
                        />
                      </div>
                      <div className="flex-1 min-w-0">
                        <h4 className="text-xs font-medium uppercase tracking-wider text-black truncate">
                          {product.name}
                        </h4>
                        <p className="text-[11px] text-surface-500 mt-0.5">{product.categoryLabel}</p>
                      </div>
                      <div className="text-xs font-medium text-black whitespace-nowrap">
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

      {/* Minimalist Mobile Drawer */}
      {isMobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/50 backdrop-blur-[2px]"
            onClick={() => setIsMobileMenuOpen(false)}
          />
          <div className="relative w-[84%] max-w-xs bg-white h-[100dvh] shadow-2xl flex flex-col justify-between p-6 overflow-y-auto animate-fade-in">
            <div>
              <div className="flex items-center justify-between pb-5 border-b border-surface-200">
                <div className="relative h-8 w-36">
                  <Image src="/logo-black.png" alt="HACHIKO" fill className="object-contain object-left" />
                </div>
                <button
                  onClick={() => setIsMobileMenuOpen(false)}
                  className="p-1.5 text-surface-500 hover:text-black"
                  aria-label="Cerrar menú"
                >
                  <X className="w-5 h-5" strokeWidth={1.5} />
                </button>
              </div>

              {/* Primary Navigation */}
              <div className="py-5 space-y-1 border-b border-surface-200">
                <button
                  type="button"
                  onClick={() => navigateToCatalog('nuevos')}
                  className="w-full text-left py-2.5 text-xs uppercase tracking-[0.2em] font-medium text-black hover:opacity-60 transition flex items-center justify-between"
                >
                  <span>Nuevos ingresos</span>
                  <ArrowRight className="w-3.5 h-3.5 text-surface-400" strokeWidth={1.5} />
                </button>

                <button
                  type="button"
                  onClick={() => navigateToCatalog('mas-vendidos')}
                  className="w-full text-left py-2.5 text-xs uppercase tracking-[0.2em] font-medium text-black hover:opacity-60 transition flex items-center justify-between"
                >
                  <span>Más vendidos</span>
                  <ArrowRight className="w-3.5 h-3.5 text-surface-400" strokeWidth={1.5} />
                </button>

                <div>
                  <button
                    type="button"
                    onClick={() => setIsMobileProductsOpen((v) => !v)}
                    className="w-full text-left py-2.5 text-xs uppercase tracking-[0.2em] font-medium text-black flex items-center justify-between"
                  >
                    <span>Productos</span>
                    <ChevronDown
                      className={`w-3.5 h-3.5 text-surface-400 transition-transform ${
                        isMobileProductsOpen ? 'rotate-180' : ''
                      }`}
                      strokeWidth={1.5}
                    />
                  </button>

                  {isMobileProductsOpen && (
                    <div className="pl-3 pb-2 space-y-1.5">
                      <button
                        type="button"
                        onClick={() => navigateToCatalog('todos')}
                        className="block w-full text-left py-1.5 text-xs text-surface-800 font-medium"
                      >
                        Ver todo
                      </button>
                      {productSubcategories.map((cat) => (
                        <button
                          key={cat.id}
                          type="button"
                          onClick={() => navigateToCatalog(cat.id)}
                          className="block w-full text-left py-1.5 text-xs text-surface-600 hover:text-black transition"
                        >
                          {cat.label}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Information Links */}
              <div className="py-5 space-y-2.5 text-xs text-surface-600">
                <p className="text-[10px] uppercase tracking-[0.2em] text-surface-400 mb-3">
                  Información
                </p>
                <Link href="/seguimiento" onClick={() => setIsMobileMenuOpen(false)} className="block font-medium text-black hover:opacity-70">
                  Seguir mi pedido
                </Link>
                <Link href="/nosotros" onClick={() => setIsMobileMenuOpen(false)} className="block hover:text-black">
                  Nosotros
                </Link>
                <Link href="/envios-y-pagos" onClick={() => setIsMobileMenuOpen(false)} className="block hover:text-black">
                  Envíos
                </Link>
                <Link href="/cambios-y-devoluciones" onClick={() => setIsMobileMenuOpen(false)} className="block hover:text-black">
                  Cambios y devoluciones
                </Link>
                <Link href="/ayuda" onClick={() => setIsMobileMenuOpen(false)} className="block hover:text-black">
                  Preguntas frecuentes
                </Link>
                <Link href="/contacto" onClick={() => setIsMobileMenuOpen(false)} className="block hover:text-black">
                  Contacto
                </Link>
              </div>
            </div>

            <div className="pt-5 border-t border-surface-200 space-y-1.5 text-[11px] text-surface-500 font-light">
              <p className="text-black font-medium uppercase tracking-[0.15em] text-[10px] mb-2">
                Contacto directo
              </p>
              <p>Instagram: {t.instagramHandle || '@tiendahachiko.cl'}</p>
              <p>Correo: {t.contactEmail || 'contactohachiko@gmail.com'}</p>
              <p>WhatsApp: {formattedWhatsapp}</p>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
