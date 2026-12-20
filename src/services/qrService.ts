import QRCode from 'qrcode';

/**
 * Menghasilkan gambar QR Code dalam format Data URL PNG dari token unik anggota.
 * Hanya mengenkode token acak — tidak pernah menyimpan nama/identitas pribadi.
 */
export async function generateQrDataUrl(token: string, size = 320): Promise<string> {
  const cleanToken = token.trim();
  if (!cleanToken) {
    throw new Error('Token QR tidak boleh kosong.');
  }

  return QRCode.toDataURL(cleanToken, {
    width: size,
    margin: 2,
    errorCorrectionLevel: 'M',
    color: {
      dark: '#1E293B',
      light: '#FFFFFF',
    },
  });
}
