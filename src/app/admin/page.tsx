'use client';

import React, { useEffect, useState, useRef, useCallback } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { Order, Product, SiteTexts, Review } from '@/types';
import { formatCLP } from '@/lib/formatters';
import { parseInstagramPostUrl } from '@/lib/instagram';
import {
  HACHIKO_FIXED_COLORS,
  COLOR_GROUPS,
  matchFixedColor,
  normalizeProductColors,
} from '@/data/colors';
import { HACHIKO_ADMIN_SIZES, HACHIKO_STANDARD_SIZES } from '@/data/size-guide';
import { useSiteTexts, useRefreshSiteTexts } from '@/context/SiteTextsContext';
import {
  ArrowLeft,
  RefreshCw,
  CheckCircle2,
  AlertCircle,
  Plus,
  Pencil,
  Trash2,
  Upload,
  Package,
  Layers,
  X,
  Lock,
  LogOut,
  Search,
  Check,
  Truck,
  FileText,
  RotateCcw,
  Star,
  ExternalLink,
  Mail,
  ArrowRight,
  FileDown,
  Instagram,
  ChevronUp,
  ChevronDown,
} from 'lucide-react';

interface CategoryItem {
  id: string;
  label: string;
}

interface SystemStatus {
  trackingConfigured?: boolean;
}

export default function AdminPage() {
  // Auth state
  const [isCheckingAuth, setIsCheckingAuth] = useState(true);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [loginPassword, setLoginPassword] = useState('');
  const [loginError, setLoginError] = useState<string | null>(null);
  const [isLoggingIn, setIsLoggingIn] = useState(false);

  const [activeTab, setActiveTab] = useState<'orders' | 'products' | 'categories' | 'texts' | 'reviews'>('products');
  const [reviews, setReviews] = useState<Review[]>([]);
  const [isUploadingSiteAsset, setIsUploadingSiteAsset] = useState<string | null>(null);
  const defaultSiteTexts = useSiteTexts();
  const refreshGlobalSiteTexts = useRefreshSiteTexts();
  const [siteTextsForm, setSiteTextsForm] = useState<SiteTexts>(defaultSiteTexts);
  const siteTextsFormRef = useRef<SiteTexts>(defaultSiteTexts);
  useEffect(() => {
    siteTextsFormRef.current = siteTextsForm;
  }, [siteTextsForm]);
  const [newInstagramPostUrl, setNewInstagramPostUrl] = useState('');
  const [instagramPostError, setInstagramPostError] = useState<string | null>(null);
  const [uploadingInstagramVideoUrl, setUploadingInstagramVideoUrl] = useState<string | null>(null);
  const [instagramPostMeta, setInstagramPostMeta] = useState<
    Record<string, { slideCount: number; hasVideo: boolean; copyrightBlocked: boolean; hasCustomVideo?: boolean }>
  >({});
  const [isSavingTexts, setIsSavingTexts] = useState(false);
  const [textsFeedback, setTextsFeedback] = useState<{ text: string; isError?: boolean } | null>(null);
  const [systemStatus, setSystemStatus] = useState<SystemStatus>({
    trackingConfigured: false,
  });

  // Orders State
  const [orders, setOrders] = useState<Order[]>([]);
  const [isOrdersLoading, setIsOrdersLoading] = useState(false);
  const [isSyncingTracking, setIsSyncingTracking] = useState(false);
  const [orderFilter, setOrderFilter] = useState<
    | 'all'
    | 'approved'
    | 'in_process'
    | 'ready_to_ship'
    | 'pending'
    | 'shipped'
    | 'out_for_delivery'
    | 'ready_for_pickup'
    | 'delivered'
  >('all');
  const [updatingOrderId, setUpdatingOrderId] = useState<string | null>(null);
  const [orderFeedback, setOrderFeedback] = useState<{ text: string; isError?: boolean } | null>(null);
  const [trackingModalOrder, setTrackingModalOrder] = useState<Order | null>(null);
  const [trackingModalError, setTrackingModalError] = useState<string | null>(null);
  const [trackingForm, setTrackingForm] = useState<{
    status: Order['status'];
    trackingNumber: string;
    trackingCarrier: string;
    trackingUrl: string;
    pickupInstructions: string;
    notifyCustomer: boolean;
  }>({
    status: 'shipped',
    trackingNumber: '',
    trackingCarrier: 'Blue Express',
    trackingUrl: '',
    pickupInstructions: '',
    notifyCustomer: true,
  });
  const [isSavingTracking, setIsSavingTracking] = useState(false);

  // Products State
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<CategoryItem[]>([]);
  const [isProductsLoading, setIsProductsLoading] = useState(false);
  const [productSearch, setProductSearch] = useState('');
  const [productCatFilter, setProductCatFilter] = useState('todos');
  const [isProductModalOpen, setIsProductModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [isSavingProduct, setIsSavingProduct] = useState(false);

  // Category State
  const [newCategoryLabel, setNewCategoryLabel] = useState('');
  const [editingCatId, setEditingCatId] = useState<string | null>(null);
  const [editingCatLabel, setEditingCatLabel] = useState('');
  const [categoryFeedback, setCategoryFeedback] = useState<{ text: string; isError?: boolean } | null>(null);

  // Product Form State
  const [productForm, setProductForm] = useState<{
    id?: string;
    name: string;
    category: string;
    price: string;
    originalPrice: string;
    images: string[];
    sizes: string[];
    colors: { name: string; hex: string }[];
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
    images: [],
    sizes: ['XS', 'S', 'M', 'L'],
    colors: [{ name: 'Negro', hex: '#0A0A0A' }],
    description: '',
    details: '',
    isBestSeller: false,
    isNewArrival: true,
    inStock: true,
  });

  const [newImageUrl, setNewImageUrl] = useState('');
  const [newPaletteColorName, setNewPaletteColorName] = useState('');
  const [newPaletteColorHex, setNewPaletteColorHex] = useState('#B81D24');
  const [isSavingPaletteColor, setIsSavingPaletteColor] = useState(false);
  const [paletteColorFeedback, setPaletteColorFeedback] = useState<{
    text: string;
    isError?: boolean;
  } | null>(null);
  const [isUploadingImage, setIsUploadingImage] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Fetch orders
  const fetchOrders = useCallback(() => {
    setIsOrdersLoading(true);
    fetch('/api/admin/orders')
      .then((res) => {
        if (res.status === 401) {
          setIsAuthenticated(false);
          return null;
        }
        return res.json();
      })
      .then((data) => {
        if (!data) return;
        if (data.orders) setOrders(data.orders);
        if (data.status) setSystemStatus({ trackingConfigured: Boolean(data.status.trackingConfigured) });
      })
      .catch(console.error)
      .finally(() => setIsOrdersLoading(false));
  }, []);

  // Fetch products and categories
  const fetchProductsAndCategories = useCallback(() => {
    setIsProductsLoading(true);
    fetch('/api/admin/products')
      .then((res) => {
        if (res.status === 401) {
          setIsAuthenticated(false);
          return null;
        }
        return res.json();
      })
      .then((data) => {
        if (!data) return;
        if (data.products) setProducts(data.products);
        if (data.categories) setCategories(data.categories);
      })
      .catch(console.error)
      .finally(() => setIsProductsLoading(false));
  }, []);

  const fetchInstagramPostMeta = useCallback(() => {
    fetch(`/api/instagram/posts?t=${Date.now()}`, { cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!Array.isArray(data?.posts)) return;
        const map: Record<
          string,
          { slideCount: number; hasVideo: boolean; copyrightBlocked: boolean; hasCustomVideo?: boolean }
        > = {};
        for (const p of data.posts) {
          if (!p?.canonicalUrl) continue;
          const slides = Array.isArray(p.slides) ? p.slides : [];
          map[p.canonicalUrl] = {
            slideCount: slides.length,
            hasVideo: slides.some((s: { kind?: string }) => s?.kind === 'video'),
            copyrightBlocked: Boolean(p.copyrightBlocked),
            hasCustomVideo: Boolean(p.hasCustomVideo),
          };
        }
        setInstagramPostMeta(map);
      })
      .catch(() => null);
  }, []);

  // Fetch site texts (no-store + cache bust so Daniela always edits the freshest copy)
  const fetchSiteTexts = useCallback(() => {
    fetch(`/api/admin/site-texts?t=${Date.now()}`, { cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.texts) {
          siteTextsFormRef.current = data.texts;
          setSiteTextsForm(data.texts);
        }
      })
      .catch(console.error);
    fetchInstagramPostMeta();
  }, [fetchInstagramPostMeta]);

  // Fetch real customer reviews
  const fetchReviews = useCallback(() => {
    fetch('/api/admin/reviews')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (Array.isArray(data?.reviews)) setReviews(data.reviews);
      })
      .catch(console.error);
  }, []);

  const handleDeleteReview = async (id: string) => {
    if (!confirm('¿Eliminar esta opinión de la tienda?')) return;
    try {
      const res = await fetch(`/api/admin/reviews?id=${encodeURIComponent(id)}`, {
        method: 'DELETE',
      });
      if (res.ok) {
        setReviews((prev) => prev.filter((r) => r.id !== id));
      }
    } catch {
      alert('Error al eliminar la opinión');
    }
  };

  // Compress oversized smartphone photos smoothly on client canvas before upload
  const optimizeImageFile = async (file: File): Promise<File> => {
    if (
      file.type === 'image/gif' ||
      (file.size <= 2.2 * 1024 * 1024 &&
        ['image/jpeg', 'image/png', 'image/webp'].includes(file.type))
    ) {
      return file;
    }

    try {
      const bitmapUrl = URL.createObjectURL(file);
      const img = await new Promise<HTMLImageElement>((resolve, reject) => {
        const el = new window.Image();
        el.onload = () => resolve(el);
        el.onerror = () => reject(new Error('No se pudo leer la imagen'));
        el.src = bitmapUrl;
      });
      URL.revokeObjectURL(bitmapUrl);

      const maxDim = 2000;
      let width = img.naturalWidth || img.width;
      let height = img.naturalHeight || img.height;
      if (width > maxDim || height > maxDim) {
        const ratio = Math.min(maxDim / width, maxDim / height);
        width = Math.max(1, Math.round(width * ratio));
        height = Math.max(1, Math.round(height * ratio));
      }

      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) return file;
      ctx.drawImage(img, 0, 0, width, height);

      const blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob(resolve, 'image/jpeg', 0.88)
      );
      if (!blob) return file;
      const baseName = file.name.replace(/\.[^.]+$/, '') || 'imagen';
      return new File([blob], `${baseName}.jpg`, { type: 'image/jpeg' });
    } catch {
      return file;
    }
  };

  const persistSiteTexts = async (nextTexts: SiteTexts, successMessage: string) => {
    setIsSavingTexts(true);
    try {
      const res = await fetch('/api/admin/site-texts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ texts: nextTexts }),
      });
      const data = await res.json();
      if (res.ok && data.texts) {
        siteTextsFormRef.current = data.texts;
        setSiteTextsForm(data.texts);
        refreshGlobalSiteTexts(data.texts);
        setTextsFeedback({ text: successMessage });
        setTimeout(() => setTextsFeedback(null), 5000);
        return true;
      }
      setTextsFeedback({ text: data.error || 'Error al guardar cambios en la tienda.', isError: true });
      return false;
    } catch {
      setTextsFeedback({ text: 'Error de conexión al guardar en la tienda.', isError: true });
      return false;
    } finally {
      setIsSavingTexts(false);
    }
  };

  const handleUploadSiteImage = async (
    targetField: 'heroImageUrl' | 'heroMobileImageUrl' | 'storyImageUrl' | 'instagramImages',
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    setIsUploadingSiteAsset(targetField);
    setTextsFeedback(null);
    const uploadFolder =
      targetField === 'storyImageUrl'
        ? 'founder'
        : targetField === 'heroImageUrl'
        ? 'hero'
        : targetField === 'heroMobileImageUrl'
        ? 'hero-mobile'
        : 'instagram';
    try {
      const uploaded: string[] = [];
      const errors: string[] = [];

      for (let i = 0; i < files.length; i++) {
        const preparedFile = await optimizeImageFile(files[i]);
        const formData = new FormData();
        formData.append('file', preparedFile);
        formData.append('folder', uploadFolder);
        const res = await fetch('/api/admin/upload', { method: 'POST', body: formData });
        const data = await res.json();
        if (res.ok && data.url) {
          uploaded.push(data.url);
        } else {
          errors.push(data.error || `Error al subir "${files[i].name}"`);
        }
      }

      if (errors.length > 0 && uploaded.length === 0) {
        setTextsFeedback({ text: errors[0], isError: true });
        return;
      }

      if (uploaded.length > 0) {
        const latest = siteTextsFormRef.current;
        const nextTexts: SiteTexts =
          targetField === 'instagramImages'
            ? {
                ...latest,
                instagramImages: [...(latest.instagramImages || []), ...uploaded].slice(0, 8),
              }
            : {
                ...latest,
                [targetField]: uploaded[0],
              };

        siteTextsFormRef.current = nextTexts;
        setSiteTextsForm(nextTexts);
        const label =
          targetField === 'heroImageUrl'
            ? 'Foto de portada PC/Laptop subida y publicada en vivo.'
            : targetField === 'heroMobileImageUrl'
            ? 'Foto de portada Móvil/Celular subida y publicada en vivo.'
            : targetField === 'storyImageUrl'
            ? 'Foto de la fundadora subida y publicada en vivo en /nosotros (aislada del catálogo).'
            : `${uploaded.length} foto${uploaded.length !== 1 ? 's' : ''} de Instagram subida${uploaded.length !== 1 ? 's' : ''} y publicada${uploaded.length !== 1 ? 's' : ''} en vivo.`;
        await persistSiteTexts(nextTexts, label);
      }
    } catch {
      setTextsFeedback({ text: 'Error de conexión al subir la imagen.', isError: true });
    } finally {
      setIsUploadingSiteAsset(null);
      e.target.value = '';
    }
  };

  const handleRemoveSiteImage = async (
    targetField: 'heroImageUrl' | 'heroMobileImageUrl' | 'storyImageUrl'
  ) => {
    const nextTexts: SiteTexts = { ...siteTextsFormRef.current, [targetField]: '' };
    siteTextsFormRef.current = nextTexts;
    setSiteTextsForm(nextTexts);
    await persistSiteTexts(
      nextTexts,
      targetField === 'heroImageUrl'
        ? 'Foto de portada PC quitada y actualizada en vivo.'
        : targetField === 'heroMobileImageUrl'
        ? 'Foto de portada Móvil quitada y actualizada en vivo.'
        : 'Foto de la fundadora quitada y actualizada en vivo.'
    );
  };

  const handleAddInstagramPost = async () => {
    setInstagramPostError(null);
    const parsed = parseInstagramPostUrl(newInstagramPostUrl);
    if (!parsed) {
      setInstagramPostError(
        'Enlace inválido. Pega la URL de un post o reel de Instagram (ej: https://www.instagram.com/p/... o https://www.instagram.com/reel/...).'
      );
      return;
    }

    const latest = siteTextsFormRef.current;
    const current = latest.instagramPosts || [];
    if (current.includes(parsed.canonicalUrl)) {
      setInstagramPostError('Este enlace ya está agregado.');
      return;
    }
    if (current.length >= 8) {
      setInstagramPostError('Máximo 8 posts de Instagram. Quita uno para agregar otro.');
      return;
    }

    const nextTexts: SiteTexts = {
      ...latest,
      instagramPosts: [...current, parsed.canonicalUrl],
    };
    siteTextsFormRef.current = nextTexts;
    setSiteTextsForm(nextTexts);
    setNewInstagramPostUrl('');
    await persistSiteTexts(nextTexts, 'Post de Instagram conectado y publicado en vivo.');
    fetchInstagramPostMeta();
  };

  const handleMoveInstagramPost = async (index: number, direction: -1 | 1) => {
    const latest = siteTextsFormRef.current;
    const list = [...(latest.instagramPosts || [])];
    const targetIdx = index + direction;
    if (targetIdx < 0 || targetIdx >= list.length) return;
    [list[index], list[targetIdx]] = [list[targetIdx], list[index]];
    const nextTexts: SiteTexts = { ...latest, instagramPosts: list };
    siteTextsFormRef.current = nextTexts;
    setSiteTextsForm(nextTexts);
    await persistSiteTexts(nextTexts, 'Orden de los posts de Instagram actualizado en vivo.');
  };

  const handleRemoveInstagramPost = async (postUrl: string) => {
    const latest = siteTextsFormRef.current;
    const nextVideos = { ...(latest.instagramPostVideos || {}) };
    delete nextVideos[postUrl];
    const nextTexts: SiteTexts = {
      ...latest,
      instagramPosts: (latest.instagramPosts || []).filter((u) => u !== postUrl),
      instagramPostVideos: nextVideos,
    };
    siteTextsFormRef.current = nextTexts;
    setSiteTextsForm(nextTexts);
    await persistSiteTexts(nextTexts, 'Post de Instagram quitado y actualizado en vivo.');
    fetchInstagramPostMeta();
  };

  const handleUploadInstagramPostVideo = async (
    postUrl: string,
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingInstagramVideoUrl(postUrl);
    setInstagramPostError(null);
    setTextsFeedback(null);

    try {
      const contentType = (file.type || 'video/mp4').toLowerCase().split(';')[0].trim();
      const signRes = await fetch('/api/admin/upload-video', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fileName: file.name,
          contentType,
          fileSize: file.size,
        }),
      });
      const signData = await signRes.json();
      if (!signRes.ok || !signData.signedUrl || !signData.publicUrl) {
        setInstagramPostError(signData.error || 'No se pudo preparar la subida del video.');
        return;
      }

      const putRes = await fetch(signData.signedUrl, {
        method: 'PUT',
        headers: {
          'Content-Type': signData.contentType || contentType,
          'x-upsert': 'true',
        },
        body: file,
      });

      if (!putRes.ok) {
        setInstagramPostError('Error subiendo el video al almacenamiento. Intenta con un archivo MP4 menor a 45 MB.');
        return;
      }

      const latest = siteTextsFormRef.current;
      const nextTexts: SiteTexts = {
        ...latest,
        instagramPostVideos: {
          ...(latest.instagramPostVideos || {}),
          [postUrl]: signData.publicUrl,
        },
      };
      siteTextsFormRef.current = nextTexts;
      setSiteTextsForm(nextTexts);
      await persistSiteTexts(
        nextTexts,
        'Video MP4 subido y conectado al Reel: ya se reproduce automáticamente en la tienda.'
      );
      fetchInstagramPostMeta();
    } catch {
      setInstagramPostError('Error de conexión al subir el video.');
    } finally {
      setUploadingInstagramVideoUrl(null);
      e.target.value = '';
    }
  };

  const handleRemoveInstagramPostVideo = async (postUrl: string) => {
    const latest = siteTextsFormRef.current;
    const nextVideos = { ...(latest.instagramPostVideos || {}) };
    delete nextVideos[postUrl];
    const nextTexts: SiteTexts = {
      ...latest,
      instagramPostVideos: nextVideos,
    };
    siteTextsFormRef.current = nextTexts;
    setSiteTextsForm(nextTexts);
    await persistSiteTexts(nextTexts, 'Video personalizado quitado del post de Instagram.');
    fetchInstagramPostMeta();
  };

  // Check session on mount
  useEffect(() => {
    fetch('/api/admin/auth')
      .then((res) => res.json())
      .then((data) => {
        if (data.authenticated) {
          setIsAuthenticated(true);
          fetchOrders();
          fetchProductsAndCategories();
          fetchSiteTexts();
          fetchReviews();
        }
      })
      .catch(console.error)
      .finally(() => setIsCheckingAuth(false));
  }, [fetchOrders, fetchProductsAndCategories, fetchSiteTexts, fetchReviews]);

  // Handle login
  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError(null);
    setIsLoggingIn(true);
    try {
      const res = await fetch('/api/admin/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password: loginPassword }),
      });
      const data = await res.json();
      if (res.ok && data.authenticated) {
        setIsAuthenticated(true);
        setLoginPassword('');
        fetchOrders();
        fetchProductsAndCategories();
        fetchSiteTexts();
        fetchReviews();
      } else {
        setLoginError(data.error || 'Contraseña incorrecta.');
      }
    } catch {
      setLoginError('Error de conexión.');
    } finally {
      setIsLoggingIn(false);
    }
  };

  const handleLogout = async () => {
    await fetch('/api/admin/auth', { method: 'DELETE' });
    setIsAuthenticated(false);
  };

  const ORDER_STATUS_TEXT: Record<Order['status'], string> = {
    pending: 'Pendiente',
    approved: 'Pago confirmado',
    in_process: 'En preparación',
    ready_to_ship: 'Listo para envío',
    shipped: 'Enviado (Blue Express)',
    out_for_delivery: 'En reparto hoy',
    ready_for_pickup: 'Listo para retiro',
    delivered: 'Entregado',
    rejected: 'Rechazado',
  };

  const getNextStepAction = (
    order: Order
  ): { status: Order['status']; label: string; requiresManualTracking?: boolean } | null => {
    switch (order.status) {
      case 'pending':
        return { status: 'approved', label: 'Confirmar pago' };
      case 'approved':
        return { status: 'in_process', label: 'En preparación' };
      case 'in_process':
        return { status: 'ready_to_ship', label: 'Listo p/ entrega' };
      case 'ready_to_ship':
        if (order.shippingMode === 'pickup_concepcion') {
          return { status: 'ready_for_pickup', label: 'Listo en Espacio Huellas' };
        }
        if (order.shippingMode === 'delivery_arauco') {
          return { status: 'out_for_delivery', label: 'En reparto Arauco' };
        }
        return { status: 'shipped', label: 'Enviar (Blue Express)', requiresManualTracking: true };
      case 'shipped':
        return { status: 'out_for_delivery', label: 'En reparto hoy' };
      case 'out_for_delivery':
      case 'ready_for_pickup':
        return { status: 'delivered', label: 'Entregado' };
      default:
        return null;
    }
  };

  // Update order status (enforces manual Blue Express tracking modal for 'shipped' on Blue Express orders)
  const handleOrderStatusChange = async (order: Order, newStatus: Order['status']) => {
    const isBlueExpress =
      !order.shippingMode || order.shippingMode === 'prepaid' || order.shippingMode === 'por_pagar';
    if (newStatus === 'shipped' && isBlueExpress && !order.trackingNumber?.trim()) {
      handleOpenTrackingModal(order, 'shipped');
      return;
    }

    setUpdatingOrderId(order.id);
    setOrderFeedback(null);
    try {
      const res = await fetch(`/api/orders/${order.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus, notifyCustomer: true }),
      });
      const data = await res.json();
      if (res.ok) {
        fetchOrders();
        if (data.emailError) {
          setOrderFeedback({
            text: `Estado actualizado a "${ORDER_STATUS_TEXT[newStatus]}", pero el correo falló: ${data.emailError}`,
            isError: true,
          });
        } else if (data.emailSent) {
          setOrderFeedback({
            text: `Pedido ${order.orderNumber} → "${ORDER_STATUS_TEXT[newStatus]}" · Correo enviado automáticamente a ${order.customer.email}.`,
          });
        } else {
          setOrderFeedback({
            text: `Pedido ${order.orderNumber} actualizado a "${ORDER_STATUS_TEXT[newStatus]}".`,
          });
        }
        setTimeout(() => setOrderFeedback(null), 6500);
      } else if (data.requiresTracking) {
        handleOpenTrackingModal(order, 'shipped');
      } else {
        setOrderFeedback({ text: data.error || 'No se pudo actualizar el pedido.', isError: true });
      }
    } catch (e) {
      console.error(e);
      setOrderFeedback({ text: 'Error de conexión al actualizar el pedido.', isError: true });
    } finally {
      setUpdatingOrderId(null);
    }
  };

  const handleResendOrderEmail = async (order: Order) => {
    setUpdatingOrderId(order.id);
    setOrderFeedback(null);
    try {
      const res = await fetch(`/api/orders/${order.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ resendEmail: true, notifyCustomer: true }),
      });
      const data = await res.json();
      if (res.ok && data.emailSent) {
        fetchOrders();
        setOrderFeedback({
          text: `Correo de "${ORDER_STATUS_TEXT[order.status]}" reenviado a ${order.customer.email}.`,
        });
        setTimeout(() => setOrderFeedback(null), 5000);
      } else {
        setOrderFeedback({
          text: data.emailError || data.error || 'No se pudo reenviar el correo.',
          isError: true,
        });
      }
    } catch {
      setOrderFeedback({ text: 'Error de conexión al reenviar el correo.', isError: true });
    } finally {
      setUpdatingOrderId(null);
    }
  };

  const handleOpenTrackingModal = (order: Order, forcedStatus?: Order['status']) => {
    setTrackingModalError(null);
    setTrackingModalOrder(order);
    const defaultStatus: Order['status'] =
      order.shippingMode === 'pickup_concepcion'
        ? 'ready_for_pickup'
        : order.shippingMode === 'delivery_arauco'
        ? 'out_for_delivery'
        : 'shipped';
    setTrackingForm({
      status:
        forcedStatus ||
        (order.status === 'approved' || order.status === 'in_process' || order.status === 'ready_to_ship'
          ? defaultStatus
          : order.status),
      trackingNumber: order.trackingNumber || '',
      trackingCarrier:
        order.trackingCarrier ||
        (order.shippingMode === 'pickup_concepcion'
          ? 'Retiro Espacio Huellas Concepción'
          : order.shippingMode === 'delivery_arauco'
          ? 'Delivery Arauco'
          : 'Blue Express'),
      trackingUrl: order.trackingUrl || '',
      pickupInstructions: order.pickupInstructions || '',
      notifyCustomer: true,
    });
  };

  const handleSyncCarrierTracking = async () => {
    setIsSyncingTracking(true);
    setOrderFeedback(null);
    try {
      const res = await fetch('/api/cron/sync-tracking', { method: 'POST' });
      const data = await res.json();
      setOrderFeedback({
        text: data.message || 'Sincronización finalizada.',
        isError: !data.ok,
      });
      if (data.ok) fetchOrders();
      setTimeout(() => setOrderFeedback(null), 6000);
    } catch {
      setOrderFeedback({ text: 'Error al sincronizar seguimiento.', isError: true });
    } finally {
      setIsSyncingTracking(false);
    }
  };

  const handleSaveTracking = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!trackingModalOrder) return;
    setTrackingModalError(null);

    const isBlueExpressOrder =
      !trackingModalOrder.shippingMode ||
      trackingModalOrder.shippingMode === 'prepaid' ||
      trackingModalOrder.shippingMode === 'por_pagar';
    if (trackingForm.status === 'shipped' && isBlueExpressOrder && !trackingForm.trackingNumber.trim()) {
      setTrackingModalError(
        'Debes ingresar el número de seguimiento manual de Blue Express para marcar como Enviado.'
      );
      return;
    }

    setIsSavingTracking(true);
    setOrderFeedback(null);
    try {
      const res = await fetch(`/api/orders/${trackingModalOrder.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          status: trackingForm.status,
          trackingNumber: trackingForm.trackingNumber.trim(),
          trackingCarrier: trackingForm.trackingCarrier.trim() || 'Blue Express',
          trackingUrl: trackingForm.trackingUrl.trim(),
          pickupInstructions: trackingForm.pickupInstructions.trim(),
          notifyCustomer: trackingForm.notifyCustomer,
        }),
      });
      const data = await res.json();
      if (res.ok) {
        setTrackingModalOrder(null);
        fetchOrders();
        if (trackingForm.notifyCustomer && data.emailError) {
          setOrderFeedback({
            text: `Pedido ${trackingModalOrder.orderNumber} guardado, pero falló el correo: ${data.emailError}`,
            isError: true,
          });
        } else {
          const emailInfo = !trackingForm.notifyCustomer
            ? ' (sin notificación por correo).'
            : data.emailSent
            ? ` · Correo de seguimiento Blue Express enviado a ${trackingModalOrder.customer.email}.`
            : '.';
          setOrderFeedback({
            text: `Pedido ${trackingModalOrder.orderNumber} guardado${emailInfo}`,
          });
        }
        setTimeout(() => setOrderFeedback(null), 6500);
      } else {
        setTrackingModalError(data.error || 'Error guardando seguimiento.');
      }
    } catch {
      setTrackingModalError('Error de conexión al guardar seguimiento.');
    } finally {
      setIsSavingTracking(false);
    }
  };

  // Open modal to add product
  const handleOpenAddProduct = () => {
    const firstValidCat = categories.find((c) => c.id !== 'todos')?.id || 'vestidos';
    setEditingProduct(null);
    setProductForm({
      name: '',
      category: firstValidCat,
      price: '',
      originalPrice: '',
      images: [],
      sizes: [...HACHIKO_STANDARD_SIZES],
      colors: [{ name: 'Negro', hex: '#0A0A0A' }],
      description: '',
      details: '',
      isBestSeller: false,
      isNewArrival: true,
      inStock: true,
    });
    setNewImageUrl('');
    setPaletteColorFeedback(null);
    setIsProductModalOpen(true);
  };

  // Open modal to edit product (automatically normalizes legacy colors into fixed + custom palette)
  const handleOpenEditProduct = (prod: Product) => {
    setEditingProduct(prod);
    setProductForm({
      id: prod.id,
      name: prod.name,
      category: prod.category,
      price: prod.price.toString(),
      originalPrice: prod.originalPrice ? prod.originalPrice.toString() : '',
      images: prod.images || [],
      sizes: prod.sizes || [...HACHIKO_STANDARD_SIZES],
      colors: normalizeProductColors(prod.colors, siteTextsFormRef.current.customColors || []),
      description: prod.description || '',
      details: prod.details ? prod.details.join('\n') : '',
      isBestSeller: Boolean(prod.isBestSeller),
      isNewArrival: Boolean(prod.isNewArrival),
      inStock: prod.inStock !== false,
    });
    setNewImageUrl('');
    setPaletteColorFeedback(null);
    setIsProductModalOpen(true);
  };

  // Handle multi-file image upload from computer/phone
  const handleImageFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    setIsUploadingImage(true);
    const uploadedUrls: string[] = [];

    try {
      for (let i = 0; i < files.length; i++) {
        const preparedFile = await optimizeImageFile(files[i]);
        const formData = new FormData();
        formData.append('file', preparedFile);
        formData.append('folder', 'products');
        const res = await fetch('/api/admin/upload', {
          method: 'POST',
          body: formData,
        });
        const data = await res.json();
        if (data.url) {
          uploadedUrls.push(data.url);
        } else {
          alert(data.error || `Error al subir "${files[i].name}"`);
        }
      }

      if (uploadedUrls.length > 0) {
        setProductForm((prev) => ({
          ...prev,
          images: [...prev.images, ...uploadedUrls],
        }));
      }
    } catch {
      alert('Error de conexión al subir la imagen');
    } finally {
      setIsUploadingImage(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleAddImageUrl = () => {
    const clean = newImageUrl.trim();
    if (!clean) return;
    setProductForm((prev) => ({
      ...prev,
      images: [...prev.images, clean],
    }));
    setNewImageUrl('');
  };

  const handleRemoveImage = (idx: number) => {
    setProductForm((prev) => ({
      ...prev,
      images: prev.images.filter((_, i) => i !== idx),
    }));
  };

  const handleToggleFixedColor = (color: { name: string; hex: string }) => {
    setProductForm((prev) => {
      const exists = prev.colors.some((c) => c.name === color.name);
      if (exists) {
        if (prev.colors.length <= 1) return prev; // Keep at least 1 color selected
        return { ...prev, colors: prev.colors.filter((c) => c.name !== color.name) };
      }
      return { ...prev, colors: [...prev.colors, { name: color.name, hex: color.hex }] };
    });
  };

  const handleAddPermanentPaletteColor = async () => {
    const cleanName = newPaletteColorName.trim().slice(0, 40);
    if (!cleanName) {
      setPaletteColorFeedback({ text: 'Escribe el nombre del nuevo color.', isError: true });
      return;
    }

    // If it matches a built-in fixed color, select it directly without duplicating
    const existingFixed = matchFixedColor(cleanName);
    if (existingFixed) {
      setProductForm((prev) =>
        prev.colors.some((c) => c.name === existingFixed.name)
          ? prev
          : { ...prev, colors: [...prev.colors, { name: existingFixed.name, hex: existingFixed.hex }] }
      );
      setNewPaletteColorName('');
      setPaletteColorFeedback({
        text: `"${existingFixed.name}" ya existe en la paleta fija y quedó seleccionado en esta prenda.`,
      });
      setTimeout(() => setPaletteColorFeedback(null), 4000);
      return;
    }

    const latest = siteTextsFormRef.current;
    const existingCustom = latest.customColors || [];
    const norm = (s: string) =>
      s.trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    const matchedCustom = existingCustom.find((c) => norm(c.name) === norm(cleanName));
    if (matchedCustom) {
      setProductForm((prev) =>
        prev.colors.some((c) => c.name === matchedCustom.name)
          ? prev
          : { ...prev, colors: [...prev.colors, matchedCustom] }
      );
      setNewPaletteColorName('');
      setPaletteColorFeedback({
        text: `"${matchedCustom.name}" ya está guardado en tu paleta fija y quedó seleccionado.`,
      });
      setTimeout(() => setPaletteColorFeedback(null), 4000);
      return;
    }

    const createdColor = {
      name: cleanName,
      hex: /^#[0-9A-Fa-f]{6}$/.test(newPaletteColorHex)
        ? newPaletteColorHex.toUpperCase()
        : '#0A0A0A',
    };

    setIsSavingPaletteColor(true);
    setPaletteColorFeedback(null);
    try {
      const nextTexts: SiteTexts = {
        ...latest,
        customColors: [...existingCustom, createdColor],
      };
      const res = await fetch('/api/admin/site-texts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ texts: nextTexts }),
      });
      const data = await res.json();
      if (res.ok && data.texts) {
        siteTextsFormRef.current = data.texts;
        setSiteTextsForm(data.texts);
        refreshGlobalSiteTexts(data.texts);
        setProductForm((prev) =>
          prev.colors.some((c) => c.name === createdColor.name)
            ? prev
            : { ...prev, colors: [...prev.colors, createdColor] }
        );
        setNewPaletteColorName('');
        setPaletteColorFeedback({
          text: `"${createdColor.name}" guardado permanentemente en la paleta fija y aplicado a esta prenda.`,
        });
        setTimeout(() => setPaletteColorFeedback(null), 4500);
      } else {
        setPaletteColorFeedback({
          text: data.error || 'No se pudo guardar el color en la paleta fija.',
          isError: true,
        });
      }
    } catch {
      setPaletteColorFeedback({
        text: 'Error de conexión al guardar el nuevo color.',
        isError: true,
      });
    } finally {
      setIsSavingPaletteColor(false);
    }
  };

  const handleDeletePermanentPaletteColor = async (colorName: string) => {
    if (
      !confirm(
        `¿Quitar "${colorName}" de tus colores fijos personalizados? (Las prendas que ya lo tienen lo conservarán hasta que las edites).`
      )
    ) {
      return;
    }
    const latest = siteTextsFormRef.current;
    const nextCustom = (latest.customColors || []).filter((c) => c.name !== colorName);
    setIsSavingPaletteColor(true);
    try {
      const nextTexts: SiteTexts = {
        ...latest,
        customColors: nextCustom,
      };
      const res = await fetch('/api/admin/site-texts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ texts: nextTexts }),
      });
      const data = await res.json();
      if (res.ok && data.texts) {
        siteTextsFormRef.current = data.texts;
        setSiteTextsForm(data.texts);
        refreshGlobalSiteTexts(data.texts);
      }
    } finally {
      setIsSavingPaletteColor(false);
    }
  };

  const handleRemoveColor = (idx: number) => {
    setProductForm((prev) => {
      if (prev.colors.length <= 1) return prev;
      return {
        ...prev,
        colors: prev.colors.filter((_, i) => i !== idx),
      };
    });
  };

  // Save product (Create or Edit)
  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!productForm.name || !productForm.price) {
      alert('Por favor ingresa al menos el nombre y el precio de la prenda.');
      return;
    }

    setIsSavingProduct(true);
    const categoryObj = categories.find((c) => c.id === productForm.category);
    const detailsArray = productForm.details
      .split('\n')
      .map((d) => d.trim())
      .filter((d) => d.length > 0);

    const productPayload: Product = {
      id: editingProduct?.id || `hachiko-${Date.now()}`,
      name: productForm.name,
      slug: productForm.name
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, ''),
      price: parseInt(productForm.price, 10) || 0,
      originalPrice: productForm.originalPrice ? parseInt(productForm.originalPrice, 10) : undefined,
      category: productForm.category,
      categoryLabel: categoryObj?.label || productForm.category,
      images: productForm.images.filter((img) => img.trim().length > 0),
      sizes: productForm.sizes.length > 0 ? productForm.sizes : ['S', 'M', 'L'],
      colors:
        productForm.colors.length > 0
          ? productForm.colors
          : [{ name: 'Negro', hex: '#0A0A0A' }],
      description: productForm.description,
      details: detailsArray,
      careInstructions: editingProduct?.careInstructions || [
        'Lavar con agua fría',
        'Secar a la sombra',
      ],
      isNewArrival: productForm.isNewArrival,
      isBestSeller: productForm.isBestSeller,
      inStock: productForm.inStock,
      rating: editingProduct?.rating || 0,
      reviewsCount: editingProduct?.reviewsCount || 0,
      madeIn: editingProduct?.madeIn || 'Hachiko Chile',
    };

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
    } catch {
      alert('Error de conexión al guardar la prenda');
    } finally {
      setIsSavingProduct(false);
    }
  };

  // Delete product
  const handleDeleteProduct = async (id: string, name: string) => {
    if (!confirm(`¿Estás segura de eliminar la prenda "${name}"? Esta acción no se puede deshacer.`)) {
      return;
    }

    try {
      const res = await fetch(`/api/admin/products?id=${encodeURIComponent(id)}`, {
        method: 'DELETE',
      });
      if (res.ok) {
        fetchProductsAndCategories();
      } else {
        const data = await res.json();
        alert(data.error || 'No se pudo eliminar');
      }
    } catch {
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
      const data = await res.json();
      if (res.ok) {
        setNewCategoryLabel('');
        setCategoryFeedback({ text: 'Categoría añadida con éxito.' });
        setTimeout(() => setCategoryFeedback(null), 3500);
        fetchProductsAndCategories();
      } else {
        setCategoryFeedback({ text: data.error || 'Error al añadir categoría', isError: true });
      }
    } catch {
      setCategoryFeedback({ text: 'Error de conexión al añadir categoría', isError: true });
    }
  };

  // Edit existing category label
  const handleSaveCategoryEdit = async (id: string) => {
    if (!editingCatLabel.trim()) return;
    try {
      const res = await fetch('/api/admin/categories', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, label: editingCatLabel }),
      });
      if (res.ok) {
        setEditingCatId(null);
        setEditingCatLabel('');
        setCategoryFeedback({ text: 'Categoría actualizada y sincronizada en la tienda.' });
        setTimeout(() => setCategoryFeedback(null), 3500);
        fetchProductsAndCategories();
      }
    } catch {
      setCategoryFeedback({ text: 'Error al editar categoría', isError: true });
    }
  };

  // Save Site Texts
  const handleSaveSiteTexts = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSavingTexts(true);
    setTextsFeedback(null);
    try {
      const payload = siteTextsFormRef.current;
      const res = await fetch('/api/admin/site-texts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ texts: payload }),
      });
      const data = await res.json();
      if (res.ok && data.texts) {
        siteTextsFormRef.current = data.texts;
        setSiteTextsForm(data.texts);
        refreshGlobalSiteTexts(data.texts);
        setTextsFeedback({ text: 'Textos guardados y publicados en vivo en toda la tienda.' });
        setTimeout(() => setTextsFeedback(null), 5000);
      } else {
        setTextsFeedback({ text: data.error || 'Error al guardar textos', isError: true });
      }
    } catch {
      setTextsFeedback({ text: 'Error de conexión al guardar textos', isError: true });
    } finally {
      setIsSavingTexts(false);
    }
  };

  const handleResetSiteTexts = async () => {
    if (!confirm('¿Restaurar todos los textos de la tienda a sus valores originales?')) return;
    setIsSavingTexts(true);
    try {
      const res = await fetch('/api/admin/site-texts', { method: 'DELETE' });
      const data = await res.json();
      if (res.ok && data.texts) {
        siteTextsFormRef.current = data.texts;
        setSiteTextsForm(data.texts);
        refreshGlobalSiteTexts(data.texts);
        setTextsFeedback({ text: 'Textos restaurados a valores originales.' });
        setTimeout(() => setTextsFeedback(null), 4000);
      }
    } catch {
      setTextsFeedback({ text: 'Error al restaurar textos', isError: true });
    } finally {
      setIsSavingTexts(false);
    }
  };

  // Delete category
  const handleDeleteCategory = async (id: string, label: string) => {
    if (!confirm(`¿Eliminar la categoría "${label}"?`)) return;

    try {
      const res = await fetch(`/api/admin/categories?id=${encodeURIComponent(id)}`, {
        method: 'DELETE',
      });
      const data = await res.json();
      if (res.ok) {
        fetchProductsAndCategories();
      } else {
        alert(data.error || 'No se pudo eliminar la categoría.');
      }
    } catch {
      alert('Error al eliminar la categoría');
    }
  };

  // Auth loading
  if (isCheckingAuth) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center text-xs text-surface-500">
        Verificando acceso...
      </div>
    );
  }

  // Login screen
  if (!isAuthenticated) {
    return (
      <div className="max-w-md mx-auto px-4 py-20 sm:py-28">
        <div className="bg-white p-8 sm:p-10 rounded-3xl border border-surface-200 shadow-sm text-center">
          <div className="w-12 h-12 rounded-full bg-black text-white flex items-center justify-center mx-auto mb-5">
            <Lock className="w-5 h-5 text-red-500" />
          </div>
          <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-red-600">
            Acceso Privado
          </span>
          <h1 className="text-2xl font-serif font-light text-black mt-1 mb-2">
            Panel Dueña — HACHIKO
          </h1>
          <p className="text-xs text-surface-500 mb-6">
            Ingresa tu clave de administración para gestionar prendas, categorías y pedidos.
          </p>

          <form onSubmit={handleLogin} className="space-y-4 text-left">
            <div>
              <input
                type="password"
                required
                placeholder="Contraseña de acceso"
                value={loginPassword}
                onChange={(e) => setLoginPassword(e.target.value)}
                autoFocus
                className="w-full text-xs px-4 py-3 bg-surface-50 border border-surface-300 rounded-full focus:outline-none focus:border-black font-medium text-center"
              />
            </div>

            {loginError && (
              <p className="text-xs text-red-600 font-semibold text-center">{loginError}</p>
            )}

            <button
              type="submit"
              disabled={isLoggingIn}
              className="w-full py-3.5 bg-black hover:bg-red-600 text-white rounded-full text-xs font-bold uppercase tracking-widest transition disabled:opacity-50"
            >
              {isLoggingIn ? 'Entrando...' : 'Entrar al Panel'}
            </button>
          </form>

          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs text-surface-400 hover:text-black mt-6 transition"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Volver a la tienda</span>
          </Link>
        </div>
      </div>
    );
  }

  const totalSales = orders
    .filter((o) =>
      ['approved', 'in_process', 'ready_to_ship', 'shipped', 'out_for_delivery', 'ready_for_pickup', 'delivered'].includes(
        o.status
      )
    )
    .reduce((sum, o) => sum + o.total, 0);

  const filteredOrders = orders.filter((o) => {
    if (orderFilter === 'all') return true;
    return o.status === orderFilter;
  });

  const filteredProducts = products.filter((p) => {
    const matchesCat = productCatFilter === 'todos' || p.category === productCatFilter;
    const q = productSearch.trim().toLowerCase();
    const matchesSearch =
      !q ||
      p.name.toLowerCase().includes(q) ||
      (p.categoryLabel || '').toLowerCase().includes(q);
    return matchesCat && matchesSearch;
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
            <span>Ver Tienda en Vivo</span>
          </Link>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-2xl sm:text-3xl font-serif text-black">Panel de Administración</h1>
            <span className="bg-black text-white text-[10px] uppercase font-bold tracking-widest px-2.5 py-0.5 rounded-full">
              Daniela Durán
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => {
              fetchOrders();
              fetchProductsAndCategories();
              fetchReviews();
            }}
            className="px-4 py-2 bg-surface-100 hover:bg-black hover:text-white text-black text-xs font-bold uppercase tracking-wider rounded-full flex items-center gap-1.5 transition"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isOrdersLoading || isProductsLoading ? 'animate-spin' : ''}`} />
            <span>Actualizar</span>
          </button>

          <button
            onClick={handleLogout}
            className="px-4 py-2 bg-surface-100 hover:bg-red-600 hover:text-white text-surface-600 text-xs font-bold uppercase tracking-wider rounded-full flex items-center gap-1.5 transition"
            title="Cerrar sesión"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Salir</span>
          </button>
        </div>
      </div>

      {/* Main Tabs Navigation */}
      <div className="flex gap-2 pb-6 border-b border-surface-200 mb-8 overflow-x-auto">
        <button
          onClick={() => setActiveTab('products')}
          className={`flex items-center gap-2 px-5 py-2.5 rounded-full text-xs font-bold uppercase tracking-wider transition whitespace-nowrap ${
            activeTab === 'products' ? 'bg-black text-white shadow' : 'bg-surface-100 text-surface-600 hover:bg-surface-200'
          }`}
        >
          <Layers className="w-4 h-4" />
          <span>Prendas ({products.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('categories')}
          className={`flex items-center gap-2 px-5 py-2.5 rounded-full text-xs font-bold uppercase tracking-wider transition whitespace-nowrap ${
            activeTab === 'categories' ? 'bg-black text-white shadow' : 'bg-surface-100 text-surface-600 hover:bg-surface-200'
          }`}
        >
          <span>Categorías ({categories.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('orders')}
          className={`flex items-center gap-2 px-5 py-2.5 rounded-full text-xs font-bold uppercase tracking-wider transition whitespace-nowrap ${
            activeTab === 'orders' ? 'bg-black text-white shadow' : 'bg-surface-100 text-surface-600 hover:bg-surface-200'
          }`}
        >
          <Package className="w-4 h-4" />
          <span>Pedidos & Ventas ({orders.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('texts')}
          className={`flex items-center gap-2 px-5 py-2.5 rounded-full text-xs font-bold uppercase tracking-wider transition whitespace-nowrap ${
            activeTab === 'texts' ? 'bg-black text-white shadow' : 'bg-surface-100 text-surface-600 hover:bg-surface-200'
          }`}
        >
          <FileText className="w-4 h-4" />
          <span>Textos & Fotos</span>
        </button>

        <button
          onClick={() => setActiveTab('reviews')}
          className={`flex items-center gap-2 px-5 py-2.5 rounded-full text-xs font-bold uppercase tracking-wider transition whitespace-nowrap ${
            activeTab === 'reviews' ? 'bg-black text-white shadow' : 'bg-surface-100 text-surface-600 hover:bg-surface-200'
          }`}
        >
          <Star className="w-4 h-4" />
          <span>Opiniones ({reviews.length})</span>
        </button>
      </div>

      {/* TAB 1: PRODUCTS MANAGER */}
      {activeTab === 'products' && (
        <div className="space-y-6 animate-fade-in">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-xl font-serif font-bold text-black">Catálogo de Prendas ({products.length})</h2>
              <p className="text-xs text-surface-500 mt-0.5">
                Sube nuevas prendas con fotos desde tu celular o computador, cambia precios, tallas y categorías en tiempo real.
              </p>
            </div>

            <button
              onClick={handleOpenAddProduct}
              className="px-5 py-2.5 bg-black hover:bg-red-600 text-white text-xs font-bold uppercase tracking-wider rounded-full flex items-center gap-2 transition shadow-md whitespace-nowrap"
            >
              <Plus className="w-4 h-4" />
              <span>Añadir Nueva Prenda</span>
            </button>
          </div>

          {/* Search & Category Filter */}
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-surface-400 absolute left-4 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Buscar prenda por nombre..."
                value={productSearch}
                onChange={(e) => setProductSearch(e.target.value)}
                className="w-full text-xs pl-10 pr-4 py-2.5 bg-surface-50 border border-surface-200 rounded-full focus:outline-none focus:border-black"
              />
            </div>
            <select
              value={productCatFilter}
              onChange={(e) => setProductCatFilter(e.target.value)}
              className="text-xs px-4 py-2.5 bg-surface-50 border border-surface-200 rounded-full font-semibold focus:outline-none focus:border-black"
            >
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.label}
                </option>
              ))}
            </select>
          </div>

          {/* Products List Table */}
          <div className="bg-white rounded-2xl border border-surface-200 shadow-sm overflow-hidden">
            {isProductsLoading ? (
              <div className="p-12 text-center text-xs text-surface-500">Cargando catálogo...</div>
            ) : filteredProducts.length === 0 ? (
              <div className="p-12 text-center text-xs text-surface-500">
                No hay prendas que coincidan con este filtro.
              </div>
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
                    {filteredProducts.map((prod) => (
                      <tr key={prod.id} className="hover:bg-surface-50 transition">
                        <td className="p-3.5">
                          <div className="flex items-center gap-3">
                            <div className="relative w-12 h-16 bg-surface-100 rounded-lg overflow-hidden flex-shrink-0 shadow-sm">
                              <Image src={prod.images[0]} alt={prod.name} fill className="object-cover" />
                            </div>
                            <div>
                              <h4 className="font-bold text-black uppercase tracking-wide">{prod.name}</h4>
                              <div className="flex items-center gap-1.5 mt-1 flex-wrap">
                                <span className="text-[11px] text-surface-400">
                                  {prod.images.length} foto{prod.images.length !== 1 ? 's' : ''}
                                </span>
                                {prod.colors?.length > 0 && (
                                  <span className="inline-flex items-center gap-1 ml-1">
                                    {prod.colors.slice(0, 6).map((c) => (
                                      <span
                                        key={c.name}
                                        title={c.name}
                                        className="w-3 h-3 rounded-full border border-surface-300 inline-block"
                                        style={{ backgroundColor: c.hex }}
                                      />
                                    ))}
                                    {prod.colors.length > 6 && (
                                      <span className="text-[10px] text-surface-500 font-semibold">
                                        +{prod.colors.length - 6}
                                      </span>
                                    )}
                                  </span>
                                )}
                              </div>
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
                            className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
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
                              className="p-2 bg-surface-100 hover:bg-black hover:text-white rounded-full transition"
                              title="Editar prenda"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => handleDeleteProduct(prod.id, prod.name)}
                              className="p-2 bg-surface-100 hover:bg-red-600 hover:text-white text-surface-500 rounded-full transition"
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

      {/* TAB 2: CATEGORIES MANAGER */}
      {activeTab === 'categories' && (
        <div className="space-y-8 animate-fade-in max-w-3xl">
          <div>
            <h2 className="text-xl font-serif font-bold text-black">Gestión de Categorías</h2>
            <p className="text-xs text-surface-500 mt-0.5">
              Crea nuevas categorías o edita sus nombres. Se reflejarán al instante en los filtros de la tienda.
            </p>
          </div>

          {/* Add Category Form */}
          <form onSubmit={handleAddCategory} className="bg-white p-6 rounded-2xl border border-surface-200 shadow-sm space-y-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-black">Añadir Nueva Categoría</h3>
            <div className="flex gap-3">
              <input
                type="text"
                required
                placeholder="Ej: Enterizos, Abrigos, Accesorios..."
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
            {categoryFeedback && (
              <p className={`text-xs font-semibold ${categoryFeedback.isError ? 'text-red-600' : 'text-black'}`}>
                {categoryFeedback.text}
              </p>
            )}
          </form>

          {/* Categories List with Inline Edit */}
          <div className="bg-white rounded-2xl border border-surface-200 shadow-sm overflow-hidden">
            <div className="p-4 bg-surface-100 border-b border-surface-200 font-bold uppercase text-xs text-black">
              Categorías Activas
            </div>
            <ul className="divide-y divide-surface-200">
              {categories.map((cat) => {
                const isEditing = editingCatId === cat.id;
                const count =
                  cat.id === 'todos'
                    ? products.length
                    : products.filter((p) => p.category === cat.id).length;

                return (
                  <li key={cat.id} className="p-4 flex items-center justify-between text-xs hover:bg-surface-50 transition gap-3">
                    {isEditing ? (
                      <div className="flex-1 flex items-center gap-2">
                        <input
                          type="text"
                          value={editingCatLabel}
                          onChange={(e) => setEditingCatLabel(e.target.value)}
                          autoFocus
                          className="flex-1 text-xs px-3 py-1.5 bg-white border border-black rounded-full font-semibold focus:outline-none"
                        />
                        <button
                          onClick={() => handleSaveCategoryEdit(cat.id)}
                          className="p-1.5 bg-black text-white rounded-full hover:bg-red-600 transition"
                          title="Guardar nombre"
                        >
                          <Check className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => setEditingCatId(null)}
                          className="p-1.5 bg-surface-100 text-surface-600 rounded-full hover:bg-surface-200 transition"
                          title="Cancelar"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ) : (
                      <>
                        <div>
                          <span className="font-bold text-black text-sm">{cat.label}</span>
                          <span className="text-surface-400 text-[11px] ml-2">
                            ({count} prenda{count !== 1 ? 's' : ''})
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <button
                            onClick={() => {
                              setEditingCatId(cat.id);
                              setEditingCatLabel(cat.label);
                            }}
                            className="p-1.5 text-surface-500 hover:text-black hover:bg-surface-100 rounded-full transition"
                            title="Editar nombre de categoría"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          {cat.id !== 'todos' && (
                            <button
                              onClick={() => handleDeleteCategory(cat.id, cat.label)}
                              className="p-1.5 text-surface-400 hover:text-red-600 hover:bg-surface-100 rounded-full transition"
                              title="Eliminar categoría"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </>
                    )}
                  </li>
                );
              })}
            </ul>
          </div>
        </div>
      )}

      {/* TAB 3: ORDERS & SALES */}
      {activeTab === 'orders' && (
        <div className="space-y-8 animate-fade-in">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white p-5 rounded-2xl border border-surface-200 shadow-sm">
              <span className="text-xs text-surface-500 uppercase tracking-wider font-bold">Ventas Aprobadas</span>
              <p className="text-2xl font-bold text-black mt-1">{formatCLP(totalSales)}</p>
              <span className="text-[11px] text-surface-600 font-medium">Pago por Mercado Pago</span>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-surface-200 shadow-sm">
              <span className="text-xs text-surface-500 uppercase tracking-wider font-bold">Total de Pedidos</span>
              <p className="text-2xl font-bold text-black mt-1">{orders.length}</p>
              <span className="text-[11px] text-surface-400">Registrados en tienda</span>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-surface-200 shadow-sm">
              <span className="text-xs text-surface-500 uppercase tracking-wider font-bold">Por Despachar</span>
              <p className="text-2xl font-bold text-red-600 mt-1">
                {
                  orders.filter((o) =>
                    ['approved', 'in_process', 'ready_to_ship'].includes(o.status)
                  ).length
                }
              </p>
              <span className="text-[11px] text-surface-500">Confirmados / listos para envío</span>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-surface-200 shadow-sm">
              <span className="text-xs text-surface-500 uppercase tracking-wider font-bold">En Ruta / Entregados</span>
              <p className="text-2xl font-bold text-black mt-1">
                {
                  orders.filter((o) =>
                    ['shipped', 'out_for_delivery', 'ready_for_pickup', 'delivered'].includes(o.status)
                  ).length
                }
              </p>
              <span className="text-[11px] text-surface-400">Despachados vía Blue Express</span>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-surface-200 shadow-sm overflow-hidden">
            {orderFeedback && (
              <div
                className={`px-4 py-3 text-xs font-medium border-b border-surface-200 ${
                  orderFeedback.isError ? 'bg-red-50 text-red-700' : 'bg-black text-white'
                }`}
              >
                {orderFeedback.text}
              </div>
            )}

            <div className="p-4 border-b border-surface-200 flex items-center justify-between gap-3 flex-wrap">
              <div className="flex gap-2 flex-wrap">
                {(
                  [
                    ['all', 'Todos'],
                    ['approved', 'Pagados'],
                    ['in_process', 'En preparación'],
                    ['ready_to_ship', 'Listos p/ envío'],
                    ['shipped', 'Enviados'],
                    ['out_for_delivery', 'En reparto'],
                    ['ready_for_pickup', 'Listos p/ retiro'],
                    ['delivered', 'Entregados'],
                    ['pending', 'Pendientes'],
                  ] as const
                ).map(([key, label]) => {
                  const count =
                    key === 'all' ? orders.length : orders.filter((o) => o.status === key).length;
                  return (
                    <button
                      key={key}
                      onClick={() => setOrderFilter(key)}
                      className={`px-3 py-1 text-xs font-bold rounded-full ${
                        orderFilter === key
                          ? 'bg-black text-white'
                          : 'bg-surface-100 text-surface-600 hover:bg-surface-200'
                      }`}
                    >
                      {label} ({count})
                    </button>
                  );
                })}
              </div>

              {systemStatus.trackingConfigured && (
                <button
                  type="button"
                  onClick={handleSyncCarrierTracking}
                  disabled={isSyncingTracking}
                  className="px-3.5 py-1.5 bg-surface-100 hover:bg-black hover:text-white text-black rounded-full text-[11px] font-bold uppercase tracking-wider inline-flex items-center gap-1.5 transition disabled:opacity-50"
                  title="Consultar estado actual de envíos activos en Blue Express"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${isSyncingTracking ? 'animate-spin' : ''}`} />
                  <span>{isSyncingTracking ? 'Sincronizando...' : 'Sincronizar envíos'}</span>
                </button>
              )}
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
                      <th className="p-3.5">Entrega / Destino</th>
                      <th className="p-3.5">Prendas</th>
                      <th className="p-3.5">Total</th>
                      <th className="p-3.5">Estado & Seguimiento</th>
                      <th className="p-3.5">Gestión</th>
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
                          {order.shippingMode === 'por_pagar' && (
                            <span className="mt-1 inline-block px-2 py-0.5 rounded-full bg-red-50 text-red-700 border border-red-200 text-[9px] font-bold uppercase tracking-wider">
                              Blue Express · Por pagar
                            </span>
                          )}
                          {order.shippingMode === 'pickup_concepcion' && (
                            <span className="mt-1 inline-block px-2 py-0.5 rounded-full bg-black text-white text-[9px] font-bold uppercase tracking-wider">
                              Retiro Espacio Huellas
                            </span>
                          )}
                          {order.shippingMode === 'delivery_arauco' && (
                            <span className="mt-1 inline-block px-2 py-0.5 rounded-full bg-black text-white text-[9px] font-bold uppercase tracking-wider">
                              Delivery Arauco (Fin de sem.)
                            </span>
                          )}
                          {(!order.shippingMode || order.shippingMode === 'prepaid') &&
                            order.shippingCost === 0 && (
                              <span className="mt-1 inline-block px-2 py-0.5 rounded-full bg-surface-100 text-black border border-surface-300 text-[9px] font-bold uppercase tracking-wider">
                                Blue Express · Envío gratis
                              </span>
                            )}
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
                          <div className="space-y-1.5">
                            <span
                              className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                                ['approved', 'shipped', 'out_for_delivery', 'ready_for_pickup', 'delivered'].includes(
                                  order.status
                                )
                                  ? 'bg-black text-white'
                                  : order.status === 'in_process' || order.status === 'ready_to_ship'
                                  ? 'bg-surface-800 text-white'
                                  : order.status === 'pending'
                                  ? 'bg-surface-200 text-black'
                                  : 'bg-red-600 text-white'
                              }`}
                            >
                              {order.status === 'approved' && <CheckCircle2 className="w-3 h-3 text-red-500" />}
                              {order.status === 'pending' && <AlertCircle className="w-3 h-3" />}
                              {order.status === 'approved'
                                ? 'Pago confirmado'
                                : order.status === 'in_process'
                                ? 'En preparación'
                                : order.status === 'ready_to_ship'
                                ? 'Listo p/ envío'
                                : order.status === 'pending'
                                ? 'Pendiente'
                                : order.status === 'shipped'
                                ? 'Enviado BX'
                                : order.status === 'out_for_delivery'
                                ? 'En reparto'
                                : order.status === 'ready_for_pickup'
                                ? 'Listo p/ retiro'
                                : order.status === 'delivered'
                                ? 'Entregado'
                                : order.status}
                            </span>

                            {order.trackingNumber && (
                              <div className="flex items-center gap-1 text-[11px] font-mono text-surface-700">
                                <Truck className="w-3 h-3 text-black flex-shrink-0" />
                                {order.trackingUrl ? (
                                  <a
                                    href={order.trackingUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="underline hover:text-black inline-flex items-center gap-0.5"
                                    title="Abrir rastreo Blue Express"
                                  >
                                    <span>{order.trackingNumber}</span>
                                    <ExternalLink className="w-2.5 h-2.5" />
                                  </a>
                                ) : (
                                  <span>{order.trackingNumber}</span>
                                )}
                              </div>
                            )}

                            {order.notifiedStatuses && order.notifiedStatuses.length > 0 && (
                              <div
                                className="inline-flex items-center gap-1 text-[10px] text-surface-500"
                                title={`Estados avisados por correo: ${order.notifiedStatuses
                                  .map((s) => ORDER_STATUS_TEXT[s] || s)
                                  .join(', ')}`}
                              >
                                <Mail className="w-2.5 h-2.5 text-surface-500 flex-shrink-0" />
                                <span>
                                  {order.notifiedStatuses.length} correo
                                  {order.notifiedStatuses.length !== 1 ? 's' : ''} enviado
                                  {order.notifiedStatuses.length !== 1 ? 's' : ''}
                                </span>
                              </div>
                            )}
                          </div>
                        </td>
                        <td className="p-3.5 whitespace-nowrap">
                          <div className="flex flex-col gap-1.5">
                            {(() => {
                              const nextAction = getNextStepAction(order);
                              if (!nextAction) return null;
                              return (
                                <button
                                  type="button"
                                  disabled={updatingOrderId === order.id}
                                  onClick={() => handleOrderStatusChange(order, nextAction.status)}
                                  className={`px-2.5 py-1 rounded text-[10px] font-bold uppercase tracking-wider inline-flex items-center justify-center gap-1 transition disabled:opacity-50 ${
                                    nextAction.requiresManualTracking
                                      ? 'bg-red-600 hover:bg-red-700 text-white'
                                      : 'bg-black hover:bg-surface-800 text-white'
                                  }`}
                                  title={
                                    nextAction.requiresManualTracking
                                      ? 'Abrir ingreso manual de N° de seguimiento Blue Express'
                                      : `Avanzar a ${nextAction.label} y enviar correo automático`
                                  }
                                >
                                  <ArrowRight className="w-3 h-3" />
                                  <span>{nextAction.label}</span>
                                </button>
                              );
                            })()}
                            <select
                              value={order.status}
                              disabled={updatingOrderId === order.id}
                              onChange={(e) => handleOrderStatusChange(order, e.target.value as any)}
                              className="text-xs bg-surface-50 border border-surface-300 rounded px-2 py-1 focus:outline-none focus:border-black font-semibold"
                            >
                              <option value="pending">Pendiente</option>
                              <option value="approved">Pago confirmado</option>
                              <option value="in_process">En preparación</option>
                              <option value="ready_to_ship">Listo para envío</option>
                              <option value="shipped">Enviado (Blue Express)</option>
                              <option value="out_for_delivery">En reparto hoy</option>
                              <option value="ready_for_pickup">Listo para retiro</option>
                              <option value="delivered">Entregado</option>
                              <option value="rejected">Rechazado</option>
                            </select>
                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => handleOpenTrackingModal(order)}
                                className="flex-1 px-2 py-1 bg-surface-100 hover:bg-black hover:text-white text-black rounded text-[10px] font-bold uppercase tracking-wider inline-flex items-center justify-center gap-1 transition"
                              >
                                <Truck className="w-3 h-3" />
                                <span>{order.trackingNumber ? 'N° Blue Express' : '+ Código BX'}</span>
                              </button>
                              <button
                                type="button"
                                disabled={updatingOrderId === order.id}
                                onClick={() => handleResendOrderEmail(order)}
                                className="px-2 py-1 bg-surface-100 hover:bg-black hover:text-white text-surface-700 rounded text-[10px] font-bold inline-flex items-center justify-center transition disabled:opacity-50"
                                title={`Reenviar correo de "${ORDER_STATUS_TEXT[order.status]}" a ${order.customer.email}`}
                              >
                                <Mail className="w-3 h-3" />
                              </button>
                              <a
                                href={`/api/orders/${encodeURIComponent(order.id)}/receipt`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="px-2 py-1 bg-surface-100 hover:bg-red-600 hover:text-white text-surface-700 rounded text-[10px] font-bold inline-flex items-center justify-center transition"
                                title={`Descargar Boleta PDF de ${order.orderNumber}`}
                              >
                                <FileDown className="w-3 h-3" />
                              </a>
                            </div>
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

      {/* TAB 4: SITE TEXTS EDITOR */}
      {activeTab === 'texts' && (
        <form onSubmit={handleSaveSiteTexts} className="space-y-8 animate-fade-in max-w-4xl">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-xl font-serif font-bold text-black">Editor de Textos de la Tienda</h2>
              <p className="text-xs text-surface-500 mt-0.5">
                Edita titulares, anuncios, historia de marca, popup de bienvenida y datos de contacto en vivo.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleResetSiteTexts}
                disabled={isSavingTexts}
                className="px-4 py-2.5 bg-surface-100 hover:bg-surface-200 text-surface-700 text-xs font-bold uppercase tracking-wider rounded-full flex items-center gap-1.5 transition"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Restaurar</span>
              </button>
              <button
                type="submit"
                disabled={isSavingTexts}
                className="px-6 py-2.5 bg-black hover:bg-red-600 text-white text-xs font-bold uppercase tracking-wider rounded-full transition shadow-md disabled:opacity-50"
              >
                {isSavingTexts ? 'Guardando...' : 'Guardar Textos'}
              </button>
            </div>
          </div>

          {textsFeedback && (
            <div
              className={`p-4 rounded-2xl text-xs font-semibold flex items-center gap-2 ${
                textsFeedback.isError
                  ? 'bg-red-50 text-red-700'
                  : 'bg-black text-white'
              }`}
            >
              <CheckCircle2 className="w-4 h-4 text-red-500 flex-shrink-0" />
              <span>{textsFeedback.text}</span>
            </div>
          )}

          {/* 1. Hero Banner */}
          <div className="bg-white p-6 rounded-2xl border border-surface-200 shadow-sm space-y-4 text-xs">
            <h3 className="text-sm font-serif font-bold text-black border-b border-surface-100 pb-2">
              1. Portada Principal (Hero)
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block font-bold text-black uppercase tracking-wider mb-1">Etiqueta superior</label>
                <input
                  type="text"
                  value={siteTextsForm.heroTag}
                  onChange={(e) => setSiteTextsForm({ ...siteTextsForm, heroTag: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-surface-50 border border-surface-300 rounded-xl focus:outline-none focus:border-black"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-bold text-black uppercase tracking-wider mb-1">Botón 1</label>
                  <input
                    type="text"
                    value={siteTextsForm.heroPrimaryCta}
                    onChange={(e) => setSiteTextsForm({ ...siteTextsForm, heroPrimaryCta: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-surface-50 border border-surface-300 rounded-xl focus:outline-none focus:border-black"
                  />
                </div>
                <div>
                  <label className="block font-bold text-black uppercase tracking-wider mb-1">Botón 2</label>
                  <input
                    type="text"
                    value={siteTextsForm.heroSecondaryCta}
                    onChange={(e) => setSiteTextsForm({ ...siteTextsForm, heroSecondaryCta: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-surface-50 border border-surface-300 rounded-xl focus:outline-none focus:border-black"
                  />
                </div>
              </div>
              <div>
                <label className="block font-bold text-black uppercase tracking-wider mb-1">Título Línea 1</label>
                <input
                  type="text"
                  value={siteTextsForm.heroTitleLine1}
                  onChange={(e) => setSiteTextsForm({ ...siteTextsForm, heroTitleLine1: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-surface-50 border border-surface-300 rounded-xl focus:outline-none focus:border-black"
                />
              </div>
              <div>
                <label className="block font-bold text-black uppercase tracking-wider mb-1">Título Línea 2 (Cursiva)</label>
                <input
                  type="text"
                  value={siteTextsForm.heroTitleLine2}
                  onChange={(e) => setSiteTextsForm({ ...siteTextsForm, heroTitleLine2: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-surface-50 border border-surface-300 rounded-xl focus:outline-none focus:border-black"
                />
              </div>
            </div>
            <div>
              <label className="block font-bold text-black uppercase tracking-wider mb-1">Subtítulo descriptivo</label>
              <textarea
                rows={2}
                value={siteTextsForm.heroSubtitle}
                onChange={(e) => setSiteTextsForm({ ...siteTextsForm, heroSubtitle: e.target.value })}
                className="w-full px-3.5 py-2.5 bg-surface-50 border border-surface-300 rounded-xl focus:outline-none focus:border-black"
              />
            </div>
            <div className="pt-2 border-t border-surface-100 grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Foto PC / Laptop (Horizontal) */}
              <div className="space-y-3">
                <label className="block font-bold text-black uppercase tracking-wider">
                  Foto Portada PC / Laptop (Horizontal 16:9)
                </label>
                <div className="flex flex-wrap items-center gap-2">
                  <label className="px-4 py-2 bg-black text-white rounded-full text-xs font-semibold cursor-pointer hover:bg-surface-800 transition inline-flex items-center gap-1.5">
                    <Upload className="w-3.5 h-3.5" />
                    <span>{isUploadingSiteAsset === 'heroImageUrl' ? 'Subiendo...' : 'Subir portada PC'}</span>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => handleUploadSiteImage('heroImageUrl', e)}
                    />
                  </label>
                  {siteTextsForm.heroImageUrl && (
                    <button
                      type="button"
                      onClick={() => handleRemoveSiteImage('heroImageUrl')}
                      className="px-3 py-2 text-xs text-red-600 hover:text-red-700 font-semibold underline"
                    >
                      Quitar
                    </button>
                  )}
                </div>
                {siteTextsForm.heroImageUrl && (
                  <div className="relative w-full aspect-[16/9] bg-black border border-surface-200 rounded-xl overflow-hidden shadow-sm">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={siteTextsForm.heroImageUrl}
                      alt="Vista previa portada PC"
                      className="w-full h-full object-cover object-top"
                    />
                    <span className="absolute bottom-2 left-2 bg-black/80 text-white text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full">
                      PC / Laptop activo
                    </span>
                  </div>
                )}
                <input
                  type="text"
                  placeholder="URL foto portada PC (https://...)"
                  value={siteTextsForm.heroImageUrl || ''}
                  onChange={(e) => setSiteTextsForm({ ...siteTextsForm, heroImageUrl: e.target.value })}
                  className="w-full px-3.5 py-2 bg-surface-50 border border-surface-300 rounded-xl focus:outline-none focus:border-black font-mono text-[11px]"
                />
              </div>

              {/* Foto Móvil / Celular (Vertical estilo Kadenkas) */}
              <div className="space-y-3">
                <label className="block font-bold text-black uppercase tracking-wider">
                  Foto Portada Celular (Vertical 9:16 o 4:5 — opcional)
                </label>
                <div className="flex flex-wrap items-center gap-2">
                  <label className="px-4 py-2 bg-black text-white rounded-full text-xs font-semibold cursor-pointer hover:bg-surface-800 transition inline-flex items-center gap-1.5">
                    <Upload className="w-3.5 h-3.5" />
                    <span>{isUploadingSiteAsset === 'heroMobileImageUrl' ? 'Subiendo...' : 'Subir portada Celular'}</span>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => handleUploadSiteImage('heroMobileImageUrl', e)}
                    />
                  </label>
                  {siteTextsForm.heroMobileImageUrl && (
                    <button
                      type="button"
                      onClick={() => handleRemoveSiteImage('heroMobileImageUrl')}
                      className="px-3 py-2 text-xs text-red-600 hover:text-red-700 font-semibold underline"
                    >
                      Quitar
                    </button>
                  )}
                </div>
                {siteTextsForm.heroMobileImageUrl ? (
                  <div className="relative w-40 aspect-[9/14] bg-black border border-surface-200 rounded-xl overflow-hidden shadow-sm">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={siteTextsForm.heroMobileImageUrl}
                      alt="Vista previa portada móvil"
                      className="w-full h-full object-cover object-top"
                    />
                    <span className="absolute bottom-2 left-2 bg-black/80 text-white text-[9px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full">
                      Celular activo
                    </span>
                  </div>
                ) : (
                  <p className="text-[11px] text-surface-600 leading-relaxed bg-surface-50 border border-dashed border-surface-300 rounded-xl p-3">
                    Si lo dejas vacío, en celular se adaptará la portada PC a pantalla completa. Para el encuadre ideal en móvil, sube una foto vertical.
                  </p>
                )}
                <input
                  type="text"
                  placeholder="URL foto portada Celular (https://...)"
                  value={siteTextsForm.heroMobileImageUrl || ''}
                  onChange={(e) => setSiteTextsForm({ ...siteTextsForm, heroMobileImageUrl: e.target.value })}
                  className="w-full px-3.5 py-2 bg-surface-50 border border-surface-300 rounded-xl focus:outline-none focus:border-black font-mono text-[11px]"
                />
              </div>
            </div>
          </div>

          {/* 2. Barra superior y cinta animada */}
          <div className="bg-white p-6 rounded-2xl border border-surface-200 shadow-sm space-y-5 text-xs">
            <h3 className="text-sm font-serif font-bold text-black border-b border-surface-100 pb-2">
              2. Barra de Anuncios & Cinta Animada
            </h3>
            <div>
              <label className="block font-bold text-black uppercase tracking-wider mb-1">
                Anuncios superiores rotativos (uno por línea)
              </label>
              <textarea
                rows={4}
                value={siteTextsForm.announcements.join('\n')}
                onChange={(e) =>
                  setSiteTextsForm({
                    ...siteTextsForm,
                    announcements: e.target.value.split('\n'),
                  })
                }
                className="w-full px-3.5 py-2.5 bg-surface-50 border border-surface-300 rounded-xl focus:outline-none focus:border-black font-mono text-[11px]"
              />
            </div>
            <div>
              <label className="block font-bold text-black uppercase tracking-wider mb-1">
                Frases de la cinta animada inferior (una por línea)
              </label>
              <textarea
                rows={4}
                value={siteTextsForm.marqueeItems.join('\n')}
                onChange={(e) =>
                  setSiteTextsForm({
                    ...siteTextsForm,
                    marqueeItems: e.target.value.split('\n'),
                  })
                }
                className="w-full px-3.5 py-2.5 bg-surface-50 border border-surface-300 rounded-xl focus:outline-none focus:border-black font-mono text-[11px]"
              />
            </div>
          </div>

          {/* 3. Catálogo */}
          <div className="bg-white p-6 rounded-2xl border border-surface-200 shadow-sm space-y-4 text-xs">
            <h3 className="text-sm font-serif font-bold text-black border-b border-surface-100 pb-2">
              3. Encabezado del Catálogo
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block font-bold text-black uppercase tracking-wider mb-1">Etiqueta</label>
                <input
                  type="text"
                  value={siteTextsForm.catalogTag}
                  onChange={(e) => setSiteTextsForm({ ...siteTextsForm, catalogTag: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-surface-50 border border-surface-300 rounded-xl focus:outline-none focus:border-black"
                />
              </div>
              <div>
                <label className="block font-bold text-black uppercase tracking-wider mb-1">Título</label>
                <input
                  type="text"
                  value={siteTextsForm.catalogTitle}
                  onChange={(e) => setSiteTextsForm({ ...siteTextsForm, catalogTitle: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-surface-50 border border-surface-300 rounded-xl focus:outline-none focus:border-black"
                />
              </div>
            </div>
            <div>
              <label className="block font-bold text-black uppercase tracking-wider mb-1">Subtítulo</label>
              <input
                type="text"
                value={siteTextsForm.catalogSubtitle}
                onChange={(e) => setSiteTextsForm({ ...siteTextsForm, catalogSubtitle: e.target.value })}
                className="w-full px-3.5 py-2.5 bg-surface-50 border border-surface-300 rounded-xl focus:outline-none focus:border-black"
              />
            </div>
          </div>

          {/* 4. Historia de Marca / Nosotros */}
          <div className="bg-white p-6 rounded-2xl border border-surface-200 shadow-sm space-y-4 text-xs">
            <h3 className="text-sm font-serif font-bold text-black border-b border-surface-100 pb-2">
              4. Sección &ldquo;Nosotros / Nuestra Historia&rdquo; (Founder&apos;s Note)
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block font-bold text-black uppercase tracking-wider mb-1">Etiqueta superior</label>
                <input
                  type="text"
                  value={siteTextsForm.storySubtitle || ''}
                  onChange={(e) => setSiteTextsForm({ ...siteTextsForm, storySubtitle: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-surface-50 border border-surface-300 rounded-xl focus:outline-none focus:border-black"
                />
              </div>
              <div>
                <label className="block font-bold text-black uppercase tracking-wider mb-1">Título Línea 1</label>
                <input
                  type="text"
                  value={siteTextsForm.storyTitleLine1}
                  onChange={(e) => setSiteTextsForm({ ...siteTextsForm, storyTitleLine1: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-surface-50 border border-surface-300 rounded-xl focus:outline-none focus:border-black"
                />
              </div>
              <div>
                <label className="block font-bold text-black uppercase tracking-wider mb-1">Título Línea 2 (Cursiva)</label>
                <input
                  type="text"
                  value={siteTextsForm.storyTitleLine2}
                  onChange={(e) => setSiteTextsForm({ ...siteTextsForm, storyTitleLine2: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-surface-50 border border-surface-300 rounded-xl focus:outline-none focus:border-black"
                />
              </div>
            </div>
            <div>
              <label className="block font-bold text-black uppercase tracking-wider mb-1">Historia — Párrafo 1</label>
              <textarea
                rows={3}
                value={siteTextsForm.storyParagraph}
                onChange={(e) => setSiteTextsForm({ ...siteTextsForm, storyParagraph: e.target.value })}
                className="w-full px-3.5 py-2.5 bg-surface-50 border border-surface-300 rounded-xl focus:outline-none focus:border-black"
              />
            </div>
            <div>
              <label className="block font-bold text-black uppercase tracking-wider mb-1">Historia — Párrafo 2</label>
              <textarea
                rows={3}
                value={siteTextsForm.storyParagraph2 || ''}
                onChange={(e) => setSiteTextsForm({ ...siteTextsForm, storyParagraph2: e.target.value })}
                className="w-full px-3.5 py-2.5 bg-surface-50 border border-surface-300 rounded-xl focus:outline-none focus:border-black"
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block font-bold text-black uppercase tracking-wider mb-1">Pie de foto / Frase</label>
                <input
                  type="text"
                  value={siteTextsForm.storyPhotoCaption}
                  onChange={(e) => setSiteTextsForm({ ...siteTextsForm, storyPhotoCaption: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-surface-50 border border-surface-300 rounded-xl focus:outline-none focus:border-black"
                />
              </div>
              <div>
                <label className="block font-bold text-black uppercase tracking-wider mb-1">Firma de la fundadora</label>
                <input
                  type="text"
                  value={siteTextsForm.storySignature}
                  onChange={(e) => setSiteTextsForm({ ...siteTextsForm, storySignature: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-surface-50 border border-surface-300 rounded-xl focus:outline-none focus:border-black"
                />
              </div>
            </div>
            <div className="pt-2 border-t border-surface-100 space-y-3">
              <label className="block font-bold text-black uppercase tracking-wider">
                Foto de la fundadora / historia de marca (se publica automáticamente al subir)
              </label>
              <div className="flex flex-wrap items-center gap-2">
                <label className="px-4 py-2 bg-black text-white rounded-full text-xs font-semibold cursor-pointer hover:bg-surface-800 transition inline-flex items-center gap-1.5">
                  <Upload className="w-3.5 h-3.5" />
                  <span>{isUploadingSiteAsset === 'storyImageUrl' ? 'Subiendo y publicando...' : 'Subir foto fundadora'}</span>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => handleUploadSiteImage('storyImageUrl', e)}
                  />
                </label>
                {siteTextsForm.storyImageUrl && (
                  <button
                    type="button"
                    onClick={() => handleRemoveSiteImage('storyImageUrl')}
                    className="px-3 py-2 text-xs text-red-600 hover:text-red-700 font-semibold underline"
                  >
                    Quitar foto
                  </button>
                )}
              </div>
              {siteTextsForm.storyImageUrl && (
                <div className="flex items-start gap-4 p-3 bg-surface-50 border border-surface-200 rounded-xl">
                  <div className="relative w-28 aspect-[4/5] bg-surface-100 border border-surface-200 rounded-lg overflow-hidden flex-shrink-0 shadow-sm">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={siteTextsForm.storyImageUrl}
                      alt="Vista previa foto fundadora"
                      className="w-full h-full object-cover object-center"
                    />
                  </div>
                  <div className="space-y-1.5 pt-1">
                    <span className="inline-block bg-black text-white text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full">
                      Foto exclusiva de la fundadora (/nosotros)
                    </span>
                    <p className="text-[11px] text-surface-600 leading-relaxed">
                      Guardada en su propia carpeta independiente. Solo aparece en &ldquo;Nuestra historia&rdquo; (/nosotros) y nunca se mezcla con prendas ni con la portada.
                    </p>
                  </div>
                </div>
              )}
              <input
                type="text"
                placeholder="URL de foto de la fundadora (https://...)"
                value={siteTextsForm.storyImageUrl || ''}
                onChange={(e) => setSiteTextsForm({ ...siteTextsForm, storyImageUrl: e.target.value })}
                className="w-full px-3.5 py-2 bg-surface-50 border border-surface-300 rounded-xl focus:outline-none focus:border-black font-mono text-[11px]"
              />
            </div>
          </div>

          {/* 5. Popup de Descuento */}
          <div className="bg-white p-6 rounded-2xl border border-surface-200 shadow-sm space-y-4 text-xs">
            <h3 className="text-sm font-serif font-bold text-black border-b border-surface-100 pb-2">
              5. Popup de Descuento (Primera Compra)
            </h3>
            <div>
              <label className="block font-bold text-black uppercase tracking-wider mb-1">Título del Popup</label>
              <input
                type="text"
                value={siteTextsForm.promoTitle}
                onChange={(e) => setSiteTextsForm({ ...siteTextsForm, promoTitle: e.target.value })}
                className="w-full px-3.5 py-2.5 bg-surface-50 border border-surface-300 rounded-xl focus:outline-none focus:border-black"
              />
            </div>
            <div>
              <label className="block font-bold text-black uppercase tracking-wider mb-1">Mensaje del Popup</label>
              <textarea
                rows={2}
                value={siteTextsForm.promoSubtitle}
                onChange={(e) => setSiteTextsForm({ ...siteTextsForm, promoSubtitle: e.target.value })}
                className="w-full px-3.5 py-2.5 bg-surface-50 border border-surface-300 rounded-xl focus:outline-none focus:border-black"
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block font-bold text-black uppercase tracking-wider mb-1">Texto del botón</label>
                <input
                  type="text"
                  value={siteTextsForm.promoButtonText}
                  onChange={(e) => setSiteTextsForm({ ...siteTextsForm, promoButtonText: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-surface-50 border border-surface-300 rounded-xl focus:outline-none focus:border-black"
                />
              </div>
              <div>
                <label className="block font-bold text-black uppercase tracking-wider mb-1">Texto enlace cerrar</label>
                <input
                  type="text"
                  value={siteTextsForm.promoDismissText}
                  onChange={(e) => setSiteTextsForm({ ...siteTextsForm, promoDismissText: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-surface-50 border border-surface-300 rounded-xl focus:outline-none focus:border-black"
                />
              </div>
            </div>
          </div>

          {/* 6. Footer, Contacto e Instagram */}
          <div className="bg-white p-6 rounded-2xl border border-surface-200 shadow-sm space-y-4 text-xs">
            <h3 className="text-sm font-serif font-bold text-black border-b border-surface-100 pb-2">
              6. Pie de Página, Contacto Oficial & Galería Instagram
            </h3>
            <div>
              <label className="block font-bold text-black uppercase tracking-wider mb-1">Descripción en Footer</label>
              <input
                type="text"
                value={siteTextsForm.footerDescription}
                onChange={(e) => setSiteTextsForm({ ...siteTextsForm, footerDescription: e.target.value })}
                className="w-full px-3.5 py-2.5 bg-surface-50 border border-surface-300 rounded-xl focus:outline-none focus:border-black"
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block font-bold text-black uppercase tracking-wider mb-1">
                  WhatsApp (solo números con código país, ej: 56976689003)
                </label>
                <input
                  type="text"
                  value={siteTextsForm.whatsappNumber}
                  onChange={(e) => setSiteTextsForm({ ...siteTextsForm, whatsappNumber: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-surface-50 border border-surface-300 rounded-xl focus:outline-none focus:border-black font-mono"
                />
              </div>
              <div>
                <label className="block font-bold text-black uppercase tracking-wider mb-1">Correo de contacto</label>
                <input
                  type="email"
                  value={siteTextsForm.contactEmail || ''}
                  onChange={(e) => setSiteTextsForm({ ...siteTextsForm, contactEmail: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-surface-50 border border-surface-300 rounded-xl focus:outline-none focus:border-black font-mono"
                />
              </div>
              <div>
                <label className="block font-bold text-black uppercase tracking-wider mb-1">Usuario de Instagram</label>
                <input
                  type="text"
                  value={siteTextsForm.instagramHandle || ''}
                  onChange={(e) => setSiteTextsForm({ ...siteTextsForm, instagramHandle: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-surface-50 border border-surface-300 rounded-xl focus:outline-none focus:border-black font-mono"
                />
              </div>
              <div>
                <label className="block font-bold text-black uppercase tracking-wider mb-1">URL de Instagram</label>
                <input
                  type="text"
                  value={siteTextsForm.instagramUrl}
                  onChange={(e) => setSiteTextsForm({ ...siteTextsForm, instagramUrl: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-surface-50 border border-surface-300 rounded-xl focus:outline-none focus:border-black font-mono"
                />
              </div>
            </div>

            {/* Conexión Instagram solo por URLs — Últimos 8 Posts en orden */}
            <div className="pt-3 border-t border-surface-100 space-y-3">
              <div>
                <label className="block font-bold text-black uppercase tracking-wider">
                  Posts de Instagram por URL — Últimos 8 en orden ({(siteTextsForm.instagramPosts || []).length}/8)
                </label>
                <p className="text-[11px] text-surface-500 mt-0.5">
                  Pega únicamente los enlaces de hasta 8 publicaciones o Reels de @tiendahachiko.cl. Se publican automáticamente en orden y sin desbordes.
                </p>
              </div>

              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  type="url"
                  placeholder="https://www.instagram.com/p/... o https://www.instagram.com/reel/..."
                  value={newInstagramPostUrl}
                  onChange={(e) => {
                    setInstagramPostError(null);
                    setNewInstagramPostUrl(e.target.value);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAddInstagramPost();
                    }
                  }}
                  className="flex-1 px-3.5 py-2.5 bg-surface-50 border border-surface-300 rounded-xl focus:outline-none focus:border-black font-mono text-[11px]"
                />
                <button
                  type="button"
                  disabled={
                    isSavingTexts ||
                    !newInstagramPostUrl.trim() ||
                    (siteTextsForm.instagramPosts || []).length >= 8
                  }
                  onClick={handleAddInstagramPost}
                  className="px-5 py-2.5 bg-black hover:bg-red-600 text-white rounded-xl text-xs font-bold uppercase tracking-wider inline-flex items-center justify-center gap-1.5 transition disabled:opacity-50 whitespace-nowrap"
                >
                  <Instagram className="w-3.5 h-3.5" />
                  <span>+ Agregar URL</span>
                </button>
              </div>

              {instagramPostError && (
                <p className="text-[11px] text-red-600 font-semibold">{instagramPostError}</p>
              )}

              {(siteTextsForm.instagramPosts || []).length > 0 ? (
                <div className="space-y-2.5 pt-1">
                  {(siteTextsForm.instagramPosts || []).slice(0, 8).map((postUrl, i, arr) => {
                    const parsed = parseInstagramPostUrl(postUrl);
                    const meta = instagramPostMeta[postUrl];
                    const customVid = siteTextsForm.instagramPostVideos?.[postUrl];
                    const isUploadingThisVid = uploadingInstagramVideoUrl === postUrl;
                    const isReelItem = parsed?.type === 'reel' || parsed?.type === 'tv';

                    return (
                      <div
                        key={postUrl}
                        className="px-3 py-2.5 bg-surface-50 border border-surface-200 rounded-xl space-y-2"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2 min-w-0">
                            <span className="px-2 py-0.5 bg-black text-white text-[10px] font-mono font-bold rounded-full flex-shrink-0">
                              #{i + 1}
                            </span>
                            <span className="px-2 py-0.5 bg-white border border-surface-300 text-black text-[9px] font-bold uppercase tracking-wider rounded-full flex-shrink-0">
                              {isReelItem ? 'REEL' : 'POST'}
                            </span>
                            <a
                              href={postUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-[11px] font-mono text-black hover:underline truncate inline-flex items-center gap-1 min-w-0"
                            >
                              <span className="truncate">{postUrl}</span>
                              <ExternalLink className="w-3 h-3 flex-shrink-0 text-surface-400" />
                            </a>
                          </div>

                          <div className="flex items-center gap-1 flex-shrink-0">
                            <button
                              type="button"
                              disabled={i === 0 || isSavingTexts}
                              onClick={() => handleMoveInstagramPost(i, -1)}
                              className="p-1 bg-white hover:bg-black hover:text-white border border-surface-200 rounded-lg transition disabled:opacity-30"
                              title="Subir posición"
                            >
                              <ChevronUp className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              disabled={i === arr.length - 1 || isSavingTexts}
                              onClick={() => handleMoveInstagramPost(i, 1)}
                              className="p-1 bg-white hover:bg-black hover:text-white border border-surface-200 rounded-lg transition disabled:opacity-30"
                              title="Bajar posición"
                            >
                              <ChevronDown className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleRemoveInstagramPost(postUrl)}
                              className="p-1 text-surface-400 hover:text-red-600 transition"
                              title="Quitar URL"
                            >
                              <X className="w-4 h-4" />
                            </button>
                          </div>
                        </div>

                        {/* Playback status + optional 1-click MP4/MOV video uploader for copyright-blocked Reels */}
                        <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-surface-200/70">
                          <div className="flex items-center gap-1.5 flex-wrap text-[10px]">
                            {customVid ? (
                              <span className="px-2 py-0.5 rounded-full bg-black text-white font-semibold">
                                Video MP4 propio · Autoplay activo
                              </span>
                            ) : meta?.hasVideo ? (
                              <span className="px-2 py-0.5 rounded-full bg-black text-white font-semibold">
                                Video automático desde Instagram
                              </span>
                            ) : meta && meta.slideCount > 1 ? (
                              <span className="px-2 py-0.5 rounded-full bg-black text-white font-semibold">
                                Carrusel automático ({meta.slideCount} fotos)
                              </span>
                            ) : isReelItem && meta?.copyrightBlocked ? (
                              <span className="px-2 py-0.5 rounded-full bg-red-50 text-red-700 border border-red-200 font-semibold">
                                Música con copyright (Instagram bloquea el video) — sube el clip MP4/MOV para autoplay
                              </span>
                            ) : (
                              <span className="px-2 py-0.5 rounded-full bg-white text-black border border-surface-300 font-medium">
                                Visual limpio activo
                              </span>
                            )}
                          </div>

                          <div className="flex items-center gap-2">
                            <label className="px-2.5 py-1 bg-white hover:bg-black hover:text-white border border-surface-300 text-black rounded-full text-[10px] font-bold uppercase tracking-wider cursor-pointer inline-flex items-center gap-1 transition">
                              <Upload className="w-3 h-3" />
                              <span>
                                {isUploadingThisVid
                                  ? 'Subiendo video...'
                                  : customVid
                                  ? 'Cambiar MP4'
                                  : 'Subir MP4/MOV'}
                              </span>
                              <input
                                type="file"
                                accept="video/mp4,video/quicktime,video/webm"
                                disabled={Boolean(uploadingInstagramVideoUrl)}
                                className="hidden"
                                onChange={(e) => handleUploadInstagramPostVideo(postUrl, e)}
                              />
                            </label>
                            {customVid && (
                              <button
                                type="button"
                                onClick={() => handleRemoveInstagramPostVideo(postUrl)}
                                className="text-[10px] text-red-600 hover:underline font-semibold"
                              >
                                Quitar video
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="p-5 bg-surface-50 border border-dashed border-surface-300 rounded-xl text-center text-[11px] text-surface-500">
                  <Instagram className="w-5 h-5 mx-auto mb-1.5 text-surface-400" />
                  Aún no hay enlaces agregados. Pega hasta 8 URLs de posts o reels de Instagram para mostrarlos en orden en la tienda.
                </div>
              )}
            </div>
          </div>

          {/* 7. Políticas de Envío y Entrega */}
          <div className="bg-white p-6 rounded-2xl border border-surface-200 shadow-sm space-y-4 text-xs">
            <h3 className="text-sm font-serif font-bold text-black border-b border-surface-100 pb-2">
              7. Políticas de Envío y Entrega (/envios-y-pagos)
            </h3>
            <p className="text-[11px] text-surface-600 leading-relaxed">
              Edita libremente el texto oficial de despachos, retiro en Espacio Huellas Concepción, delivery en Arauco y garantía de envío. Usa líneas en blanco para separar párrafos y guiones (-) para listas.
            </p>
            <textarea
              rows={12}
              value={siteTextsForm.shippingPolicyText || ''}
              onChange={(e) =>
                setSiteTextsForm({ ...siteTextsForm, shippingPolicyText: e.target.value })
              }
              className="w-full px-3.5 py-3 bg-surface-50 border border-surface-300 rounded-xl focus:outline-none focus:border-black leading-relaxed text-black"
            />
          </div>

          {/* 8. Políticas de Cambios y Devoluciones */}
          <div className="bg-white p-6 rounded-2xl border border-surface-200 shadow-sm space-y-4 text-xs">
            <h3 className="text-sm font-serif font-bold text-black border-b border-surface-100 pb-2">
              8. Políticas de Cambios y Devoluciones (/cambios-y-devoluciones)
            </h3>
            <p className="text-[11px] text-surface-600 leading-relaxed">
              Edita el texto oficial de cambios, condiciones de prendas, lencería, ofertas, devoluciones y garantía legal. Los cambios se ven inmediatamente en la web al guardar.
            </p>
            <textarea
              rows={14}
              value={siteTextsForm.returnsPolicyText || ''}
              onChange={(e) =>
                setSiteTextsForm({ ...siteTextsForm, returnsPolicyText: e.target.value })
              }
              className="w-full px-3.5 py-3 bg-surface-50 border border-surface-300 rounded-xl focus:outline-none focus:border-black leading-relaxed text-black"
            />
          </div>

          {/* 9. Preguntas Frecuentes (/ayuda) */}
          <div className="bg-white p-6 rounded-2xl border border-surface-200 shadow-sm space-y-4 text-xs">
            <div className="flex items-center justify-between gap-3 border-b border-surface-100 pb-2">
              <h3 className="text-sm font-serif font-bold text-black">
                9. Preguntas Frecuentes (/ayuda)
              </h3>
              <button
                type="button"
                onClick={() =>
                  setSiteTextsForm({
                    ...siteTextsForm,
                    faqItems: [
                      ...(siteTextsForm.faqItems || []),
                      { q: 'Nueva pregunta frecuente', a: 'Escribe aquí la respuesta.' },
                    ],
                  })
                }
                className="px-3 py-1.5 bg-black hover:bg-red-600 text-white rounded-full text-[11px] font-bold uppercase tracking-wider inline-flex items-center gap-1 transition"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Agregar pregunta</span>
              </button>
            </div>

            <div className="space-y-4">
              {(siteTextsForm.faqItems || []).map((faq, idx) => (
                <div
                  key={idx}
                  className="p-4 bg-surface-50 border border-surface-200 rounded-xl space-y-2.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] font-bold uppercase tracking-widest text-black">
                      Pregunta #{idx + 1}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setSiteTextsForm({
                          ...siteTextsForm,
                          faqItems: (siteTextsForm.faqItems || []).filter((_, i) => i !== idx),
                        })
                      }
                      className="text-surface-500 hover:text-red-600 transition p-1"
                      title="Eliminar pregunta"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <input
                    type="text"
                    placeholder="Pregunta"
                    value={faq.q}
                    onChange={(e) => {
                      const next = [...(siteTextsForm.faqItems || [])];
                      next[idx] = { ...next[idx], q: e.target.value };
                      setSiteTextsForm({ ...siteTextsForm, faqItems: next });
                    }}
                    className="w-full px-3 py-2 bg-white border border-surface-300 rounded-lg focus:outline-none focus:border-black font-semibold text-black"
                  />
                  <textarea
                    rows={2}
                    placeholder="Respuesta"
                    value={faq.a}
                    onChange={(e) => {
                      const next = [...(siteTextsForm.faqItems || [])];
                      next[idx] = { ...next[idx], a: e.target.value };
                      setSiteTextsForm({ ...siteTextsForm, faqItems: next });
                    }}
                    className="w-full px-3 py-2 bg-white border border-surface-300 rounded-lg focus:outline-none focus:border-black text-black"
                  />
                </div>
              ))}
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={isSavingTexts}
              className="px-8 py-3 bg-black hover:bg-red-600 text-white text-xs font-bold uppercase tracking-wider rounded-full transition shadow-lg disabled:opacity-50"
            >
              {isSavingTexts ? 'Guardando...' : 'Guardar Todos los Textos'}
            </button>
          </div>
        </form>
      )}

      {/* TAB: REVIEWS MODERATION */}
      {activeTab === 'reviews' && (
        <div className="space-y-6 animate-fade-in">
          <div>
            <h2 className="text-xl font-serif font-bold text-black">Opiniones de Clientas ({reviews.length})</h2>
            <p className="text-xs text-surface-500 mt-0.5">
              Revisa o elimina las opiniones enviadas por tus clientas en la tienda.
            </p>
          </div>

          {reviews.length === 0 ? (
            <div className="bg-white p-12 rounded-2xl border border-surface-200 text-center text-xs text-surface-500">
              Todavía no hay opiniones publicadas por clientas.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {reviews.map((rev) => (
                <div
                  key={rev.id}
                  className="bg-white p-5 rounded-2xl border border-surface-200 flex flex-col justify-between gap-4"
                >
                  <div className="flex gap-4">
                    {rev.photoUrl && (
                      <a
                        href={rev.photoUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="relative w-20 h-24 rounded-xl overflow-hidden border border-surface-200 flex-shrink-0 bg-surface-100"
                        title="Abrir foto original"
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={rev.photoUrl}
                          alt={`Foto de ${rev.author}`}
                          className="w-full h-full object-cover"
                        />
                      </a>
                    )}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2 mb-2">
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <p className="text-xs font-bold text-black">{rev.author}</p>
                            {rev.verified && (
                              <span className="px-2 py-0.5 bg-black text-white text-[9px] font-bold uppercase tracking-wider rounded-full">
                                Compra verificada
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] text-surface-500 truncate">
                            {rev.productName} {rev.instagramHandle ? `· ${rev.instagramHandle}` : ''}
                          </p>
                        </div>
                        <button
                          onClick={() => handleDeleteReview(rev.id)}
                          className="p-2 text-surface-400 hover:text-red-600 transition flex-shrink-0"
                          title="Eliminar opinión"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>

                      {(rev.sizePurchased || rev.fit) && (
                        <div className="flex flex-wrap gap-1.5 mb-2 text-[10px]">
                          {rev.sizePurchased && (
                            <span className="px-2 py-0.5 bg-surface-100 text-black rounded-full font-semibold">
                              Talla {rev.sizePurchased}
                            </span>
                          )}
                          {rev.fit && (
                            <span className="px-2 py-0.5 bg-surface-100 text-surface-700 rounded-full">
                              Calce:{' '}
                              {rev.fit === 'small'
                                ? 'Pequeño'
                                : rev.fit === 'large'
                                ? 'Holgado'
                                : 'Talla exacta'}
                            </span>
                          )}
                        </div>
                      )}

                      <p className="text-xs text-surface-700 italic leading-relaxed">
                        &ldquo;{rev.comment}&rdquo;
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-surface-400 pt-2 border-t border-surface-100">
                    <span>
                      {'★'.repeat(rev.rating)} ({rev.rating}/5)
                      {typeof rev.helpfulCount === 'number' && rev.helpfulCount > 0
                        ? ` · ${rev.helpfulCount} útil`
                        : ''}
                    </span>
                    <span>{rev.date}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* MODAL: ORDER TRACKING & STATUS */}
      {trackingModalOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm overflow-y-auto">
          <div className="bg-white max-w-lg w-full p-6 sm:p-8 rounded-3xl shadow-2xl relative my-8 animate-fade-in">
            <button
              onClick={() => setTrackingModalOrder(null)}
              className="absolute top-5 right-5 p-2 text-surface-400 hover:text-black rounded-full"
            >
              <X className="w-5 h-5" />
            </button>

            <h3 className="text-xl font-serif font-bold text-black mb-1">
              Seguimiento — {trackingModalOrder.orderNumber}
            </h3>
            <p className="text-xs text-surface-500 mb-6">
              {trackingModalOrder.customer.firstName} {trackingModalOrder.customer.lastName} ·{' '}
              {trackingModalOrder.customer.commune}, {trackingModalOrder.customer.region}
            </p>

            <form onSubmit={handleSaveTracking} className="space-y-4 text-xs">
              {trackingForm.status === 'shipped' && (
                <div className="p-3.5 bg-surface-50 border-l-2 border-red-600 text-[11px] text-surface-700 leading-relaxed">
                  Ingresa el <strong className="text-black">número de seguimiento manual de Blue Express</strong>. Al guardar, se generará el enlace oficial de rastreo y se enviará el correo automático a la clienta.
                </div>
              )}

              {trackingModalError && (
                <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-xs text-red-700 font-semibold">
                  {trackingModalError}
                </div>
              )}

              <div>
                <label className="block font-bold text-black uppercase tracking-wider mb-1">
                  Estado del pedido
                </label>
                <select
                  value={trackingForm.status}
                  onChange={(e) => {
                    setTrackingModalError(null);
                    setTrackingForm({ ...trackingForm, status: e.target.value as Order['status'] });
                  }}
                  className="w-full px-3.5 py-2.5 bg-surface-50 border border-surface-300 rounded-xl focus:outline-none focus:border-black font-semibold text-black"
                >
                  <option value="pending">Pendiente</option>
                  <option value="approved">Pago confirmado</option>
                  <option value="in_process">En preparación</option>
                  <option value="ready_to_ship">Pedido listo para envío</option>
                  <option value="shipped">Enviado (Blue Express)</option>
                  <option value="out_for_delivery">En reparto hoy</option>
                  <option value="ready_for_pickup">Listo para retiro</option>
                  <option value="delivered">Entregado</option>
                  <option value="rejected">Rechazado</option>
                </select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-black uppercase tracking-wider mb-1">
                    Empresa de envío
                  </label>
                  <select
                    value={trackingForm.trackingCarrier}
                    onChange={(e) =>
                      setTrackingForm({ ...trackingForm, trackingCarrier: e.target.value })
                    }
                    className="w-full px-3.5 py-2.5 bg-surface-50 border border-surface-300 rounded-xl focus:outline-none focus:border-black font-semibold text-black"
                  >
                    <option value="Blue Express">Blue Express</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-black uppercase tracking-wider mb-1">
                    N° de seguimiento Blue Express {trackingForm.status === 'shipped' ? '*' : ''}
                  </label>
                  <input
                    type="text"
                    required={trackingForm.status === 'shipped'}
                    autoFocus={trackingForm.status === 'shipped'}
                    placeholder="Ej: 9981234567"
                    value={trackingForm.trackingNumber}
                    onChange={(e) => {
                      setTrackingModalError(null);
                      setTrackingForm({ ...trackingForm, trackingNumber: e.target.value });
                    }}
                    className="w-full px-3.5 py-2.5 bg-surface-50 border border-surface-300 rounded-xl focus:outline-none focus:border-black font-mono font-semibold text-black"
                  />
                </div>
              </div>

              {trackingForm.trackingNumber.trim() && !trackingForm.trackingUrl.trim() && (
                <p className="text-[11px] text-surface-500 font-mono truncate">
                  Link automático: https://www.blue.cl/seguimiento/?n_seguimiento={trackingForm.trackingNumber.trim()}
                </p>
              )}

              <div>
                <label className="block font-bold text-surface-500 uppercase tracking-wider mb-1">
                  Link de rastreo personalizado (opcional — se genera automático para Blue Express)
                </label>
                <input
                  type="url"
                  placeholder="https://www.blue.cl/seguimiento/..."
                  value={trackingForm.trackingUrl}
                  onChange={(e) =>
                    setTrackingForm({ ...trackingForm, trackingUrl: e.target.value })
                  }
                  className="w-full px-3.5 py-2.5 bg-surface-50 border border-surface-300 rounded-xl focus:outline-none focus:border-black font-mono text-[11px]"
                />
              </div>

              <div>
                <label className="block font-bold text-surface-500 uppercase tracking-wider mb-1">
                  Instrucciones de retiro (opcional — si el estado es &ldquo;Listo para retiro&rdquo;)
                </label>
                <input
                  type="text"
                  placeholder="Ej: Punto Blue Providencia, Av. Providencia 1234 (lun-vie 9:00-19:00)"
                  value={trackingForm.pickupInstructions}
                  onChange={(e) =>
                    setTrackingForm({ ...trackingForm, pickupInstructions: e.target.value })
                  }
                  className="w-full px-3.5 py-2.5 bg-surface-50 border border-surface-300 rounded-xl focus:outline-none focus:border-black text-xs"
                />
              </div>

              <label className="flex items-center gap-2.5 pt-1 cursor-pointer">
                <input
                  type="checkbox"
                  checked={trackingForm.notifyCustomer}
                  onChange={(e) =>
                    setTrackingForm({ ...trackingForm, notifyCustomer: e.target.checked })
                  }
                  className="w-4 h-4 rounded text-black"
                />
                <span className="font-medium text-black">
                  Enviar correo automático a {trackingModalOrder.customer.email} con el nuevo estado y código
                </span>
              </label>

              <div className="pt-4 border-t border-surface-200 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setTrackingModalOrder(null)}
                  className="px-5 py-2.5 rounded-full text-surface-600 hover:bg-surface-100 font-bold text-xs uppercase tracking-wider"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={isSavingTracking}
                  className="px-6 py-2.5 bg-black hover:bg-red-600 text-white rounded-full font-bold text-xs uppercase tracking-wider transition shadow-lg disabled:opacity-50"
                >
                  {isSavingTracking ? 'Guardando...' : 'Guardar seguimiento'}
                </button>
              </div>
            </form>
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
                    {categories
                      .filter((c) => c.id !== 'todos')
                      .map((c) => (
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
                    min={100}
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
                    min={0}
                    placeholder="42990"
                    value={productForm.originalPrice}
                    onChange={(e) => setProductForm({ ...productForm, originalPrice: e.target.value })}
                    className="w-full px-3 py-2.5 bg-surface-50 border border-surface-300 rounded-xl focus:outline-none focus:border-black font-medium text-surface-700"
                  />
                </div>
              </div>

              {/* Multi Image Upload */}
              <div className="p-4 bg-surface-50 rounded-2xl space-y-3">
                <label className="block font-bold text-black uppercase tracking-wider">
                  Fotos de la Prenda ({productForm.images.length})
                </label>

                <div className="flex flex-wrap items-center gap-2">
                  <input
                    type="file"
                    ref={fileInputRef}
                    accept="image/*"
                    multiple
                    onChange={handleImageFileChange}
                    className="hidden"
                  />
                  <button
                    type="button"
                    disabled={isUploadingImage}
                    onClick={() => fileInputRef.current?.click()}
                    className="px-4 py-2 bg-black hover:bg-red-600 text-white rounded-full font-bold text-xs uppercase tracking-wider flex items-center gap-2 transition disabled:opacity-50"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>{isUploadingImage ? 'Subiendo...' : 'Subir Fotos desde dispositivo'}</span>
                  </button>
                </div>

                <div className="flex gap-2">
                  <input
                    type="text"
                    placeholder="O pega URL de imagen (https://...) y presiona Agregar"
                    value={newImageUrl}
                    onChange={(e) => setNewImageUrl(e.target.value)}
                    className="flex-1 px-3 py-2 bg-white border border-surface-300 rounded-xl text-xs font-mono"
                  />
                  <button
                    type="button"
                    onClick={handleAddImageUrl}
                    className="px-3.5 py-2 bg-surface-200 hover:bg-black hover:text-white text-black rounded-xl font-bold text-xs transition"
                  >
                    Agregar URL
                  </button>
                </div>

                {productForm.images.length > 0 && (
                  <div className="flex flex-wrap gap-3 pt-1">
                    {productForm.images.map((img, idx) => (
                      <div key={`${img}-${idx}`} className="relative group w-20 h-24 bg-surface-200 rounded-xl overflow-hidden shadow-sm">
                        <Image src={img} alt={`Foto ${idx + 1}`} fill className="object-cover" />
                        {idx === 0 && (
                          <span className="absolute bottom-1 left-1 bg-black/80 text-white text-[9px] font-bold px-1.5 py-0.5 rounded">
                            Portada
                          </span>
                        )}
                        <button
                          type="button"
                          onClick={() => handleRemoveImage(idx)}
                          className="absolute top-1 right-1 p-1 bg-black/75 hover:bg-red-600 text-white rounded-full transition"
                          title="Quitar foto"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Official Hachiko Sizes Selection */}
              <div className="p-4 bg-surface-50 rounded-2xl space-y-2.5">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <label className="block font-bold text-black uppercase tracking-wider">
                    Tallas Disponibles (Sistema Oficial HACHIKO)
                  </label>
                  <button
                    type="button"
                    onClick={() =>
                      setProductForm((prev) => ({
                        ...prev,
                        sizes: [...HACHIKO_STANDARD_SIZES],
                      }))
                    }
                    className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 bg-white hover:bg-black hover:text-white border border-surface-300 rounded-full text-black transition"
                  >
                    Seleccionar XS a XXL
                  </button>
                </div>
                <p className="text-[10px] text-surface-600">
                  XS (34–36) · S (36–38) · M (38–40) · L (40–42) · XL (42–44) · XXL (44–46/48)
                </p>
                <div className="flex gap-2 flex-wrap pt-0.5">
                  {HACHIKO_ADMIN_SIZES.map((sz) => {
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
                        className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition ${
                          isSelected
                            ? 'bg-black text-white shadow'
                            : 'bg-white border border-surface-300 text-black hover:border-black'
                        }`}
                      >
                        {sz}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Fixed Hachiko Color Palette Selector */}
              <div className="p-4 bg-surface-50 rounded-2xl space-y-3">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <label className="block font-bold text-black uppercase tracking-wider">
                    Colores Disponibles — Paleta Fija ({productForm.colors.length})
                  </label>
                  <span className="text-[10px] text-surface-600">
                    Toca para activar o quitar (sin buscar códigos)
                  </span>
                </div>

                {/* Selected Colors Summary */}
                <div className="flex flex-wrap gap-1.5 pb-2 border-b border-surface-200">
                  {productForm.colors.map((c, idx) => (
                    <span
                      key={`${c.name}-${idx}`}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-black text-white rounded-full text-[11px] font-semibold"
                    >
                      <span
                        className="w-3 h-3 rounded-full border border-white/50 flex-shrink-0"
                        style={{ backgroundColor: c.hex }}
                      />
                      <span>{c.name}</span>
                      {productForm.colors.length > 1 && (
                        <button
                          type="button"
                          onClick={() => handleRemoveColor(idx)}
                          className="text-white/70 hover:text-red-400 ml-0.5"
                          title={`Quitar ${c.name}`}
                        >
                          <X className="w-3 h-3" />
                        </button>
                      )}
                    </span>
                  ))}
                </div>

                {/* Grouped Fixed Palette Chips + Owner Custom Fixed Colors */}
                <div className="space-y-3 max-h-60 overflow-y-auto pr-1">
                  {(siteTextsForm.customColors || []).length > 0 && (
                    <div className="space-y-1.5">
                      <p className="text-[10px] font-bold uppercase tracking-widest text-black">
                        Agregados por ti ({(siteTextsForm.customColors || []).length})
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {(siteTextsForm.customColors || []).map((color) => {
                          const isSelected = productForm.colors.some(
                            (c) => c.name === color.name
                          );
                          return (
                            <div
                              key={`custom-${color.name}`}
                              className={`inline-flex items-center rounded-full border transition ${
                                isSelected
                                  ? 'bg-black text-white border-black shadow-sm'
                                  : 'bg-white text-black border-surface-300 hover:border-black'
                              }`}
                            >
                              <button
                                type="button"
                                onClick={() => handleToggleFixedColor(color)}
                                className="inline-flex items-center gap-1.5 pl-2.5 pr-1.5 py-1.5 text-[11px] font-semibold"
                              >
                                <span
                                  className={`w-3.5 h-3.5 rounded-full border flex-shrink-0 ${
                                    isSelected ? 'border-white/60' : 'border-surface-300'
                                  }`}
                                  style={{ backgroundColor: color.hex }}
                                />
                                <span>{color.name}</span>
                                {isSelected && <Check className="w-3 h-3 text-white flex-shrink-0" />}
                              </button>
                              <button
                                type="button"
                                disabled={isSavingPaletteColor}
                                onClick={() => handleDeletePermanentPaletteColor(color.name)}
                                className={`pr-2 pl-0.5 py-1.5 transition ${
                                  isSelected
                                    ? 'text-white/60 hover:text-red-400'
                                    : 'text-surface-400 hover:text-red-600'
                                }`}
                                title={`Quitar "${color.name}" de la paleta fija`}
                              >
                                <X className="w-3 h-3" />
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {COLOR_GROUPS.map((groupName) => {
                    const groupColors = HACHIKO_FIXED_COLORS.filter((c) => c.group === groupName);
                    return (
                      <div key={groupName} className="space-y-1.5">
                        <p className="text-[10px] font-bold uppercase tracking-widest text-surface-500">
                          {groupName}
                        </p>
                        <div className="flex flex-wrap gap-1.5">
                          {groupColors.map((color) => {
                            const isSelected = productForm.colors.some(
                              (c) => c.name === color.name
                            );
                            return (
                              <button
                                key={color.id}
                                type="button"
                                onClick={() => handleToggleFixedColor(color)}
                                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-full text-[11px] font-semibold border transition ${
                                  isSelected
                                    ? 'bg-black text-white border-black shadow-sm'
                                    : 'bg-white text-black border-surface-300 hover:border-black'
                                }`}
                              >
                                <span
                                  className={`w-3.5 h-3.5 rounded-full border flex-shrink-0 ${
                                    isSelected ? 'border-white/60' : 'border-surface-300'
                                  }`}
                                  style={{ backgroundColor: color.hex }}
                                />
                                <span>{color.name}</span>
                                {isSelected && <Check className="w-3 h-3 text-white flex-shrink-0" />}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Add New Permanent Color to Fixed Palette */}
                <div className="pt-3 border-t border-surface-200 space-y-2">
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-black">
                    + Agregar nuevo color a la paleta fija (queda guardado para todos los productos)
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      value={newPaletteColorHex}
                      onChange={(e) => setNewPaletteColorHex(e.target.value)}
                      className="w-9 h-9 rounded-lg cursor-pointer border border-surface-300 bg-white p-0.5 flex-shrink-0"
                      title="Elige el tono del nuevo color fijo"
                    />
                    <input
                      type="text"
                      placeholder="Ej: Verde Agua, Rojo Cereza, Lila Pastel..."
                      value={newPaletteColorName}
                      onChange={(e) => {
                        setPaletteColorFeedback(null);
                        setNewPaletteColorName(e.target.value);
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleAddPermanentPaletteColor();
                        }
                      }}
                      className="flex-1 px-3 py-2 bg-white border border-surface-300 rounded-xl text-xs focus:outline-none focus:border-black"
                    />
                    <button
                      type="button"
                      disabled={isSavingPaletteColor || !newPaletteColorName.trim()}
                      onClick={handleAddPermanentPaletteColor}
                      className="px-3.5 py-2 bg-black hover:bg-red-600 text-white rounded-xl font-bold text-[11px] uppercase tracking-wider transition disabled:opacity-50 whitespace-nowrap"
                    >
                      {isSavingPaletteColor ? 'Guardando...' : '+ Guardar fijo'}
                    </button>
                  </div>
                  {paletteColorFeedback && (
                    <p
                      className={`text-[11px] font-semibold ${
                        paletteColorFeedback.isError ? 'text-red-600' : 'text-black'
                      }`}
                    >
                      {paletteColorFeedback.text}
                    </p>
                  )}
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
              <div className="flex flex-wrap gap-6 pt-2">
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
                  disabled={isSavingProduct}
                  className="px-6 py-2.5 bg-black hover:bg-red-600 text-white rounded-full font-bold text-xs uppercase tracking-wider transition shadow-lg disabled:opacity-50"
                >
                  {isSavingProduct ? 'Guardando...' : 'Guardar Prenda'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
