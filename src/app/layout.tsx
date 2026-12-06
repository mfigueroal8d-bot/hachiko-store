import type { Metadata } from 'next';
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

export const metadata: Metadata = {
  title: 'HACHIKO — By Daniela Durán | Tienda Oficial Chile',
  description:
    'Tienda online de moda femenina en Chile. Corsets, vestidos de fiesta, tops drapeados, swimwear y calzado 100% cuero. Paga seguro con Mercado Pago en cuotas sin interés.',
  keywords: [
    'hachiko',
    'daniela duran',
    'tienda de ropa chile',
    'corset chile',
    'vestidos santiago',
    'swimwear chile',
    'calzado cuero chile',
    'mercado pago',
  ],
  icons: {
    icon: '/logo-icon-black.png',
  },
  openGraph: {
    title: 'HACHIKO — By Daniela Durán | Tienda Oficial',
    description: 'Moda de autor chilena. Envíos express a todo Chile y pagos con Mercado Pago.',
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
    <html lang="es" className="scroll-smooth">
      <body className="bg-white text-black min-h-screen flex flex-col antialiased selection:bg-red-600 selection:text-white">
        <SiteTextsProvider>
          <CartProvider>
            <AdminAccessListener />
            <AnnouncementBar />
            <Header />
            <main className="flex-1">{children}</main>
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
