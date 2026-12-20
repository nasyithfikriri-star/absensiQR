import type { Member } from '../types';

export interface PrintableCardData {
  member: Member;
  groupName: string;
  qrDataUrl: string;
}

const CARD_W = 1080;
const CARD_H = 700;

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Gagal memuat gambar kartu.'));
    img.src = src;
  });
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function drawCoverImage(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  x: number,
  y: number,
  w: number,
  h: number
) {
  const imgRatio = img.width / img.height;
  const boxRatio = w / h;
  let sx = 0;
  let sy = 0;
  let sw = img.width;
  let sh = img.height;

  if (imgRatio > boxRatio) {
    sw = img.height * boxRatio;
    sx = (img.width - sw) / 2;
  } else {
    sh = img.width / boxRatio;
    sy = (img.height - sh) / 2;
  }

  ctx.drawImage(img, sx, sy, sw, sh, x, y, w, h);
}

function wrapTextLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number
): string[] {
  const words = text.trim().split(/\s+/);
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    const test = current ? `${current} ${word}` : word;
    if (ctx.measureText(test).width <= maxWidth) {
      current = test;
    } else {
      if (current) lines.push(current);
      current = word;
      if (lines.length === maxLines - 1) break;
    }
  }
  if (current) {
    let finalLine = current;
    while (finalLine.length > 1 && ctx.measureText(finalLine).width > maxWidth) {
      finalLine = `${finalLine.slice(0, -2)}…`;
    }
    lines.push(finalLine);
  }
  return lines.slice(0, maxLines);
}

function truncateText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string {
  if (ctx.measureText(text).width <= maxWidth) return text;
  let out = text;
  while (out.length > 1 && ctx.measureText(`${out}…`).width > maxWidth) {
    out = out.slice(0, -1);
  }
  return `${out}…`;
}

/**
 * Menggambar satu kartu anggota HADIRIN pada kanvas resolusi tinggi (1080x700).
 */
export async function renderCardCanvas(
  data: PrintableCardData
): Promise<HTMLCanvasElement> {
  const canvas = document.createElement('canvas');
  canvas.width = CARD_W;
  canvas.height = CARD_H;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Browser tidak mendukung Canvas 2D.');

  // Background putih + bingkai sudut membulat
  ctx.fillStyle = '#FFFFFF';
  drawRoundedRect(ctx, 2, 2, CARD_W - 4, CARD_H - 4, 28);
  ctx.fill();
  ctx.strokeStyle = '#CBD5E1';
  ctx.lineWidth = 4;
  ctx.stroke();

  // Clip seluruh kartu agar header/footer rata sudut membulat
  ctx.save();
  drawRoundedRect(ctx, 4, 4, CARD_W - 8, CARD_H - 8, 26);
  ctx.clip();

  // Header hijau primary
  const headerH = 112;
  ctx.fillStyle = '#166534';
  ctx.fillRect(0, 0, CARD_W, headerH);

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '700 44px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.fillText('HADIRIN', 48, headerH / 2 + 2);

  ctx.fillStyle = '#D1FAE5';
  ctx.font = '600 24px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText('KARTU ANGGOTA', CARD_W - 48, headerH / 2 + 2);

  // Footer
  const footerH = 74;
  const footerY = CARD_H - footerH;
  ctx.fillStyle = '#F8FAFC';
  ctx.fillRect(0, footerY, CARD_W, footerH);
  ctx.strokeStyle = '#E2E8F0';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, footerY);
  ctx.lineTo(CARD_W, footerY);
  ctx.stroke();

  ctx.fillStyle = '#64748B';
  ctx.font = '500 22px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('Absensi Digital QR Code', 48, footerY + footerH / 2);

  ctx.fillStyle = data.member.status === 'active' ? '#16A34A' : '#64748B';
  ctx.font = '600 22px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(
    data.member.status === 'active' ? 'Aktif' : 'Nonaktif',
    CARD_W - 48,
    footerY + footerH / 2
  );

  // Foto anggota (rasio potret rapi)
  const photoX = 48;
  const photoY = headerH + 86;
  const photoW = 240;
  const photoH = 300;
  ctx.save();
  drawRoundedRect(ctx, photoX, photoY, photoW, photoH, 20);
  ctx.fillStyle = '#F1F5F9';
  ctx.fill();
  ctx.clip();
  try {
    const photoImg = await loadImage(data.member.photoDataUrl);
    drawCoverImage(ctx, photoImg, photoX, photoY, photoW, photoH);
  } catch {
    ctx.fillStyle = '#94A3B8';
    ctx.font = '600 24px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('FOTO', photoX + photoW / 2, photoY + photoH / 2);
  }
  ctx.restore();
  drawRoundedRect(ctx, photoX, photoY, photoW, photoH, 20);
  ctx.strokeStyle = '#CBD5E1';
  ctx.lineWidth = 3;
  ctx.stroke();

  // QR Code di kanan
  const qrBoxSize = 276;
  const qrBoxX = CARD_W - 48 - qrBoxSize;
  const qrBoxY = headerH + 80;
  ctx.fillStyle = '#FFFFFF';
  drawRoundedRect(ctx, qrBoxX, qrBoxY, qrBoxSize, qrBoxSize, 18);
  ctx.fill();
  ctx.strokeStyle = '#CBD5E1';
  ctx.lineWidth = 3;
  ctx.stroke();

  try {
    const qrImg = await loadImage(data.qrDataUrl);
    const pad = 16;
    ctx.drawImage(qrImg, qrBoxX + pad, qrBoxY + pad, qrBoxSize - pad * 2, qrBoxSize - pad * 2);
  } catch {
    ctx.fillStyle = '#DC2626';
    ctx.font = '600 22px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('QR GAGAL', qrBoxX + qrBoxSize / 2, qrBoxY + qrBoxSize / 2);
  }

  ctx.fillStyle = '#475569';
  ctx.font = '500 20px "IBM Plex Mono", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.fillText(data.member.qrToken, qrBoxX + qrBoxSize / 2, qrBoxY + qrBoxSize + 18);

  // Teks identitas di tengah
  const textX = photoX + photoW + 38;
  const textMaxW = qrBoxX - textX - 28;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';

  ctx.fillStyle = '#1E293B';
  ctx.font = '700 40px "Plus Jakarta Sans", system-ui, sans-serif';
  const nameLines = wrapTextLines(ctx, data.member.fullName, textMaxW, 2);
  let cursorY = photoY + 26;
  for (const line of nameLines) {
    ctx.fillText(line, textX, cursorY);
    cursorY += 50;
  }

  cursorY += 16;
  ctx.fillStyle = '#64748B';
  ctx.font = '500 20px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText('Nomor Identitas', textX, cursorY);
  cursorY += 28;

  ctx.fillStyle = '#166534';
  ctx.font = '600 28px "IBM Plex Mono", monospace';
  ctx.fillText(truncateText(ctx, data.member.identityNumber, textMaxW), textX, cursorY);
  cursorY += 50;

  ctx.fillStyle = '#64748B';
  ctx.font = '500 20px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText('Kelompok', textX, cursorY);
  cursorY += 28;

  ctx.fillStyle = '#1E293B';
  ctx.font = '600 26px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(truncateText(ctx, data.groupName, textMaxW), textX, cursorY);

  ctx.restore();
  return canvas;
}

function downloadCanvasAsPng(canvas: HTMLCanvasElement, filename: string): void {
  const link = document.createElement('a');
  link.href = canvas.toDataURL('image/png');
  link.download = filename;
  link.click();
}

export async function downloadSingleCardPng(
  data: PrintableCardData
): Promise<string> {
  const canvas = await renderCardCanvas(data);
  const safeCode = data.member.identityNumber.replace(/[^a-zA-Z0-9_-]/g, '_') || 'anggota';
  const filename = `HADIRIN_Kartu_${safeCode}.png`;
  downloadCanvasAsPng(canvas, filename);
  return filename;
}

/**
 * Menghasilkan lembar A4 portrait 300 DPI (2480 x 3508 px),
 * berisi hingga 8 kartu (2 kolom x 4 baris) per halaman dengan garis potong tipis.
 */
export async function downloadBulkA4SheetPngs(
  items: PrintableCardData[]
): Promise<{ pageCount: number; filenames: string[] }> {
  if (items.length === 0) {
    throw new Error('Tidak ada kartu yang dipilih.');
  }

  const A4_W = 2480;
  const A4_H = 3508;
  const COLS = 2;
  const ROWS = 4;
  const PER_PAGE = COLS * ROWS;

  const marginX = 120;
  const marginTop = 140;
  const marginBottom = 140;
  const gapX = 64;
  const gapY = 64;

  const cellW = Math.floor((A4_W - marginX * 2 - gapX * (COLS - 1)) / COLS);
  const cellH = Math.floor((A4_H - marginTop - marginBottom - gapY * (ROWS - 1)) / ROWS);

  // Jaga rasio kartu 1080:700 di dalam sel
  const ratio = CARD_W / CARD_H;
  let drawW = cellW;
  let drawH = Math.round(drawW / ratio);
  if (drawH > cellH) {
    drawH = cellH;
    drawW = Math.round(drawH * ratio);
  }

  const totalPages = Math.ceil(items.length / PER_PAGE);
  const filenames: string[] = [];

  for (let page = 0; page < totalPages; page += 1) {
    const sheet = document.createElement('canvas');
    sheet.width = A4_W;
    sheet.height = A4_H;
    const ctx = sheet.getContext('2d');
    if (!ctx) throw new Error('Browser tidak mendukung Canvas 2D.');

    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, A4_W, A4_H);

    // Judul halus di margin atas
    ctx.fillStyle = '#64748B';
    ctx.font = '500 28px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('HADIRIN — Lembar Cetak Kartu Anggota (A4)', marginX, 72);

    ctx.textAlign = 'right';
    ctx.fillText(`Halaman ${page + 1} dari ${totalPages}`, A4_W - marginX, 72);

    const slice = items.slice(page * PER_PAGE, (page + 1) * PER_PAGE);
    for (let i = 0; i < slice.length; i += 1) {
      const col = i % COLS;
      const row = Math.floor(i / COLS);
      const cellX = marginX + col * (cellW + gapX);
      const cellY = marginTop + row * (cellH + gapY);
      const x = cellX + Math.round((cellW - drawW) / 2);
      const y = cellY + Math.round((cellH - drawH) / 2);

      const cardCanvas = await renderCardCanvas(slice[i]);
      ctx.drawImage(cardCanvas, x, y, drawW, drawH);

      // Garis potong halus di sekitar kartu
      ctx.save();
      ctx.strokeStyle = '#94A3B8';
      ctx.setLineDash([12, 10]);
      ctx.lineWidth = 2;
      ctx.strokeRect(x - 10, y - 10, drawW + 20, drawH + 20);
      ctx.restore();
    }

    const filename =
      totalPages === 1
        ? 'HADIRIN_Kartu_A4.png'
        : `HADIRIN_Kartu_A4_Hal${page + 1}.png`;
    downloadCanvasAsPng(sheet, filename);
    filenames.push(filename);

    // Beri jeda singkat agar browser tidak memblokir unduhan multi-file
    if (page < totalPages - 1) {
      await new Promise((resolve) => window.setTimeout(resolve, 350));
    }
  }

  return { pageCount: totalPages, filenames };
}
