# 🛍️ HACHIKO — By Daniela Durán (Tienda de Ropa Online Chile)

Tienda de moda femenina de autor, diseñada e inspirada en marcas chilenas e internacionales de alta gama (Imana Swim, Kadenkas, Mauras Design, Solo Para Ellas).

Desarrollada con **Next.js 14 (App Router)**, **TypeScript**, **Tailwind CSS**, y pasarela de pago nativa con **Mercado Pago Chile**.

---

## ✨ Características Principales

1. **Diseño Editorial & Mobile-First**:
   - Barra superior de anuncios rotativa (Envíos a todo Chile, cuotas sin interés).
   - Tipografía editorial de alta costura, paleta neutra cálida con acentos terracota.
   - Logos oficiales integrados en alta definición desde los archivos de la marca.
   - Hero dinámico con llamados a la acción claros.
   - Marquee continuo con valores de marca y confianza.
   - Grid de catálogo de 2 columnas en mobile y 4 en desktop con selector de tallas y colores.
   - **Vista Rápida (Quick View)** con galería fotográfica, selector de talla chilena y tabla de medidas en centímetros.
   - **Shop The Look / Outfit Inspo**: Fotos con etiquetas interactivas de compra directa.
   - **Reseñas Verificadas**: Tarjetas testimoniales con fotos y calificación 4.9/5 (+1,730 clientas).
   - **Manifiesto de Marca**: Sección "¿Qué es Hachiko? Producción local y consciente".
   - **Popup de Bienvenida**: Captura de leads con cupón de 10% OFF (`HACHIKO10`).

2. **Bolsa de Compras Deslizante (Cart Drawer)**:
   - Barra de progreso interactiva para **Envío Gratis** (sobre $60.000 CLP).
   - Control de cantidades y selector de variantes.
   - Aplicación de cupones de descuento en tiempo real.
   - Persistencia automática en el navegador (localStorage).

3. **Checkout Seguro y Chileno**:
   - Validación algorítmica de **RUT chileno** (Módulo 11) con formato automático (`12.345.678-9`).
   - Selector inteligente de **Regiones y Comunas de Chile**.
   - Cálculo automático de costos de despacho según la zona y envío gratis si supera el umbral.
   - Validación de precios en el servidor (protección contra manipulación del frontend).

4. **Integración con Mercado Pago**:
   - Generación de preferencias con el SDK oficial v2 de Mercado Pago.
   - Soporte para pagos con Tarjeta de Crédito (hasta 6 cuotas sin interés), Débito, Redcompra y Webpay.
   - Webhook oficial (`/api/webhooks/mercadopago`) para sincronizar estados de pago.
   - **Modo Simulación Integrado**: Si no se configuran claves en `.env.local`, el sistema ejecuta un flujo simulado para pruebas completas sin necesidad de credenciales bancarias.

5. **Panel de Administración (`/admin`)**:
   - Monitoreo en tiempo real de pedidos recibidos.
   - Visualización de datos de clientas, RUT, comunas y detalle de prendas.
   - Cambio de estado de envío (Pendiente, Pagado, En preparación, Despachado, Entregado).

---

## 🚀 Cómo Ejecutar el Proyecto

```bash
# Instalar dependencias (ya instaladas)
npm install

# Iniciar servidor de desarrollo
npm run dev

# Compilar para producción
npm run build
npm run start
```

Abre en tu navegador: [http://localhost:3000](http://localhost:3000)

Para ver el panel de administración de pedidos: [http://localhost:3000/admin](http://localhost:3000/admin)

---

## 💳 Configuración de Mercado Pago

1. Crea o inicia sesión en tu cuenta de [Mercado Pago Developers Chile](https://www.mercadopago.cl/developers/panel/app).
2. Crea una aplicación y copia tus credenciales (Access Token y Public Key).
3. Pégalas en `.env.local`:

```env
MERCADOPAGO_ACCESS_TOKEN=APP_USR-tu-access-token-aqui
NEXT_PUBLIC_MERCADOPAGO_PUBLIC_KEY=APP_USR-tu-public-key-aqui
```
