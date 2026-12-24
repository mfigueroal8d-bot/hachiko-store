export interface Product {
  id: string;
  name: string;
  slug: string;
  price: number; // in CLP (e.g. 29990)
  originalPrice?: number;
  category: string;
  categoryLabel: string;
  images: string[];
  sizes: string[];
  colors: { name: string; hex: string }[];
  description: string;
  details: string[];
  careInstructions: string[];
  isNewArrival?: boolean;
  isBestSeller?: boolean;
  inStock: boolean;
  rating: number;
  reviewsCount: number;
  madeIn?: string;
}

export interface CartItem {
  id: string;
  productId: string;
  product: Product;
  selectedSize: string;
  selectedColor: { name: string; hex: string };
  quantity: number;
  price: number;
}

export interface CustomerDetails {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  rut: string; // Chilean National ID (e.g. 18.234.567-8)
  address: string;
  apartment?: string;
  region: string;
  commune: string;
  notes?: string;
}

export type OrderStatus =
  | 'pending'
  | 'approved'
  | 'in_process'
  | 'ready_to_ship'
  | 'shipped'
  | 'out_for_delivery'
  | 'ready_for_pickup'
  | 'delivered'
  | 'rejected';

export interface OrderStatusEvent {
  status: OrderStatus;
  at: string;
  note?: string;
  source?: 'system' | 'mercadopago' | 'admin' | 'carrier';
}

export interface CarrierCheckpoint {
  at: string;
  message: string;
  location?: string;
  tag?: string;
}

export type ShippingPaymentMode =
  | 'prepaid'
  | 'por_pagar'
  | 'pickup_concepcion'
  | 'delivery_arauco';

export interface Order {
  id: string;
  orderNumber: string;
  date: string;
  items: CartItem[];
  subtotal: number;
  shippingCost: number;
  shippingMode?: ShippingPaymentMode;
  discount: number;
  total: number;
  customer: CustomerDetails;
  status: OrderStatus;
  paymentMethod: 'mercadopago' | 'simulated';
  paymentId?: string;
  preferenceId?: string;
  trackingNumber?: string;
  trackingCarrier?: string;
  trackingUrl?: string;
  pickupInstructions?: string;
  shippedAt?: string;
  deliveredAt?: string;
  lastTrackingSyncAt?: string;
  confirmationEmailSentAt?: string;
  notifiedStatuses?: OrderStatus[];
  lastEmailSentAt?: string;
  lastEmailStatus?: OrderStatus;
  statusHistory?: OrderStatusEvent[];
  carrierEvents?: CarrierCheckpoint[];
}

export type ReviewFit = 'small' | 'true_to_size' | 'large';

export interface Review {
  id: string;
  author: string;
  instagramHandle?: string;
  rating: number;
  date: string;
  comment: string;
  productName: string;
  productId?: string;
  verified: boolean;
  photoUrl?: string;
  sizePurchased?: string;
  colorPurchased?: string;
  fit?: ReviewFit;
  helpfulCount?: number;
}

export interface Subscriber {
  id: string;
  email: string;
  phone?: string;
  source: 'welcome_popup' | 'footer_newsletter';
  createdAt: string;
}

export interface SiteTexts {
  announcements: string[];
  heroTag: string;
  heroTitleLine1: string;
  heroTitleLine2: string;
  heroSubtitle: string;
  heroPrimaryCta: string;
  heroSecondaryCta: string;
  heroImageUrl: string;
  heroMobileImageUrl?: string;
  marqueeItems: string[];
  catalogTag: string;
  catalogTitle: string;
  catalogSubtitle: string;
  storySubtitle: string;
  storyTitleLine1: string;
  storyTitleLine2: string;
  storyParagraph: string;
  storyParagraph2: string;
  storyPhotoCaption: string;
  storySignature: string;
  storyImageUrl: string;
  promoTitle: string;
  promoSubtitle: string;
  promoButtonText: string;
  promoDismissText: string;
  footerDescription: string;
  whatsappNumber: string;
  contactEmail: string;
  instagramHandle: string;
  instagramUrl: string;
  instagramFeedUrl?: string;
  instagramImages: string[];
  instagramImageLinks?: Record<string, string>;
  instagramPosts?: string[];
  instagramPostVideos?: Record<string, string>;
  customColors?: { name: string; hex: string }[];
  shippingPolicyText?: string;
  returnsPolicyText?: string;
  faqItems?: { q: string; a: string }[];
}
