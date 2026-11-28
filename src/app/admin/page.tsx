'use client';

import React, { useEffect, useState, useRef } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { Order, Product } from '@/types';
import { formatCLP } from '@/lib/formatters';
import {
  ArrowLeft,
  RefreshCw,
  CheckCircle2,
  AlertCircle,
  Plus,
  Pencil,
  Trash2,
  Upload,
  CreditCard,
  Package,
  Layers,
  X,
  Check,
  Eye,
} from 'lucide-react';

interface CategoryItem {
  id: string;
  label: string;
}

export default function AdminPage() {
  const [activeTab, setActiveTab] = useState<'orders' | 'products' | 'categories' | 'payments'>('orders');

  // Orders State
  const [orders, setOrders] = useState<Order[]>([]);
  const [isOrdersLoading, setIsOrdersLoading] = useState(true);
  const [orderFilter, setOrderFilter] = useState<'all' | 'approved' | 'pending' | 'shipped'>('all');
  const [updatingOrderId, setUpdatingOrderId] = useState<string | null>(null);

  // Products State
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<CategoryItem[]>([]);
  const [isProductsLoading, setIsProductsLoading] = useState(true);
  const [isProductModalOpen, setIsProductModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);

  // Category State
  const [newCategoryLabel, setNewCategoryLabel] = useState('');
  const [categoryFeedback, setCategoryFeedback] = useState<string | null>(null);

  // Product Form State
  const [productForm, setProductForm] = useState<{
    id?: string;
    name: string;
    category: string;
    price: string;
    originalPrice: string;
    images: string[];
    sizes: string[];
    description: string;
    details: string;
    isBestSeller: boolean;
    isNewArrival: boolean;
    inStock: boolean;
  }>({
    name: '',
    category: 'vestidos',
    price: '',
    originalPrice: '',
    images: [''],
    sizes: ['XS', 'S', 'M', 'L'],
    description: '',
    details: '',
    isBestSeller: false,
    isNewArrival: true,
    inStock: true,
  });

  const [isUploadingImage, setIsUploadingImage] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Fetch orders
  const fetchOrders = () => {
    setIsOrdersLoading(true);
    fetch('/api/admin/orders')
      .then((res) => res.json())
      .then((data) => {
        if (data.orders) setOrders(data.orders);
      })
      .catch(console.error)
      .finally(() => setIsOrdersLoading(false));
  };

  // Fetch products and categories
  const fetchProductsAndCategories = () => {
    setIsProductsLoading(true);
    fetch('/api/admin/products')
      .then((res) => res.json())
      .then((data) => {
        if (data.products) setProducts(data.products);
        if (data.categories) setCategories(data.categories);
      })
      .catch(console.error)
      .finally(() => setIsProductsLoading(false));
  };

  useEffect(() => {
    fetchOrders();
    fetchProductsAndCategories();
  }, []);

  // Update order status
  const handleOrderStatusChange = async (orderId: string, newStatus: Order['status']) => {
    setUpdatingOrderId(orderId);
    try {
      const res = await fetch(`/api/orders/${orderId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus }),
      });
      if (res.ok) fetchOrders();
    } catch (e) {
      console.error(e);
    } finally {
      setUpdatingOrderId(null);
    }
  };

  // Open modal to add product
  const handleOpenAddProduct = () => {
    setEditingProduct(null);
    setProductForm({
      name: '',
      category: categories[1]?.id || 'vestidos',
      price: '',
      originalPrice: '',
      images: [''],
      sizes: ['XS', 'S', 'M', 'L'],
      description: '',
      details: '',
      isBestSeller: false,
      isNewArrival: true,
      inStock: true,
    });
    setIsProductModalOpen(true);
  };

  // Open modal to edit product
  const handleOpenEditProduct = (prod: Product) => {
    setEditingProduct(prod);
    setProductForm({
      id: prod.id,
      name: prod.name,
      category: prod.category,
      price: prod.price.toString(),
      originalPrice: prod.originalPrice ? prod.originalPrice.toString() : '',
      images: prod.images.length > 0 ? prod.images : [''],
      sizes: prod.sizes,
      description: prod.description || '',
      details: prod.details ? prod.details.join('\n') : '',
      isBestSeller: Boolean(prod.isBestSeller),
      isNewArrival: Boolean(prod.isNewArrival),
      inStock: prod.inStock !== false,
    });
    setIsProductModalOpen(true);
  };

  // Handle image upload from computer/phone
  const handleImageFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploadingImage(true);
    const formData = new FormData();
    formData.append('file', file);

    try {
      const res = await fetch('/api/admin/upload', {
        method: 'POST',
        body: formData,
      });
      const data = await res.json();
      if (data.url) {
        setProductForm((prev) => ({
          ...prev,
          images: [data.url, ...prev.images.filter((img) => img.trim() !== '')],
        }));
      } else {
        alert(data.error || 'Error al subir la imagen');
      }
    } catch (err) {
      alert('Error de conexión al subir la imagen');
    } finally {
      setIsUploadingImage(false);
    }
  };

  // Save product (Create or Edit)
  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!productForm.name || !productForm.price) {
      alert('Por favor ingresa al menos el nombre y el precio de la prenda.');
      return;
    }

    const categoryObj = categories.find((c) => c.id === productForm.category);
    const detailsArray = productForm.details
      .split('\n')
      .map((d) => d.trim())
      .filter((d) => d.length > 0);

    const productPayload: Product = {
      id: editingProduct?.id || `hachiko-${Date.now()}`,
      name: productForm.name,
      slug: productForm.name.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
      price: parseInt(productForm.price, 10) || 0,
      originalPrice: productForm.originalPrice ? parseInt(productForm.originalPrice, 10) : undefined,
      category: productForm.category as any,
      categoryLabel: categoryObj?.label || productForm.category,
      images: productForm.images.filter((img) => img.trim().length > 0),
      sizes: productForm.sizes as any,
      colors: editingProduct?.colors || [{ name: 'Negro', hex: '#000000' }, { name: 'Rojo', hex: '#DC2626' }],
      description: productForm.description,
      details: detailsArray,
      careInstructions: ['Lavar con agua fría', 'Secar a la sombra'],
      isNewArrival: productForm.isNewArrival,
      isBestSeller: productForm.isBestSeller,
      inStock: productForm.inStock,
      rating: editingProduct?.rating || 5.0,
      reviewsCount: editingProduct?.reviewsCount || 0,
      madeIn: 'Hecho en Chile',
    };

    if (productPayload.images.length === 0) {
      productPayload.images = [
        'https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?w=1000&auto=format&fit=crop&q=80',
      ];
    }

    try {
      const res = await fetch('/api/admin/products', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ product: productPayload }),
      });
      if (res.ok) {
        setIsProductModalOpen(false);
        fetchProductsAndCategories();
      } else {
        const data = await res.json();
        alert(data.error || 'Error al guardar la prenda');
      }
    } catch (err) {
      alert('Error de conexión al guardar la prenda');
    }
  };

  // Delete product
  const handleDeleteProduct = async (id: string, name: string) => {
    if (!confirm(`¿Estás segura de eliminar la prenda "${name}"? Esta acción no se puede deshacer.`)) {
      return;
    }

    try {
      const res = await fetch(`/api/admin/products?id=${id}`, {
        method: 'DELETE',
      });
      if (res.ok) {
        fetchProductsAndCategories();
      }
    } catch (err) {
      alert('Error al eliminar la prenda');
    }
  };

  // Add category
  const handleAddCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCategoryLabel.trim()) return;

    try {
      const res = await fetch('/api/admin/categories', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ label: newCategoryLabel }),
      });
      if (res.ok) {
        setNewCategoryLabel('');
        setCategoryFeedback('¡Categoría añadida con éxito!');
        setTimeout(() => setCategoryFeedback(null), 3000);
        fetchProductsAndCategories();
      }
    } catch (err) {
      alert('Error al añadir categoría');
    }
  };

  // Delete category
  const handleDeleteCategory = async (id: string, label: string) => {
    if (!confirm(`¿Eliminar la categoría "${label}"?`)) return;

    try {
      const res = await fetch(`/api/admin/categories?id=${id}`, {
        method: 'DELETE',
      });
      if (res.ok) {
        fetchProductsAndCategories();
      } else {
        alert('No se pudo eliminar la categoría.');
      }
    } catch (err) {
      alert('Error al eliminar la categoría');
    }
  };

  const totalSales = orders
    .filter((o) => o.status === 'approved' || o.status === 'shipped' || o.status === 'delivered')
    .reduce((sum, o) => sum + o.total, 0);

  const filteredOrders = orders.filter((o) => {
    if (orderFilter === 'all') return true;
    return o.status === orderFilter;
  });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-16">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-6 border-b border-surface-200 mb-8">
        <div>
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs text-surface-500 hover:text-black font-semibold transition mb-2"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Volver a la Tienda Hachiko</span>
          </Link>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl sm:text-3xl font-serif text-black">Panel de Administración</h1>
            <span className="bg-black text-white text-[10px] uppercase font-bold tracking-widest px-2.5 py-0.5 rounded-full">
              Dueña • Daniela Durán
            </span>
          </div>
        </div>

        <button
          onClick={() => {
            fetchOrders();
            fetchProductsAndCategories();
          }}
          className="px-4 py-2 bg-surface-100 hover:bg-black hover:text-white text-black text-xs font-bold uppercase tracking-wider rounded-full flex items-center gap-1.5 transition"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${isOrdersLoading || isProductsLoading ? 'animate-spin' : ''}`} />
          <span>Actualizar Datos</span>
        </button>
      </div>

      {/* Main Tabs Navigation */}
      <div className="flex gap-2 pb-6 border-b border-surface-200 mb-8 overflow-x-auto">
        <button
          onClick={() => setActiveTab('orders')}
          className={`flex items-center gap-2 px-5 py-2.5 rounded-full text-xs font-bold uppercase tracking-wider transition ${
            activeTab === 'orders' ? 'bg-black text-white shadow' : 'bg-surface-100 text-surface-600 hover:bg-surface-200'
          }`}
        >
          <Package className="w-4 h-4" />
          <span>Pedidos & Ventas ({orders.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('products')}
          className={`flex items-center gap-2 px-5 py-2.5 rounded-full text-xs font-bold uppercase tracking-wider transition ${
            activeTab === 'products' ? 'bg-black text-white shadow' : 'bg-surface-100 text-surface-600 hover:bg-surface-200'
          }`}
        >
          <Layers className="w-4 h-4" />
          <span>Prendas & Catálogo ({products.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('categories')}
          className={`flex items-center gap-2 px-5 py-2.5 rounded-full text-xs font-bold uppercase tracking-wider transition ${
            activeTab === 'categories' ? 'bg-black text-white shadow' : 'bg-surface-100 text-surface-600 hover:bg-surface-200'
          }`}
        >
          <span>🏷️ Categorías ({categories.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('payments')}
          className={`flex items-center gap-2 px-5 py-2.5 rounded-full text-xs font-bold uppercase tracking-wider transition ${
            activeTab === 'payments' ? 'bg-black text-white shadow' : 'bg-surface-100 text-surface-600 hover:bg-surface-200'
          }`}
        >
          <CreditCard className="w-4 h-4" />
          <span>Mercado Pago</span>
        </button>
      </div>

      {/* TAB 1: ORDERS & SALES */}
      {activeTab === 'orders' && (
        <div className="space-y-8 animate-fade-in">
          {/* KPI Stats */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white p-5 rounded-2xl border border-surface-200 shadow-sm">
              <span className="text-xs text-surface-500 uppercase tracking-wider font-bold">Ventas Aprobadas</span>
              <p className="text-2xl font-bold text-black mt-1">{formatCLP(totalSales)}</p>
              <span className="text-[11px] text-surface-600 font-medium">Mercado Pago / Webpay</span>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-surface-200 shadow-sm">
              <span className="text-xs text-surface-500 uppercase tracking-wider font-bold">Total de Pedidos</span>
              <p className="text-2xl font-bold text-black mt-1">{orders.length}</p>
              <span className="text-[11px] text-surface-400">Registrados en tienda</span>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-surface-200 shadow-sm">
              <span className="text-xs text-surface-500 uppercase tracking-wider font-bold">Por Despachar</span>
              <p className="text-2xl font-bold text-red-600 mt-1">
                {orders.filter((o) => o.status === 'approved' || o.status === 'in_process').length}
              </p>
              <span className="text-[11px] text-surface-500">Listos para empaque</span>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-surface-200 shadow-sm">
              <span className="text-xs text-surface-500 uppercase tracking-wider font-bold">Despachados / Entregados</span>
              <p className="text-2xl font-bold text-black mt-1">
                {orders.filter((o) => o.status === 'shipped' || o.status === 'delivered').length}
              </p>
              <span className="text-[11px] text-surface-400">En ruta o recibido</span>
            </div>
          </div>

          {/* Orders Table */}
          <div className="bg-white rounded-2xl border border-surface-200 shadow-sm overflow-hidden">
            <div className="p-4 border-b border-surface-200 flex gap-2">
              <button
                onClick={() => setOrderFilter('all')}
                className={`px-3 py-1 text-xs font-bold rounded-full ${
                  orderFilter === 'all' ? 'bg-black text-white' : 'bg-surface-100 text-surface-600'
                }`}
              >
                Todos ({orders.length})
              </button>
              <button
                onClick={() => setOrderFilter('approved')}
                className={`px-3 py-1 text-xs font-bold rounded-full ${
                  orderFilter === 'approved' ? 'bg-black text-white' : 'bg-surface-100 text-surface-600'
                }`}
              >
                Pagados ({orders.filter((o) => o.status === 'approved').length})
              </button>
              <button
                onClick={() => setOrderFilter('pending')}
                className={`px-3 py-1 text-xs font-bold rounded-full ${
                  orderFilter === 'pending' ? 'bg-black text-white' : 'bg-surface-100 text-surface-600'
                }`}
              >
                Pendientes ({orders.filter((o) => o.status === 'pending').length})
              </button>
            </div>

            {isOrdersLoading ? (
              <div className="p-12 text-center text-xs text-surface-500">Cargando pedidos...</div>
            ) : filteredOrders.length === 0 ? (
              <div className="p-12 text-center text-xs text-surface-500">No hay pedidos con este filtro.</div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-surface-100 text-black font-bold uppercase tracking-wider border-b border-surface-200">
                    <tr>
                      <th className="p-3.5">N° Orden</th>
                      <th className="p-3.5">Fecha</th>
                      <th className="p-3.5">Clienta & RUT</th>
                      <th className="p-3.5">Destino (Chile)</th>
                      <th className="p-3.5">Prendas</th>
                      <th className="p-3.5">Total</th>
                      <th className="p-3.5">Estado Pago</th>
                      <th className="p-3.5">Acción Envío</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-surface-200">
                    {filteredOrders.map((order) => (
                      <tr key={order.id} className="hover:bg-surface-50 transition">
                        <td className="p-3.5 font-mono font-bold text-black">{order.orderNumber}</td>
                        <td className="p-3.5 text-surface-500 whitespace-nowrap">
                          {new Date(order.date).toLocaleDateString('es-CL', {
                            day: '2-digit',
                            month: 'short',
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </td>
                        <td className="p-3.5">
                          <div className="font-bold text-black">
                            {order.customer.firstName} {order.customer.lastName}
                          </div>
                          <div className="text-[11px] text-surface-500 font-mono">{order.customer.rut}</div>
                          <div className="text-[11px] text-surface-400">
                            {order.customer.email} • {order.customer.phone}
                          </div>
                        </td>
                        <td className="p-3.5">
                          <div className="font-semibold text-black">{order.customer.commune}</div>
                          <div className="text-[11px] text-surface-500">{order.customer.address}</div>
                          <div className="text-[10px] text-surface-400">{order.customer.region}</div>
                        </td>
                        <td className="p-3.5">
                          <div className="space-y-1 max-w-xs">
                            {order.items.map((it, idx) => (
                              <div key={idx} className="text-[11px] text-surface-700">
                                <strong>{it.quantity}x</strong> {it.product.name} ({it.selectedSize})
                              </div>
                            ))}
                          </div>
                        </td>
                        <td className="p-3.5 font-bold text-black whitespace-nowrap">{formatCLP(order.total)}</td>
                        <td className="p-3.5 whitespace-nowrap">
                          <span
                            className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                              order.status === 'approved' || order.status === 'shipped' || order.status === 'delivered'
                                ? 'bg-black text-white'
                                : order.status === 'pending'
                                ? 'bg-surface-200 text-black'
                                : 'bg-red-600 text-white'
                            }`}
                          >
                            {order.status === 'approved' && <CheckCircle2 className="w-3 h-3 text-red-500" />}
                            {order.status === 'pending' && <AlertCircle className="w-3 h-3" />}
                            {order.status === 'approved'
                              ? 'Aprobado MP'
                              : order.status === 'pending'
                              ? 'Pendiente'
                              : order.status}
                          </span>
                        </td>
                        <td className="p-3.5 whitespace-nowrap">
                          <select
                            value={order.status}
                            disabled={updatingOrderId === order.id}
                            onChange={(e) => handleOrderStatusChange(order.id, e.target.value as any)}
                            className="text-xs bg-surface-50 border border-surface-300 rounded px-2 py-1 focus:outline-none focus:border-black font-semibold"
                          >
                            <option value="pending">Pendiente</option>
                            <option value="approved">Pagado (Aprobado)</option>
                            <option value="in_process">En preparación</option>
                            <option value="shipped">Despachado</option>
                            <option value="delivered">Entregado</option>
                            <option value="rejected">Rechazado</option>
                          </select>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: PRODUCTS MANAGER */}
      {activeTab === 'products' && (
        <div className="space-y-6 animate-fade-in">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-xl font-serif font-bold text-black">Catálogo de Prendas ({products.length})</h2>
              <p className="text-xs text-surface-500 mt-0.5">
                Crea nuevas prendas, edita precios, fotos, tallas y stock. Se actualiza en vivo en la tienda.
              </p>
            </div>

            <button
              onClick={handleOpenAddProduct}
              className="px-5 py-2.5 bg-black hover:bg-red-600 text-white text-xs font-bold uppercase tracking-wider rounded-full flex items-center gap-2 transition shadow-md"
            >
              <Plus className="w-4 h-4" />
              <span>Añadir Nueva Prenda</span>
            </button>
          </div>

          {/* Products List Table */}
          <div className="bg-white rounded-2xl border border-surface-200 shadow-sm overflow-hidden">
            {isProductsLoading ? (
              <div className="p-12 text-center text-xs text-surface-500">Cargando catálogo...</div>
            ) : products.length === 0 ? (
              <div className="p-12 text-center text-xs text-surface-500">No hay prendas registradas.</div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-surface-100 text-black font-bold uppercase tracking-wider border-b border-surface-200">
                    <tr>
                      <th className="p-3.5">Prenda</th>
                      <th className="p-3.5">Categoría</th>
                      <th className="p-3.5">Precio</th>
                      <th className="p-3.5">Tallas</th>
                      <th className="p-3.5">Estado</th>
                      <th className="p-3.5 text-right">Acciones</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-surface-200">
                    {products.map((prod) => (
                      <tr key={prod.id} className="hover:bg-surface-50 transition">
                        <td className="p-3.5">
                          <div className="flex items-center gap-3">
                            <div className="relative w-12 h-16 bg-surface-100 rounded-lg overflow-hidden flex-shrink-0 shadow-sm">
                              <Image src={prod.images[0]} alt={prod.name} fill className="object-cover" />
                            </div>
                            <div>
                              <h4 className="font-bold text-black uppercase tracking-wide">{prod.name}</h4>
                              <p className="text-[11px] text-surface-500 font-mono">ID: {prod.id}</p>
                            </div>
                          </div>
                        </td>
                        <td className="p-3.5 font-semibold text-surface-700 capitalize">
                          {prod.categoryLabel || prod.category}
                        </td>
                        <td className="p-3.5">
                          <span className="font-bold text-black">{formatCLP(prod.price)}</span>
                          {prod.originalPrice && (
                            <span className="text-surface-400 line-through text-[11px] ml-1.5">
                              {formatCLP(prod.originalPrice)}
                            </span>
                          )}
                        </td>
                        <td className="p-3.5">
                          <div className="flex gap-1 flex-wrap">
                            {prod.sizes.map((s) => (
                              <span key={s} className="px-1.5 py-0.5 bg-surface-100 text-black rounded text-[10px] font-bold">
                                {s}
                              </span>
                            ))}
                          </div>
                        </td>
                        <td className="p-3.5">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                              prod.inStock ? 'bg-black text-white' : 'bg-red-100 text-red-700'
                            }`}
                          >
                            {prod.inStock ? 'En Stock' : 'Agotado'}
                          </span>
                        </td>
                        <td className="p-3.5 text-right">
                          <div className="flex items-center justify-end gap-2">
                            <button
                              onClick={() => handleOpenEditProduct(prod)}
                              className="p-1.5 bg-surface-100 hover:bg-black hover:text-white rounded-full transition"
                              title="Editar prenda"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => handleDeleteProduct(prod.id, prod.name)}
                              className="p-1.5 bg-surface-100 hover:bg-red-600 hover:text-white text-surface-500 rounded-full transition"
                              title="Eliminar prenda"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 3: CATEGORIES MANAGER */}
      {activeTab === 'categories' && (
        <div className="space-y-8 animate-fade-in max-w-3xl">
          <div>
            <h2 className="text-xl font-serif font-bold text-black">Gestión de Categorías</h2>
            <p className="text-xs text-surface-500 mt-0.5">
              Añade nuevas colecciones o categorías de ropa. Se mostrarán inmediatamente en el menú y filtros.
            </p>
          </div>

          {/* Add Category Form */}
          <form onSubmit={handleAddCategory} className="bg-white p-6 rounded-2xl border border-surface-200 shadow-sm space-y-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-black">Añadir Nueva Categoría</h3>
            <div className="flex gap-3">
              <input
                type="text"
                required
                placeholder="Ej: Enterizos, Accesorios, Faldas de Fiesta..."
                value={newCategoryLabel}
                onChange={(e) => setNewCategoryLabel(e.target.value)}
                className="flex-1 text-xs px-4 py-2.5 bg-surface-50 border border-surface-300 rounded-full focus:outline-none focus:border-black font-semibold"
              />
              <button
                type="submit"
                className="px-6 py-2.5 bg-black hover:bg-red-600 text-white text-xs font-bold uppercase tracking-wider rounded-full transition"
              >
                Añadir
              </button>
            </div>
            {categoryFeedback && <p className="text-xs text-emerald-600 font-semibold">{categoryFeedback}</p>}
          </form>

          {/* Categories List */}
          <div className="bg-white rounded-2xl border border-surface-200 shadow-sm overflow-hidden">
            <div className="p-4 bg-surface-100 border-b border-surface-200 font-bold uppercase text-xs text-black">
              Categorías Activas
            </div>
            <ul className="divide-y divide-surface-200">
              {categories.map((cat) => (
                <li key={cat.id} className="p-4 flex items-center justify-between text-xs hover:bg-surface-50 transition">
                  <div>
                    <span className="font-bold text-black text-sm">{cat.label}</span>
                    <span className="text-surface-400 text-[11px] ml-2 font-mono">({cat.id})</span>
                  </div>
                  {cat.id !== 'todos' && (
                    <button
                      onClick={() => handleDeleteCategory(cat.id, cat.label)}
                      className="p-1.5 text-surface-400 hover:text-red-600 hover:bg-surface-100 rounded-full transition"
                      title="Eliminar categoría"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}

      {/* TAB 4: MERCADO PAGO SETTINGS */}
      {activeTab === 'payments' && (
        <div className="max-w-2xl bg-white p-8 rounded-2xl border border-surface-200 shadow-sm space-y-6 animate-fade-in">
          <div className="flex items-center gap-3 pb-4 border-b border-surface-200">
            <div className="p-3 bg-black text-white rounded-full">
              <CreditCard className="w-6 h-6 text-red-500" />
            </div>
            <div>
              <h2 className="text-lg font-serif font-bold text-black">Mercado Pago Chile</h2>
              <p className="text-xs text-surface-500">Pasarela oficial para recibir pagos con tarjetas y cuotas sin interés.</p>
            </div>
          </div>

          <div className="space-y-4 text-xs text-surface-600 leading-relaxed">
            <div className="p-4 bg-surface-50 rounded-xl space-y-2">
              <div className="flex items-center justify-between font-bold text-black text-sm">
                <span>Estado de la Pasarela:</span>
                <span className="bg-black text-white px-2.5 py-1 rounded-full text-[11px] font-bold">
                  🟢 Operativa & Cifrada
                </span>
              </div>
              <p>
                La tienda genera preferencias automáticas en <strong>Pesos Chilenos (CLP)</strong> con comprobante oficial y enlace a Webpay / Mercado Pago.
              </p>
            </div>

            <div className="pt-2">
              <h4 className="font-bold text-black uppercase tracking-wider mb-2">Para Conectar tus Credenciales de Producción:</h4>
              <p className="mb-3">
                1. Ingresa a tu cuenta de <a href="https://www.mercadopago.cl/developers/panel/app" target="_blank" rel="noreferrer" className="text-red-600 font-bold underline">Mercado Pago Developers Chile</a>.
              </p>
              <p className="mb-3">
                2. Copia tus credenciales de producción (o de pruebas) y colócalas en el archivo <code>.env.local</code> (o en las variables de entorno de Vercel):
              </p>
              <div className="bg-black text-white p-4 rounded-xl font-mono text-[11px] select-all space-y-1">
                <div>MERCADOPAGO_ACCESS_TOKEN=APP_USR-tu-access-token-aqui</div>
                <div>NEXT_PUBLIC_MERCADOPAGO_PUBLIC_KEY=APP_USR-tu-public-key-aqui</div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: ADD / EDIT PRODUCT */}
      {isProductModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm overflow-y-auto">
          <div className="bg-white max-w-2xl w-full p-6 sm:p-8 rounded-3xl shadow-2xl relative my-8 max-h-[90vh] overflow-y-auto animate-fade-in">
            <button
              onClick={() => setIsProductModalOpen(false)}
              className="absolute top-5 right-5 p-2 text-surface-400 hover:text-black rounded-full"
            >
              <X className="w-5 h-5" />
            </button>

            <h3 className="text-xl font-serif font-bold text-black mb-1">
              {editingProduct ? 'Editar Prenda' : 'Añadir Nueva Prenda'}
            </h3>
            <p className="text-xs text-surface-500 mb-6">
              Completa los datos de la prenda. Se publicará inmediatamente en la tienda.
            </p>

            <form onSubmit={handleSaveProduct} className="space-y-4 text-xs">
              {/* Name */}
              <div>
                <label className="block font-bold text-black uppercase tracking-wider mb-1">
                  Nombre de la Prenda *
                </label>
                <input
                  type="text"
                  required
                  placeholder="Ej: Vestido Gala Carmesí"
                  value={productForm.name}
                  onChange={(e) => setProductForm({ ...productForm, name: e.target.value })}
                  className="w-full px-4 py-2.5 bg-surface-50 border border-surface-300 rounded-xl focus:outline-none focus:border-black font-semibold text-black"
                />
              </div>

              {/* Category & Prices */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-bold text-black uppercase tracking-wider mb-1">
                    Categoría *
                  </label>
                  <select
                    value={productForm.category}
                    onChange={(e) => setProductForm({ ...productForm, category: e.target.value })}
                    className="w-full px-3 py-2.5 bg-surface-50 border border-surface-300 rounded-xl focus:outline-none focus:border-black font-semibold text-black"
                  >
                    {categories.filter((c) => c.id !== 'todos').map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-black uppercase tracking-wider mb-1">
                    Precio Venta (CLP) *
                  </label>
                  <input
                    type="number"
                    required
                    placeholder="34990"
                    value={productForm.price}
                    onChange={(e) => setProductForm({ ...productForm, price: e.target.value })}
                    className="w-full px-3 py-2.5 bg-surface-50 border border-surface-300 rounded-xl focus:outline-none focus:border-black font-bold text-black"
                  />
                </div>

                <div>
                  <label className="block font-bold text-surface-500 uppercase tracking-wider mb-1">
                    Precio Original (Tachado)
                  </label>
                  <input
                    type="number"
                    placeholder="42990"
                    value={productForm.originalPrice}
                    onChange={(e) => setProductForm({ ...productForm, originalPrice: e.target.value })}
                    className="w-full px-3 py-2.5 bg-surface-50 border border-surface-300 rounded-xl focus:outline-none focus:border-black font-medium text-surface-700"
                  />
                </div>
              </div>

              {/* Image Upload */}
              <div className="p-4 bg-surface-50 rounded-2xl space-y-3">
                <label className="block font-bold text-black uppercase tracking-wider">
                  Foto de la Prenda
                </label>

                <div className="flex items-center gap-3">
                  <input
                    type="file"
                    ref={fileInputRef}
                    accept="image/*"
                    onChange={handleImageFileChange}
                    className="hidden"
                  />
                  <button
                    type="button"
                    disabled={isUploadingImage}
                    onClick={() => fileInputRef.current?.click()}
                    className="px-4 py-2 bg-black hover:bg-surface-800 text-white rounded-full font-bold text-xs uppercase tracking-wider flex items-center gap-2 transition disabled:opacity-50"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>{isUploadingImage ? 'Subiendo imagen...' : 'Subir Imagen desde mi dispositivo'}</span>
                  </button>
                  <span className="text-[11px] text-surface-400">o pega la URL abajo</span>
                </div>

                <input
                  type="text"
                  placeholder="URL de imagen (https://...)"
                  value={productForm.images[0] || ''}
                  onChange={(e) => setProductForm({ ...productForm, images: [e.target.value] })}
                  className="w-full px-3 py-2 bg-white border border-surface-300 rounded-xl text-xs font-mono"
                />

                {productForm.images[0] && (
                  <div className="relative w-20 h-24 bg-surface-200 rounded-xl overflow-hidden shadow-sm mt-2">
                    <Image src={productForm.images[0]} alt="Vista previa" fill className="object-cover" />
                  </div>
                )}
              </div>

              {/* Sizes selection */}
              <div>
                <label className="block font-bold text-black uppercase tracking-wider mb-1.5">
                  Tallas Disponibles
                </label>
                <div className="flex gap-2 flex-wrap">
                  {['XS', 'S', 'M', 'L', 'XL', '35', '36', '37', '38', '39', '40'].map((sz) => {
                    const isSelected = productForm.sizes.includes(sz);
                    return (
                      <button
                        type="button"
                        key={sz}
                        onClick={() => {
                          setProductForm((prev) => ({
                            ...prev,
                            sizes: isSelected ? prev.sizes.filter((s) => s !== sz) : [...prev.sizes, sz],
                          }));
                        }}
                        className={`px-3 py-1 rounded-full text-xs font-bold transition ${
                          isSelected ? 'bg-black text-white shadow' : 'bg-surface-100 text-surface-600 hover:bg-surface-200'
                        }`}
                      >
                        {sz}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Description & Details */}
              <div>
                <label className="block font-bold text-black uppercase tracking-wider mb-1">
                  Descripción
                </label>
                <textarea
                  rows={3}
                  placeholder="Describe la tela, caída, calce y ocasión..."
                  value={productForm.description}
                  onChange={(e) => setProductForm({ ...productForm, description: e.target.value })}
                  className="w-full px-3 py-2 bg-surface-50 border border-surface-300 rounded-xl focus:outline-none focus:border-black font-normal"
                />
              </div>

              <div>
                <label className="block font-bold text-black uppercase tracking-wider mb-1">
                  Puntos Clave / Detalles (uno por línea)
                </label>
                <textarea
                  rows={2}
                  placeholder="Escote asimétrico&#10;Varillas flexibles de soporte&#10;Hecho a mano en Chile"
                  value={productForm.details}
                  onChange={(e) => setProductForm({ ...productForm, details: e.target.value })}
                  className="w-full px-3 py-2 bg-surface-50 border border-surface-300 rounded-xl focus:outline-none focus:border-black font-normal"
                />
              </div>

              {/* Toggles */}
              <div className="flex gap-6 pt-2">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={productForm.inStock}
                    onChange={(e) => setProductForm({ ...productForm, inStock: e.target.checked })}
                    className="w-4 h-4 rounded text-black"
                  />
                  <span className="font-semibold text-black">¿En Stock?</span>
                </label>

                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={productForm.isBestSeller}
                    onChange={(e) => setProductForm({ ...productForm, isBestSeller: e.target.checked })}
                    className="w-4 h-4 rounded text-black"
                  />
                  <span className="font-semibold text-black">¿Destacar como Favorito?</span>
                </label>

                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={productForm.isNewArrival}
                    onChange={(e) => setProductForm({ ...productForm, isNewArrival: e.target.checked })}
                    className="w-4 h-4 rounded text-black"
                  />
                  <span className="font-semibold text-black">¿Nuevo Ingreso?</span>
                </label>
              </div>

              {/* Submit CTA */}
              <div className="pt-4 border-t border-surface-200 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setIsProductModalOpen(false)}
                  className="px-5 py-2.5 rounded-full text-surface-600 hover:bg-surface-100 font-bold text-xs uppercase tracking-wider"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-6 py-2.5 bg-black hover:bg-red-600 text-white rounded-full font-bold text-xs uppercase tracking-wider transition shadow-lg"
                >
                  Guardar Prenda
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
