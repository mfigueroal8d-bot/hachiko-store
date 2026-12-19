'use client';

import React, { useState, useEffect } from 'react';
import Image from 'next/image';
import { useCart } from '@/context/CartContext';
import { useSiteTexts } from '@/context/SiteTextsContext';
import { formatCLP, getInstallments } from '@/lib/formatters';
import { X, Ruler, ShoppingBag } from 'lucide-react';

export function ProductQuickViewModal() {
  const { quickViewProduct, setQuickViewProduct, addItem } = useCart();
  const t = useSiteTexts();
  const [selectedImageIndex, setSelectedImageIndex] = useState(0);
  const [selectedSize, setSelectedSize] = useState<string>('');
  const [selectedColor, setSelectedColor] = useState<{ name: string; hex: string } | null>(null);
  const [quantity, setQuantity] = useState(1);
  const [isSizeGuideOpen, setIsSizeGuideOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<'desc' | 'cuidados' | 'envios'>('desc');

  useEffect(() => {
    setSelectedImageIndex(0);
    setSelectedSize('');
    setSelectedColor(null);
    setQuantity(1);
    setActiveTab('desc');
  }, [quickViewProduct?.id]);

  if (!quickViewProduct) return null;

  const product = quickViewProduct;
  const currentSize = selectedSize || product.sizes[0] || 'M';
  const currentColor = selectedColor || product.colors[0] || { name: 'Negro', hex: '#111111' };
  const installments = getInstallments(product.price, 3);

  const handleAddToCart = () => {
    addItem(product, currentSize, currentColor, quantity);
    setQuickViewProduct(null);
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto">
      <div
        className="fixed inset-0 bg-black/60 backdrop-blur-[2px] transition-opacity"
        onClick={() => setQuickViewProduct(null)}
      />

      <div className="min-h-full flex items-center justify-center p-2.5 sm:p-6">
        <div className="relative bg-white w-full max-w-4xl max-h-[92dvh] overflow-y-auto md:overflow-hidden text-left shadow-2xl border border-surface-200 my-4 sm:my-6 animate-fade-in">
          <button
            onClick={() => setQuickViewProduct(null)}
            className="absolute top-4 right-4 z-20 p-2 bg-white/90 hover:bg-surface-100 text-black transition"
            aria-label="Cerrar"
          >
            <X className="w-4 h-4" strokeWidth={1.5} />
          </button>

          <div className="grid grid-cols-1 md:grid-cols-2">
            {/* Gallery */}
            <div className="bg-surface-50 p-4 sm:p-6 flex flex-col justify-between">
              <div className="relative aspect-[4/5] sm:aspect-[3/4] w-full overflow-hidden bg-surface-100">
                <Image
                  src={product.images[selectedImageIndex] || product.images[0] || '/logo-black.png'}
                  alt={product.name}
                  fill
                  className="object-cover object-center"
                />
              </div>

              {product.images.length > 1 && (
                <div className="flex gap-2 mt-3 overflow-x-auto">
                  {product.images.map((img, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setSelectedImageIndex(idx)}
                      className={`relative w-14 h-18 aspect-[3/4] overflow-hidden flex-shrink-0 transition border ${
                        selectedImageIndex === idx
                          ? 'border-black opacity-100'
                          : 'border-transparent opacity-55 hover:opacity-100'
                      }`}
                    >
                      <Image src={img} alt="Vista" fill className="object-cover" />
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Details */}
            <div className="p-5 sm:p-8 flex flex-col justify-between md:overflow-y-auto md:max-h-[85vh]">
              <div>
                <p className="text-[10px] uppercase tracking-[0.22em] text-surface-500 mb-2">
                  {product.categoryLabel || 'Hachiko'}
                  {product.reviewsCount > 0 && product.rating > 0 && (
                    <span className="ml-2 text-black">· ★ {product.rating.toFixed(1)} ({product.reviewsCount})</span>
                  )}
                </p>

                <h2 className="text-2xl sm:text-3xl font-serif font-light text-black mb-2">
                  {product.name}
                </h2>

                <div className="flex items-baseline gap-3 mb-4">
                  <span className="text-xl font-medium text-black">{formatCLP(product.price)}</span>
                  {product.originalPrice && product.originalPrice > product.price && (
                    <span className="text-xs text-surface-400 line-through">
                      {formatCLP(product.originalPrice)}
                    </span>
                  )}
                </div>

                <p className="text-[11px] text-surface-500 pb-5 mb-5 border-b border-surface-200 font-light">
                  Hasta 3 cuotas sin interés de <strong className="text-black font-medium">{formatCLP(installments.amount)}</strong> vía Mercado Pago.
                </p>

                {/* Color */}
                <div className="mb-5">
                  <label className="text-[10px] uppercase tracking-[0.2em] text-surface-500 block mb-2.5">
                    Color: <span className="text-black">{currentColor.name}</span>
                  </label>
                  <div className="flex items-center gap-2.5">
                    {product.colors.map((c) => (
                      <button
                        key={c.name}
                        type="button"
                        onClick={() => setSelectedColor(c)}
                        className={`w-6 h-6 rounded-full border border-surface-300 transition ${
                          currentColor.name === c.name ? 'ring-1 ring-black ring-offset-2' : ''
                        }`}
                        style={{ backgroundColor: c.hex }}
                        title={c.name}
                      />
                    ))}
                  </div>
                </div>

                {/* Size */}
                <div className="mb-6">
                  <div className="flex items-center justify-between mb-2.5">
                    <label className="text-[10px] uppercase tracking-[0.2em] text-surface-500">
                      Talla: <span className="text-black">{currentSize}</span>
                    </label>
                    <button
                      type="button"
                      onClick={() => setIsSizeGuideOpen(true)}
                      className="text-[11px] text-surface-500 hover:text-black flex items-center gap-1 underline underline-offset-4 transition"
                    >
                      <Ruler className="w-3 h-3" strokeWidth={1.5} />
                      <span>Guía de tallas</span>
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {product.sizes.map((s) => (
                      <button
                        key={s}
                        type="button"
                        onClick={() => setSelectedSize(s)}
                        className={`min-w-[42px] h-10 px-3 text-xs border transition ${
                          currentSize === s
                            ? 'bg-black text-white border-black'
                            : 'bg-white text-black border-surface-300 hover:border-black'
                        }`}
                      >
                        {s}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Quantity & Add */}
                <div className="flex items-center gap-3 mb-7">
                  <div className="flex items-center border border-surface-300 h-11">
                    <button
                      type="button"
                      onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                      className="w-9 h-full text-sm text-surface-600 hover:text-black flex items-center justify-center"
                    >
                      −
                    </button>
                    <span className="w-8 text-center text-xs font-medium text-black">{quantity}</span>
                    <button
                      type="button"
                      onClick={() => setQuantity((q) => Math.min(10, q + 1))}
                      className="w-9 h-full text-sm text-surface-600 hover:text-black flex items-center justify-center"
                    >
                      +
                    </button>
                  </div>

                  <button
                    type="button"
                    disabled={!product.inStock}
                    onClick={handleAddToCart}
                    className="flex-1 bg-black text-white h-11 px-6 text-[11px] uppercase tracking-[0.2em] font-medium hover:bg-surface-800 transition flex items-center justify-center gap-2 disabled:opacity-40"
                  >
                    <ShoppingBag className="w-3.5 h-3.5" strokeWidth={1.5} />
                    <span>{product.inStock ? 'Agregar a la bolsa' : 'Agotado'}</span>
                  </button>
                </div>

                {/* Minimal Tabs */}
                <div className="pt-4 border-t border-surface-200">
                  <div className="flex gap-6 text-[10px] uppercase tracking-[0.2em] mb-3">
                    <button
                      type="button"
                      onClick={() => setActiveTab('desc')}
                      className={`pb-1.5 border-b transition ${
                        activeTab === 'desc'
                          ? 'text-black border-black font-medium'
                          : 'text-surface-400 border-transparent'
                      }`}
                    >
                      Descripción
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveTab('cuidados')}
                      className={`pb-1.5 border-b transition ${
                        activeTab === 'cuidados'
                          ? 'text-black border-black font-medium'
                          : 'text-surface-400 border-transparent'
                      }`}
                    >
                      Cuidados
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveTab('envios')}
                      className={`pb-1.5 border-b transition ${
                        activeTab === 'envios'
                          ? 'text-black border-black font-medium'
                          : 'text-surface-400 border-transparent'
                      }`}
                    >
                      Envíos y cambios
                    </button>
                  </div>

                  <div className="text-xs text-surface-600 leading-relaxed font-light min-h-[70px]">
                    {activeTab === 'desc' && (
                      <div>
                        {product.description && <p className="mb-2">{product.description}</p>}
                        {product.details.length > 0 && (
                          <ul className="list-disc pl-4 space-y-1">
                            {product.details.map((d, i) => (
                              <li key={i}>{d}</li>
                            ))}
                          </ul>
                        )}
                      </div>
                    )}
                    {activeTab === 'cuidados' && (
                      <ul className="list-disc pl-4 space-y-1">
                        {product.careInstructions.map((c, i) => (
                          <li key={i}>{c}</li>
                        ))}
                      </ul>
                    )}
                    {activeTab === 'envios' && (
                      <div className="space-y-1.5">
                        <p>Envíos a todo Chile continental mediante Blue Express (preparación de 2 a 3 días hábiles).</p>
                        <p>Pago seguro con Mercado Pago.</p>
                        <p>Cambios y devoluciones disponibles según nuestra política oficial.</p>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Minimal Size Guide Modal */}
      {isSizeGuideOpen && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/70">
          <div className="bg-white max-w-lg w-full p-6 sm:p-8 border border-surface-200 shadow-2xl relative animate-fade-in">
            <button
              onClick={() => setIsSizeGuideOpen(false)}
              className="absolute top-4 right-4 p-1.5 text-surface-400 hover:text-black"
            >
              <X className="w-4 h-4" strokeWidth={1.5} />
            </button>
            <p className="text-[10px] uppercase tracking-[0.22em] text-surface-500 mb-1">
              Referencia en centímetros
            </p>
            <h3 className="text-2xl font-serif font-light text-black mb-5">
              Guía de Tallas
            </h3>

            <table className="w-full text-xs text-left">
              <thead className="border-b border-surface-200 text-[10px] uppercase tracking-[0.16em] text-surface-500">
                <tr>
                  <th className="py-2.5 pr-3 font-medium">Talla</th>
                  <th className="py-2.5 px-3 font-medium">Busto (cm)</th>
                  <th className="py-2.5 px-3 font-medium">Cintura (cm)</th>
                  <th className="py-2.5 pl-3 font-medium">Cadera (cm)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-surface-100 text-surface-700 font-light">
                <tr><td className="py-2.5 pr-3 font-medium text-black">XS (34)</td><td className="py-2.5 px-3">80 – 84</td><td className="py-2.5 px-3">60 – 64</td><td className="py-2.5 pl-3">88 – 92</td></tr>
                <tr><td className="py-2.5 pr-3 font-medium text-black">S (36)</td><td className="py-2.5 px-3">85 – 89</td><td className="py-2.5 px-3">65 – 69</td><td className="py-2.5 pl-3">93 – 97</td></tr>
                <tr><td className="py-2.5 pr-3 font-medium text-black">M (38)</td><td className="py-2.5 px-3">90 – 95</td><td className="py-2.5 px-3">70 – 75</td><td className="py-2.5 pl-3">98 – 103</td></tr>
                <tr><td className="py-2.5 pr-3 font-medium text-black">L (40)</td><td className="py-2.5 px-3">96 – 102</td><td className="py-2.5 px-3">76 – 82</td><td className="py-2.5 pl-3">104 – 110</td></tr>
                <tr><td className="py-2.5 pr-3 font-medium text-black">XL (42)</td><td className="py-2.5 px-3">103 – 110</td><td className="py-2.5 px-3">83 – 90</td><td className="py-2.5 pl-3">111 – 118</td></tr>
              </tbody>
            </table>

            <p className="mt-5 pt-4 border-t border-surface-200 text-[11px] text-surface-500 font-light">
              ¿Dudas con tu talla? Escríbenos por{' '}
              <a
                href={`https://wa.me/${t.whatsappNumber || '56976689003'}`}
                target="_blank"
                rel="noopener noreferrer"
                className="text-black underline underline-offset-4"
              >
                WhatsApp
              </a>{' '}
              y te ayudamos a elegir.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
