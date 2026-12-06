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
  madeIn?: string; // e.g. "Hecho en Chile"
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

export interface Order {
  id: string;
  orderNumber: string;
  date: string;
  items: CartItem[];
  subtotal: number;
  shippingCost: number;
  discount: number;
  total: number;
  customer: CustomerDetails;
  status: 'pending' | 'approved' | 'in_process' | 'rejected' | 'shipped' | 'delivered';
  paymentMethod: 'mercadopago' | 'simulated';
  paymentId?: string;
  preferenceId?: string;
}

export interface Review {
  id: string;
  author: string;
  rating: number;
  date: string;
  comment: string;
  productName: string;
  verified: boolean;
  photoUrl?: string;
}

export interface OutfitLook {
  id: string;
  image: string;
  title: string;
  author: string;
  taggedProduct: {
    productId: string;
    name: string;
    price: number;
    position: { top: number; left: number };
  };
}

export interface SiteTexts {
  announcements: string[];
  heroTag: string;
  heroTitleLine1: string;
  heroTitleLine2: string;
  heroSubtitle: string;
  heroPrimaryCta: string;
  heroSecondaryCta: string;
  marqueeItems: string[];
  catalogTag: string;
  catalogTitle: string;
  catalogSubtitle: string;
  storyTitleLine1: string;
  storyTitleLine2: string;
  storyParagraph: string;
  storyPhotoCaption: string;
  storySignature: string;
  promoTitle: string;
  promoSubtitle: string;
  promoButtonText: string;
  promoDismissText: string;
  footerDescription: string;
  whatsappNumber: string;
  instagramUrl: string;
}
