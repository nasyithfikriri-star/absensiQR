/**
 * Utilitas validasi dan kompresi foto anggota di sisi klien
 * agar foto tetap tajam namun hemat ruang penyimpanan IndexedDB.
 */

const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_UPLOAD_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB
const TARGET_MAX_DIMENSION = 600;
const JPEG_QUALITY = 0.82;

export function validatePhotoFile(file: File): string | null {
  if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
    return 'Format foto harus JPG, PNG, atau WebP.';
  }
  if (file.size === 0) {
    return 'Berkas foto kosong atau rusak.';
  }
  if (file.size > MAX_UPLOAD_SIZE_BYTES) {
    return 'Ukuran foto maksimal 5 MB.';
  }
  return null;
}

export async function processMemberPhoto(file: File): Promise<string> {
  const validationError = validatePhotoFile(file);
  if (validationError) {
    throw new Error(validationError);
  }

  const rawDataUrl = await readFileAsDataUrl(file);
  const image = await loadImage(rawDataUrl);

  const { width, height } = calculateTargetSize(
    image.width,
    image.height,
    TARGET_MAX_DIMENSION
  );

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    return rawDataUrl;
  }

  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, width, height);
  ctx.drawImage(image, 0, 0, width, height);

  return canvas.toDataURL('image/jpeg', JPEG_QUALITY);
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Gagal membaca berkas foto.'));
      }
    };
    reader.onerror = () => reject(new Error('Gagal membaca berkas foto dari perangkat.'));
    reader.readAsDataURL(file);
  });
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Berkas gambar tidak valid atau tidak dapat dimuat.'));
    img.src = src;
  });
}

function calculateTargetSize(
  width: number,
  height: number,
  maxDimension: number
): { width: number; height: number } {
  if (width <= maxDimension && height <= maxDimension) {
    return { width, height };
  }
  const ratio = width / height;
  if (width >= height) {
    return {
      width: maxDimension,
      height: Math.max(1, Math.round(maxDimension / ratio)),
    };
  }
  return {
    width: Math.max(1, Math.round(maxDimension * ratio)),
    height: maxDimension,
  };
}
