import type { Metadata } from 'next';
import { Cormorant_Garamond, Plus_Jakarta_Sans } from 'next/font/google';
import './globals.css';
import { CartProvider } from '@/context/CartContext';
import { SiteTextsProvider } from '@/context/SiteTextsContext';
import { AnnouncementBar } from '@/components/AnnouncementBar';
import { Header } from '@/components/Header';
import { Footer } from '@/components/Footer';
import { CartDrawer } from '@/components/CartDrawer';
import { ProductQuickViewModal } from '@/components/ProductQuickViewModal';
import { PromoPopup } from '@/components/PromoPopup';
import { ToastContainer } from '@/components/ToastContainer';
import { AdminAccessListener } from '@/components/AdminAccessListener';

const cormorant = Cormorant_Garamond({
  subsets: ['latin'],
  weight: ['300', '400', '500', '600'],
  style: ['normal', 'italic'],
  variable: '--font-serif',
  display: 'swap',
});

const jakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['300', '400', '500', '600'],
  variable: '--font-sans',
  display: 'swap',
});

const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || 'https://www.tiendahachiko.cl').replace(/\/+$/, '');

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: 'HACHIKO — By Daniela Durán | Tienda Oficial Chile',
  description:
    'Moda femenina minimalista en Chile. Vestidos, tops y poleras, bikinis, pantalones, faldas y accesorios. Envíos a todo Chile por Blue Express y pago seguro con Mercado Pago.',
  keywords: [
    'hachiko',
    'tiendahachiko',
    'tiendahachiko.cl',
    'daniela duran',
    'tienda de ropa chile',
    'vestidos chile',
    'tops y poleras chile',
    'bikinis chile',
    'accesorios chile',
  ],
  alternates: {
    canonical: '/',
  },
  icons: {
    icon: '/logo-icon-black.png',
  },
  openGraph: {
    url: SITE_URL,
    siteName: 'HACHIKO — By Daniela Durán',
    title: 'HACHIKO — By Daniela Durán | Tienda Oficial',
    description: 'Moda femenina minimalista en Chile. Envíos por Blue Express y pago seguro con Mercado Pago.',
    locale: 'es_CL',
    type: 'website',
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="es" className={`scroll-smooth ${cormorant.variable} ${jakarta.variable}`}>
      <body className="font-sans bg-white text-black min-h-screen w-full max-w-full flex flex-col antialiased overflow-x-clip selection:bg-black selection:text-white">
        <SiteTextsProvider>
          <CartProvider>
            <AdminAccessListener />
            <AnnouncementBar />
            <Header />
            <main className="flex-1 w-full min-w-0">{children}</main>
            <Footer />
            <CartDrawer />
            <ProductQuickViewModal />
            <PromoPopup />
            <ToastContainer />
          </CartProvider>
        </SiteTextsProvider>
      </body>
    </html>
  );
}
