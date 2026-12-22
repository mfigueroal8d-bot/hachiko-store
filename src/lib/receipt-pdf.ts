import fs from 'fs';
import path from 'path';
import { PDFDocument, PDFFont, PDFPage, StandardFonts, rgb } from 'pdf-lib';
import { Order, OrderStatus } from '@/types';
import { formatCLP } from './formatters';

const BLACK = rgb(0.067, 0.067, 0.067); // #111111
const WHITE = rgb(1, 1, 1);
const RED = rgb(0.725, 0.11, 0.11); // #B91C1C
const IVORY = rgb(0.98, 0.976, 0.969); // #FAF9F7
const BORDER = rgb(0.906, 0.898, 0.878); // #E7E5E0
const DARK_GRAY = rgb(0.267, 0.251, 0.235); // #44403C
const MUTED = rgb(0.459, 0.443, 0.42); // #75716B
const SUBTLE_WHITE = rgb(0.78, 0.78, 0.78);

const STATUS_DISPLAY: Record<OrderStatus, string> = {
  pending: 'PENDIENTE DE PAGO',
  approved: 'PAGO CONFIRMADO',
  in_process: 'EN PREPARACIÓN',
  ready_to_ship: 'LISTO PARA ENVÍO',
  shipped: 'ENVIADO · BLUE EXPRESS',
  out_for_delivery: 'EN REPARTO HOY',
  ready_for_pickup: 'LISTO PARA RETIRO',
  delivered: 'ENTREGADO',
  rejected: 'PAGO RECHAZADO',
};

/**
 * Strips characters outside WinAnsi (CP1252) so StandardFonts never fail on emojis or exotic Unicode.
 */
function safePdfText(value: unknown): string {
  const raw = String(value ?? '')
    .replace(/[\r\n\t]+/g, ' ')
    .replace(/[“”]/g, '"')
    .replace(/[‘’]/g, "'")
    .replace(/—/g, '-')
    .replace(/–/g, '-')
    .replace(/•/g, '·')
    .trim();

  // Keep printable ASCII + Latin-1 Supplement (0xA0-0xFF) supported by WinAnsi
  let out = '';
  for (let i = 0; i < raw.length; i++) {
    const code = raw.charCodeAt(i);
    if ((code >= 32 && code <= 126) || (code >= 160 && code <= 255)) {
      out += raw[i];
    }
  }
  return out.replace(/\s+/g, ' ').trim();
}

function wrapText(text: string, font: PDFFont, size: number, maxWidth: number): string[] {
  const clean = safePdfText(text);
  if (!clean) return [''];
  const words = clean.split(' ');
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (font.widthOfTextAtSize(candidate, size) <= maxWidth) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      // Hard-truncate a single overly long token (e.g. long email/URL)
      if (font.widthOfTextAtSize(word, size) > maxWidth) {
        let chunk = '';
        for (const ch of word) {
          if (font.widthOfTextAtSize(chunk + ch, size) <= maxWidth) {
            chunk += ch;
          } else {
            if (chunk) lines.push(chunk);
            chunk = ch;
          }
        }
        current = chunk;
      } else {
        current = word;
      }
    }
  }
  if (current) lines.push(current);
  return lines.length ? lines : [''];
}

function drawRightAligned(
  page: PDFPage,
  text: string,
  rightX: number,
  y: number,
  font: PDFFont,
  size: number,
  color = BLACK
) {
  const safe = safePdfText(text);
  const w = font.widthOfTextAtSize(safe, size);
  page.drawText(safe, { x: rightX - w, y, size, font, color });
}

function loadPublicAsset(filename: string): Uint8Array | null {
  try {
    const filePath = path.join(process.cwd(), 'public', filename);
    if (!fs.existsSync(filePath)) return null;
    return fs.readFileSync(filePath);
  } catch {
    return null;
  }
}

function formatChileDate(isoDate: string): string {
  try {
    const d = new Date(isoDate);
    if (Number.isNaN(d.getTime())) return isoDate;
    return d.toLocaleString('es-CL', {
      timeZone: 'America/Santiago',
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return isoDate;
  }
}

function drawFooter(
  page: PDFPage,
  pageWidth: number,
  sans: PDFFont,
  sansBold: PDFFont,
  serifItalic: PDFFont,
  pageNum: number,
  totalPages: number
) {
  // Subtle editorial note right above black footer strip
  const note = 'Comprobante de compra · HACHIKO — By Daniela Durán';
  const noteW = serifItalic.widthOfTextAtSize(safePdfText(note), 9.5);
  page.drawText(safePdfText(note), {
    x: (pageWidth - noteW) / 2,
    y: 62,
    size: 9.5,
    font: serifItalic,
    color: MUTED,
  });

  // Black editorial footer bar
  page.drawRectangle({
    x: 0,
    y: 0,
    width: pageWidth,
    height: 50,
    color: BLACK,
  });

  page.drawText(safePdfText('HACHIKO — BY DANIELA DURÁN · CHILE'), {
    x: 42,
    y: 28,
    size: 8,
    font: sansBold,
    color: WHITE,
  });

  page.drawText(
    safePdfText('www.tiendahachiko.cl  ·  Instagram @tiendahachiko.cl  ·  WhatsApp +56 9 7668 9003'),
    {
      x: 42,
      y: 14,
      size: 7.5,
      font: sans,
      color: SUBTLE_WHITE,
    }
  );

  if (totalPages > 1) {
    drawRightAligned(
      page,
      `Página ${pageNum} de ${totalPages}`,
      pageWidth - 42,
      20,
      sans,
      7.5,
      SUBTLE_WHITE
    );
  } else {
    drawRightAligned(page, 'contactohachiko@gmail.com', pageWidth - 42, 20, sans, 7.5, SUBTLE_WHITE);
  }
}

/**
 * Generates an editorial minimalist Black & White + Red PDF receipt
 * matching the official visual identity of HACHIKO — By Daniela Durán.
 */
export async function generateOrderReceiptPdf(order: Order): Promise<Buffer> {
  const pdfDoc = await PDFDocument.create();
  pdfDoc.setTitle(`Comprobante ${order.orderNumber} — HACHIKO`);
  pdfDoc.setAuthor('HACHIKO — By Daniela Durán');
  pdfDoc.setSubject(`Boleta de pedido ${order.orderNumber}`);
  pdfDoc.setCreator('HACHIKO Store');

  const sans = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const sansBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
  const serif = await pdfDoc.embedFont(StandardFonts.TimesRoman);
  const serifItalic = await pdfDoc.embedFont(StandardFonts.TimesRomanItalic);
  const mono = await pdfDoc.embedFont(StandardFonts.CourierBold);

  const pageWidth = 595.28; // A4
  const pageHeight = 841.89;
  const marginX = 42;
  const contentWidth = pageWidth - marginX * 2;

  const pages: PDFPage[] = [];
  let page = pdfDoc.addPage([pageWidth, pageHeight]);
  pages.push(page);

  // ---------- 1. BLACK EDITORIAL HEADER BANNER ----------
  const headerHeight = 114;
  page.drawRectangle({
    x: 0,
    y: pageHeight - headerHeight,
    width: pageWidth,
    height: headerHeight,
    color: BLACK,
  });

  // Subtle top red accent strip (2pt) at bottom of header
  page.drawRectangle({
    x: 0,
    y: pageHeight - headerHeight - 2.5,
    width: pageWidth,
    height: 2.5,
    color: RED,
  });

  const iconBytes = loadPublicAsset('logo-icon-white.png');
  const logoBytes = loadPublicAsset('logo-white.png');

  let logosEmbedded = false;
  if (iconBytes && logoBytes) {
    try {
      const iconImg = await pdfDoc.embedPng(iconBytes);
      const logoImg = await pdfDoc.embedPng(logoBytes);

      const iconH = 26;
      const iconW = (iconImg.width / iconImg.height) * iconH;
      page.drawImage(iconImg, {
        x: (pageWidth - iconW) / 2,
        y: pageHeight - 40,
        width: iconW,
        height: iconH,
      });

      const logoW = 156;
      const logoH = (logoImg.height / logoImg.width) * logoW;
      page.drawImage(logoImg, {
        x: (pageWidth - logoW) / 2,
        y: pageHeight - 94,
        width: logoW,
        height: logoH,
      });
      logosEmbedded = true;
    } catch {
      logosEmbedded = false;
    }
  }

  if (!logosEmbedded) {
    const title = 'HACHIKO';
    const tw = serif.widthOfTextAtSize(title, 28);
    page.drawText(title, {
      x: (pageWidth - tw) / 2,
      y: pageHeight - 62,
      size: 28,
      font: serif,
      color: WHITE,
    });
    const sub = 'BY DANIELA DURÁN';
    const sw = sans.widthOfTextAtSize(sub, 8.5);
    page.drawText(safePdfText(sub), {
      x: (pageWidth - sw) / 2,
      y: pageHeight - 82,
      size: 8.5,
      font: sans,
      color: SUBTLE_WHITE,
    });
  }

  // ---------- 2. DOCUMENT HEADER & METADATA BOX ----------
  let y = pageHeight - headerHeight - 32;

  page.drawText('COMPROBANTE DE COMPRA', {
    x: marginX,
    y: y + 10,
    size: 8,
    font: sansBold,
    color: RED,
  });

  page.drawText(safePdfText('Boleta de Pedido'), {
    x: marginX,
    y: y - 16,
    size: 25,
    font: serif,
    color: BLACK,
  });

  page.drawText(safePdfText('HACHIKO — By Daniela Durán'), {
    x: marginX,
    y: y - 34,
    size: 10,
    font: serifItalic,
    color: MUTED,
  });

  // Right metadata frame
  const metaW = 225;
  const metaH = 74;
  const metaX = pageWidth - marginX - metaW;
  const metaY = y - 46;

  page.drawRectangle({
    x: metaX,
    y: metaY,
    width: metaW,
    height: metaH,
    color: IVORY,
    borderColor: BLACK,
    borderWidth: 0.9,
  });

  const statusText = STATUS_DISPLAY[order.status] || 'PAGO CONFIRMADO';
  const paymentLabel =
    order.paymentMethod === 'simulated'
      ? 'Pago prueba'
      : order.paymentId
      ? `Mercado Pago #${safePdfText(order.paymentId).slice(-8)}`
      : 'Mercado Pago';

  const metaRows: [string, string, boolean][] = [
    ['N° ORDEN', safePdfText(order.orderNumber), true],
    ['FECHA', formatChileDate(order.date), false],
    ['ESTADO', statusText, false],
    ['PAGO', paymentLabel, false],
  ];

  let my = metaY + metaH - 16;
  for (const [label, val, isMono] of metaRows) {
    page.drawText(label, {
      x: metaX + 12,
      y: my,
      size: 7,
      font: sansBold,
      color: MUTED,
    });
    drawRightAligned(
      page,
      val,
      metaX + metaW - 12,
      my,
      isMono ? mono : label === 'ESTADO' ? sansBold : sans,
      isMono ? 9.5 : 8,
      label === 'ESTADO' ? (order.status === 'rejected' ? RED : BLACK) : BLACK
    );
    my -= 15;
  }

  y = metaY - 22;

  // ---------- 3. CUSTOMER & SHIPPING CARDS ----------
  const gap = 14;
  const cardW = (contentWidth - gap) / 2;
  const cardH = 114;
  const leftCardX = marginX;
  const rightCardX = marginX + cardW + gap;
  const cardBottomY = y - cardH;

  // Left card: Clienta
  page.drawRectangle({
    x: leftCardX,
    y: cardBottomY,
    width: cardW,
    height: cardH,
    color: IVORY,
    borderColor: BORDER,
    borderWidth: 0.8,
  });

  page.drawText('DATOS DE LA CLIENTA', {
    x: leftCardX + 14,
    y: cardBottomY + cardH - 18,
    size: 7.5,
    font: sansBold,
    color: MUTED,
  });

  const fullName = safePdfText(`${order.customer.firstName} ${order.customer.lastName}`);
  let ly = cardBottomY + cardH - 35;
  page.drawText(fullName.slice(0, 38), {
    x: leftCardX + 14,
    y: ly,
    size: 10,
    font: sansBold,
    color: BLACK,
  });
  ly -= 15;

  const clientLines = [
    `RUT: ${safePdfText(order.customer.rut)}`,
    safePdfText(order.customer.email),
    `Tel: ${safePdfText(order.customer.phone)}`,
  ];
  for (const line of clientLines) {
    page.drawText(line.slice(0, 44), {
      x: leftCardX + 14,
      y: ly,
      size: 8.5,
      font: sans,
      color: DARK_GRAY,
    });
    ly -= 13.5;
  }

  // Right card: Despacho Blue Express
  page.drawRectangle({
    x: rightCardX,
    y: cardBottomY,
    width: cardW,
    height: cardH,
    color: IVORY,
    borderColor: BORDER,
    borderWidth: 0.8,
  });

  page.drawText(
    order.shippingMode === 'pickup_concepcion'
      ? 'RETIRO · ESPACIO HUELLAS CONCEPCIÓN'
      : order.shippingMode === 'delivery_arauco'
      ? 'DELIVERY · CIUDAD DE ARAUCO'
      : 'DESPACHO · BLUE EXPRESS',
    {
      x: rightCardX + 14,
      y: cardBottomY + cardH - 18,
      size: 7.5,
      font: sansBold,
      color: MUTED,
    }
  );

  const addrLine = safePdfText(
    `${order.customer.address}${order.customer.apartment ? ` (${order.customer.apartment})` : ''}`
  );
  const addrWrapped = wrapText(addrLine, sansBold, 9, cardW - 28).slice(0, 2);

  let ry = cardBottomY + cardH - 35;
  for (const al of addrWrapped) {
    page.drawText(al, {
      x: rightCardX + 14,
      y: ry,
      size: 9,
      font: sansBold,
      color: BLACK,
    });
    ry -= 13;
  }

  const regionLines = wrapText(
    `${order.customer.commune}, ${order.customer.region}`,
    sans,
    8.5,
    cardW - 28
  ).slice(0, 2);
  for (const rl of regionLines) {
    page.drawText(rl, {
      x: rightCardX + 14,
      y: ry,
      size: 8.5,
      font: sans,
      color: DARK_GRAY,
    });
    ry -= 12;
  }
  ry -= 3;

  if (order.shippingMode === 'por_pagar') {
    page.drawText(safePdfText('MODALIDAD: ENVÍO POR PAGAR EN DESTINO'), {
      x: rightCardX + 14,
      y: ry,
      size: 7.5,
      font: sansBold,
      color: RED,
    });
  } else if (order.shippingMode === 'pickup_concepcion') {
    page.drawText(safePdfText('RETIRO GRATIS · LUN-VIE 11-19 / SÁB 11-16'), {
      x: rightCardX + 14,
      y: ry,
      size: 7.5,
      font: sansBold,
      color: RED,
    });
  } else if (order.shippingMode === 'delivery_arauco') {
    page.drawText(safePdfText('DELIVERY GRATUITO · SOLO FINES DE SEMANA'), {
      x: rightCardX + 14,
      y: ry,
      size: 7.5,
      font: sansBold,
      color: RED,
    });
  } else {
    page.drawText(
      safePdfText(
        order.shippingCost === 0
          ? 'Modalidad: Envío gratis (compra desde $69.990)'
          : `Modalidad: Envío pagado (${formatCLP(order.shippingCost)})`
      ),
      {
        x: rightCardX + 14,
        y: ry,
        size: 8,
        font: sans,
        color: DARK_GRAY,
      }
    );
  }

  if (order.trackingNumber) {
    ry -= 13;
    page.drawText(safePdfText(`Seguimiento BX: ${order.trackingNumber}`), {
      x: rightCardX + 14,
      y: ry,
      size: 8,
      font: mono,
      color: BLACK,
    });
  }

  y = cardBottomY - 26;

  // ---------- 4. ITEMS TABLE ----------
  page.drawText('DETALLE DE PRENDAS', {
    x: marginX,
    y: y + 6,
    size: 8,
    font: sansBold,
    color: MUTED,
  });

  y -= 6;

  const colProductX = marginX + 10;
  const colVariantX = marginX + 235;
  const colQtyRightX = marginX + 356;
  const colUnitRightX = marginX + 432;
  const colTotalRightX = marginX + contentWidth - 10;

  const drawTableHeader = (targetPage: PDFPage, topY: number) => {
    targetPage.drawRectangle({
      x: marginX,
      y: topY - 22,
      width: contentWidth,
      height: 22,
      color: BLACK,
    });
    const hy = topY - 14;
    targetPage.drawText('PRENDA', { x: colProductX, y: hy, size: 7.5, font: sansBold, color: WHITE });
    targetPage.drawText('TALLA / COLOR', { x: colVariantX, y: hy, size: 7.5, font: sansBold, color: WHITE });
    drawRightAligned(targetPage, 'CANT.', colQtyRightX, hy, sansBold, 7.5, WHITE);
    drawRightAligned(targetPage, 'UNITARIO', colUnitRightX, hy, sansBold, 7.5, WHITE);
    drawRightAligned(targetPage, 'SUBTOTAL', colTotalRightX, hy, sansBold, 7.5, WHITE);
    return topY - 22;
  };

  y = drawTableHeader(page, y);

  const items = Array.isArray(order.items) ? order.items : [];
  for (let i = 0; i < items.length; i++) {
    const item = items[i];
    const nameLines = wrapText(item.product?.name || 'Prenda Hachiko', sansBold, 9, 215);
    const variantText = safePdfText(
      `Talla ${item.selectedSize || 'Única'} · ${item.selectedColor?.name || 'Único'}`
    );
    const variantLines = wrapText(variantText, sans, 8, 95);
    const maxLines = Math.max(nameLines.length, variantLines.length);
    const rowHeight = Math.max(28, maxLines * 12 + 12);

    // Page break if needed (reserve room for footer)
    if (y - rowHeight < 110) {
      page = pdfDoc.addPage([pageWidth, pageHeight]);
      pages.push(page);
      y = pageHeight - 54;
      y = drawTableHeader(page, y);
    }

    if (i % 2 === 1) {
      page.drawRectangle({
        x: marginX,
        y: y - rowHeight,
        width: contentWidth,
        height: rowHeight,
        color: IVORY,
      });
    }

    // Bottom hairline border
    page.drawLine({
      start: { x: marginX, y: y - rowHeight },
      end: { x: marginX + contentWidth, y: y - rowHeight },
      thickness: 0.6,
      color: BORDER,
    });

    const firstLineY = y - 16;
    nameLines.forEach((line, idx) => {
      page.drawText(line, {
        x: colProductX,
        y: firstLineY - idx * 12,
        size: 9,
        font: sansBold,
        color: BLACK,
      });
    });

    variantLines.forEach((line, idx) => {
      page.drawText(line, {
        x: colVariantX,
        y: firstLineY - idx * 11,
        size: 8,
        font: sans,
        color: DARK_GRAY,
      });
    });

    drawRightAligned(page, String(item.quantity), colQtyRightX, firstLineY, sans, 9, BLACK);
    drawRightAligned(page, formatCLP(item.price), colUnitRightX, firstLineY, sans, 8.5, DARK_GRAY);
    drawRightAligned(
      page,
      formatCLP(item.price * item.quantity),
      colTotalRightX,
      firstLineY,
      sansBold,
      9,
      BLACK
    );

    y -= rowHeight;
  }

  // ---------- 5. TOTALS + NETO & IVA (19%) BREAKDOWN ----------
  const summaryNeededHeight = 175;
  if (y - summaryNeededHeight < 86) {
    page = pdfDoc.addPage([pageWidth, pageHeight]);
    pages.push(page);
    y = pageHeight - 60;
  }

  y -= 20;

  // Chilean tax breakdown: retail prices include 19% IVA
  const totalPaid = Math.max(0, Math.round(order.total || 0));
  const neto = Math.round(totalPaid / 1.19);
  const iva = totalPaid - neto;

  const totalsBoxW = 248;
  const totalsBoxX = marginX + contentWidth - totalsBoxW;

  // Left editorial message & tracking info
  const leftNoteW = contentWidth - totalsBoxW - 22;
  let noteY = y - 6;

  page.drawText('GRACIAS POR TU COMPRA', {
    x: marginX,
    y: noteY,
    size: 7.5,
    font: sansBold,
    color: RED,
  });
  noteY -= 15;

  const thankLines = wrapText(
    'Cada prenda Hachiko es preparada con dedicación antes de ser despachada por Blue Express. Puedes seguir tu pedido en vivo en www.tiendahachiko.cl/seguimiento.',
    sans,
    8.5,
    leftNoteW
  );
  for (const tl of thankLines) {
    page.drawText(tl, {
      x: marginX,
      y: noteY,
      size: 8.5,
      font: sans,
      color: DARK_GRAY,
    });
    noteY -= 12.5;
  }

  if (order.shippingMode === 'por_pagar') {
    noteY -= 6;
    const ppLines = wrapText(
      'Recuerda: elegiste Envío por pagar en destino. Cancelarás el valor del despacho directamente a Blue Express al recibir o retirar tu paquete.',
      sansBold,
      8,
      leftNoteW - 14
    );
    const ppBoxH = ppLines.length * 11.5 + 14;
    page.drawRectangle({
      x: marginX,
      y: noteY - ppBoxH + 10,
      width: leftNoteW,
      height: ppBoxH,
      color: IVORY,
      borderColor: BORDER,
      borderWidth: 0.6,
    });
    page.drawRectangle({
      x: marginX,
      y: noteY - ppBoxH + 10,
      width: 2.5,
      height: ppBoxH,
      color: RED,
    });
    let ppy = noteY - 3;
    for (const pl of ppLines) {
      page.drawText(pl, {
        x: marginX + 10,
        y: ppy,
        size: 8,
        font: sansBold,
        color: RED,
      });
      ppy -= 11.5;
    }
  }

  // Right Totals Breakdown Box
  let ty = y - 6;

  const drawSummaryRow = (
    label: string,
    value: string,
    opts?: { bold?: boolean; valueColor?: ReturnType<typeof rgb> }
  ) => {
    page.drawText(safePdfText(label), {
      x: totalsBoxX + 12,
      y: ty,
      size: 8.5,
      font: opts?.bold ? sansBold : sans,
      color: opts?.bold ? BLACK : DARK_GRAY,
    });
    drawRightAligned(
      page,
      value,
      totalsBoxX + totalsBoxW - 12,
      ty,
      opts?.bold ? sansBold : sans,
      8.5,
      opts?.valueColor || BLACK
    );
    ty -= 17;
  };

  drawSummaryRow('Subtotal prendas', formatCLP(order.subtotal));

  if (order.discount > 0) {
    drawSummaryRow('Descuento aplicado', `-${formatCLP(order.discount)}`, {
      valueColor: RED,
    });
  }

  if (order.shippingMode === 'por_pagar') {
    drawSummaryRow('Envío Blue Express', 'Por pagar en destino', {
      bold: true,
      valueColor: RED,
    });
  } else if (order.shippingMode === 'pickup_concepcion') {
    drawSummaryRow('Retiro Espacio Huellas', 'Gratis', { bold: true });
  } else if (order.shippingMode === 'delivery_arauco') {
    drawSummaryRow('Delivery Arauco', 'Gratis', { bold: true });
  } else if (order.shippingCost === 0) {
    drawSummaryRow('Envío Blue Express', 'Gratis', { bold: true });
  } else {
    drawSummaryRow('Envío Blue Express', formatCLP(order.shippingCost));
  }

  // Hairline separator before tax breakdown
  ty += 5;
  page.drawLine({
    start: { x: totalsBoxX + 10, y: ty },
    end: { x: totalsBoxX + totalsBoxW - 10, y: ty },
    thickness: 0.7,
    color: BORDER,
  });
  ty -= 15;

  drawSummaryRow('Monto Neto', formatCLP(neto));
  drawSummaryRow('IVA (19%)', formatCLP(iva));

  // Total Paid Black Bar
  ty -= 6;
  const totalBarH = 30;
  page.drawRectangle({
    x: totalsBoxX,
    y: ty - totalBarH + 14,
    width: totalsBoxW,
    height: totalBarH,
    color: BLACK,
  });

  page.drawText('TOTAL PAGADO', {
    x: totalsBoxX + 12,
    y: ty - 5,
    size: 9.5,
    font: sansBold,
    color: WHITE,
  });

  drawRightAligned(page, formatCLP(totalPaid), totalsBoxX + totalsBoxW - 12, ty - 6, sansBold, 11.5, WHITE);

  // Subtle outer frame around totals rows above the black bar
  page.drawRectangle({
    x: totalsBoxX,
    y: ty - totalBarH + 14,
    width: totalsBoxW,
    height: y - (ty - totalBarH + 14) + 10,
    borderColor: BORDER,
    borderWidth: 0.8,
  });

  // ---------- 6. FOOTER ON ALL PAGES ----------
  pages.forEach((p, idx) => {
    drawFooter(p, pageWidth, sans, sansBold, serifItalic, idx + 1, pages.length);
  });

  const pdfBytes = await pdfDoc.save();
  return Buffer.from(pdfBytes);
}
