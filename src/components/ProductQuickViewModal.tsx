'use client';

import React, { useState } from 'react';
import Image from 'next/image';
import { useCart } from '@/context/CartContext';
import { formatCLP, getInstallments } from '@/lib/formatters';
import { X, ShieldCheck, Truck, RefreshCw, Ruler, ShoppingBag } from 'lucide-react';

export function ProductQuickViewModal() {
  const { quickViewProduct, setQuickViewProduct, addItem } = useCart();
  const [selectedImageIndex, setSelectedImageIndex] = useState(0);
  const [selectedSize, setSelectedSize] = useState<string>('');
  const [selectedColor, setSelectedColor] = useState<{ name: string; hex: string } | null>(null);
  const [quantity, setQuantity] = useState(1);
  const [isSizeGuideOpen, setIsSizeGuideOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<'desc' | 'cuidados' | 'envios'>('desc');

  if (!quickViewProduct) return null;

  const product = quickViewProduct;
  const currentSize = selectedSize || product.sizes[0];
  const currentColor = selectedColor || product.colors[0];
  const installments = getInstallments(product.price, 3);

  const handleAddToCart = () => {
    addItem(product, currentSize, currentColor, quantity);
    setQuickViewProduct(null);
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/75 backdrop-blur-sm transition-opacity"
        onClick={() => setQuickViewProduct(null)}
      />

      <div className="min-h-full flex items-center justify-center p-3 sm:p-5 text-center">
        {/* Soft rounded dialog */}
        <div className="relative bg-white w-full max-w-4xl text-left shadow-2xl rounded-3xl overflow-hidden my-6 animate-fade-in">
          {/* Close button */}
          <button
            onClick={() => setQuickViewProduct(null)}
            className="absolute top-5 right-5 z-20 p-2.5 bg-white/90 hover:bg-surface-100 rounded-full text-black transition shadow"
            aria-label="Cerrar modal"
          >
            <X className="w-5 h-5" />
          </button>

          <div className="grid grid-cols-1 md:grid-cols-2">
            {/* Gallery Column */}
            <div className="bg-surface-50 p-6 flex flex-col justify-between">
              <div className="relative aspect-[3/4] w-full overflow-hidden rounded-2xl bg-surface-200">
                <Image
                  src={product.images[selectedImageIndex] || product.images[0]}
                  alt={product.name}
                  fill
                  className="object-cover object-center"
                />
              </div>

              {/* Thumbnails */}
              {product.images.length > 1 && (
                <div className="flex gap-2.5 mt-4">
                  {product.images.map((img, idx) => (
                    <button
                      key={idx}
                      onClick={() => setSelectedImageIndex(idx)}
                      className={`relative w-16 h-20 rounded-xl overflow-hidden transition ${
                        selectedImageIndex === idx ? 'ring-2 ring-black scale-105' : 'opacity-60 hover:opacity-100'
                      }`}
                    >
                      <Image src={img} alt="Thumbnail" fill className="object-cover" />
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Product Details Column */}
            <div className="p-6 sm:p-8 flex flex-col justify-between overflow-y-auto max-h-[85vh]">
              <div>
                <div className="flex items-center gap-2 mb-2">
                  <span className="text-[10px] uppercase font-bold tracking-widest text-red-600 bg-red-50 px-3 py-1 rounded-full">
                    {product.madeIn || 'Diseño de Autor'}
                  </span>
                  <span className="text-xs text-surface-500">★ {product.rating} ({product.reviewsCount} clientas)</span>
                </div>

                <h2 className="text-2xl sm:text-3xl font-serif text-black mb-2">
                  {product.name}
                </h2>

                <div className="flex items-baseline gap-3 mb-4">
                  <span className="text-2xl font-bold text-black">{formatCLP(product.price)}</span>
                  {product.originalPrice && (
                    <span className="text-sm text-surface-400 line-through">
                      {formatCLP(product.originalPrice)}
                    </span>
                  )}
                </div>

                {/* Soft Mercado Pago Pill */}
                <div className="bg-surface-50 p-3.5 rounded-2xl text-xs text-surface-800 flex items-center justify-between mb-5">
                  <div className="flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-red-600" />
                    <span>Paga en <strong>3 cuotas de {formatCLP(installments.amount)}</strong> sin interés</span>
                  </div>
                  <span className="text-[10px] font-bold text-black tracking-wider">MERCADO PAGO</span>
                </div>

                {/* Color Selector */}
                <div className="mb-4">
                  <label className="text-xs font-bold uppercase text-surface-800 tracking-wider block mb-2">
                    Color: <span className="text-surface-500 font-normal">{currentColor.name}</span>
                  </label>
                  <div className="flex items-center gap-2">
                    {product.colors.map((c) => (
                      <button
                        key={c.name}
                        onClick={() => setSelectedColor(c)}
                        className={`w-7 h-7 rounded-full border-2 transition-transform ${
                          currentColor.name === c.name
                            ? 'ring-2 ring-black ring-offset-2 scale-110'
                            : 'border-surface-300'
                        }`}
                        style={{ backgroundColor: c.hex }}
                        title={c.name}
                      />
                    ))}
                  </div>
                </div>

                {/* Size Selector */}
                <div className="mb-6">
                  <div className="flex items-center justify-between mb-2">
                    <label className="text-xs font-bold uppercase text-surface-800 tracking-wider">
                      Talla: <span className="text-surface-500 font-normal">{currentSize}</span>
                    </label>
                    <button
                      onClick={() => setIsSizeGuideOpen(true)}
                      className="text-xs text-surface-500 hover:text-red-600 flex items-center gap-1 underline font-medium"
                    >
                      <Ruler className="w-3.5 h-3.5" />
                      <span>Guía de Tallas (cm)</span>
                    </button>
                  </div>
                  <div className="flex items-center gap-2">
                    {product.sizes.map((s) => (
                      <button
                        key={s}
                        onClick={() => setSelectedSize(s)}
                        className={`w-11 h-11 text-xs font-bold rounded-full transition ${
                          currentSize === s
                            ? 'bg-black text-white shadow'
                            : 'bg-surface-100 text-surface-800 hover:bg-surface-200'
                        }`}
                      >
                        {s}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Quantity & Add to Cart */}
                <div className="flex items-center gap-3 mb-6">
                  <div className="flex items-center bg-surface-100 rounded-full px-2 py-1">
                    <button
                      onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                      className="w-8 h-10 text-sm text-surface-600 hover:text-black font-bold flex items-center justify-center"
                    >
                      -
                    </button>
                    <span className="w-8 text-center text-sm font-bold text-black">
                      {quantity}
                    </span>
                    <button
                      onClick={() => setQuantity((q) => Math.min(10, q + 1))}
                      className="w-8 h-10 text-sm text-surface-600 hover:text-black font-bold flex items-center justify-center"
                    >
                      +
                    </button>
                  </div>

                  <button
                    onClick={handleAddToCart}
                    className="flex-1 bg-black text-white h-12 px-6 rounded-full font-bold text-xs uppercase tracking-widest hover:bg-red-600 transition flex items-center justify-center gap-2 shadow-lg group"
                  >
                    <ShoppingBag className="w-4 h-4 group-hover:scale-110 transition-transform" />
                    <span>Agregar a la Bolsa</span>
                  </button>
                </div>

                {/* Tabs */}
                <div className="pt-4 border-t border-surface-100">
                  <div className="flex gap-4 text-xs font-bold uppercase tracking-wider mb-3">
                    <button
                      onClick={() => setActiveTab('desc')}
                      className={`pb-1.5 transition ${
                        activeTab === 'desc' ? 'text-black border-b-2 border-black' : 'text-surface-400'
                      }`}
                    >
                      Descripción
                    </button>
                    <button
                      onClick={() => setActiveTab('cuidados')}
                      className={`pb-1.5 transition ${
                        activeTab === 'cuidados' ? 'text-black border-b-2 border-black' : 'text-surface-400'
                      }`}
                    >
                      Cuidados
                    </button>
                    <button
                      onClick={() => setActiveTab('envios')}
                      className={`pb-1.5 transition ${
                        activeTab === 'envios' ? 'text-black border-b-2 border-black' : 'text-surface-400'
                      }`}
                    >
                      Envíos & Cambios
                    </button>
                  </div>

                  <div className="text-xs text-surface-600 leading-relaxed min-h-[70px]">
                    {activeTab === 'desc' && (
                      <div>
                        <p className="mb-2">{product.description}</p>
                        <ul className="list-disc pl-4 space-y-1">
                          {product.details.map((d, i) => (
                            <li key={i}>{d}</li>
                          ))}
                        </ul>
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
                      <div className="space-y-1.5 text-surface-600">
                        <p>🚚 <strong>Envíos solo por Blue Express:</strong> Despachos a domicilio o Punto Blue Express en todo Chile.</p>
                        <p>💳 <strong>Pago por Mercado Pago:</strong> Débito, crédito (hasta 6 cuotas sin interés) y compra protegida.</p>
                        <p>🔄 <strong>Políticas de Cambios & Devoluciones:</strong> 30 días para cambios y garantía legal chilena.</p>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Trust Badges */}
              <div className="mt-4 pt-3 flex items-center justify-between text-[11px] text-surface-400">
                <span className="flex items-center gap-1">
                  <ShieldCheck className="w-3.5 h-3.5 text-black" /> Pago 100% Protegido
                </span>
                <span className="flex items-center gap-1">
                  <Truck className="w-3.5 h-3.5 text-black" /> Envío Asegurado
                </span>
                <span className="flex items-center gap-1">
                  <RefreshCw className="w-3.5 h-3.5 text-black" /> Garantía Hachiko
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Size Guide Modal */}
      {isSizeGuideOpen && (
        <div className="fixed inset-0 z-60 flex items-center justify-center p-4 bg-black/80">
          <div className="bg-white max-w-lg w-full p-6 rounded-3xl shadow-2xl relative animate-fade-in">
            <button
              onClick={() => setIsSizeGuideOpen(false)}
              className="absolute top-4 right-4 p-2 text-surface-400 hover:text-black rounded-full"
            >
              <X className="w-5 h-5" />
            </button>
            <h3 className="text-xl font-serif text-black mb-1">Guía de Tallas Hachiko</h3>
            <p className="text-xs text-surface-500 mb-4">Medidas anatómicas en centímetros para confección chilena.</p>

            <table className="w-full text-xs text-left">
              <thead className="bg-surface-100 text-black font-bold uppercase">
                <tr>
                  <th className="p-2.5 rounded-l-lg">Talla</th>
                  <th className="p-2.5">Busto (cm)</th>
                  <th className="p-2.5">Cintura (cm)</th>
                  <th className="p-2.5 rounded-r-lg">Cadera (cm)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-surface-100">
                <tr><td className="p-2.5 font-bold">XS (34)</td><td className="p-2.5">80 - 84</td><td className="p-2.5">60 - 64</td><td className="p-2.5">88 - 92</td></tr>
                <tr><td className="p-2.5 font-bold">S (36)</td><td className="p-2.5">85 - 89</td><td className="p-2.5">65 - 69</td><td className="p-2.5">93 - 97</td></tr>
                <tr><td className="p-2.5 font-bold">M (38)</td><td className="p-2.5">90 - 95</td><td className="p-2.5">70 - 75</td><td className="p-2.5">98 - 103</td></tr>
                <tr><td className="p-2.5 font-bold">L (40)</td><td className="p-2.5">96 - 102</td><td className="p-2.5">76 - 82</td><td className="p-2.5">104 - 110</td></tr>
                <tr><td className="p-2.5 font-bold">XL (42)</td><td className="p-2.5">103 - 110</td><td className="p-2.5">83 - 90</td><td className="p-2.5">111 - 118</td></tr>
              </tbody>
            </table>

            <div className="mt-4 p-3 bg-surface-50 rounded-2xl text-[11px] text-surface-600">
              💡 <em>¿Tienes dudas con tu talla? Escríbenos a nuestro WhatsApp y te asesoramos con cariño según tus medidas.</em>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
