import { useCallback, useEffect, useRef, useState } from 'react';
import { Html5Qrcode } from 'html5-qrcode';
import { Camera, CameraOff, PauseCircle, RefreshCw } from 'lucide-react';
import {
  formatCameraLabel,
  mapCameraErrorMessage,
  selectPreferredCameraId,
  type CameraOption,
} from '../../utils/camera';

const READER_ELEMENT_ID = 'hadirin-qr-reader-region';

interface QrScannerViewProps {
  paused: boolean;
  onScanToken: (decodedText: string) => void;
  cooldownNotice?: string | null;
}

export function QrScannerView({
  paused,
  onScanToken,
  cooldownNotice,
}: QrScannerViewProps) {
  const scannerRef = useRef<Html5Qrcode | null>(null);
  const runningRef = useRef(false);
  const pausedRef = useRef(paused);
  const onScanTokenRef = useRef(onScanToken);
  const mountedRef = useRef(true);
  const transitionRef = useRef<Promise<void>>(Promise.resolve());

  const [cameras, setCameras] = useState<CameraOption[]>([]);
  const [selectedCameraId, setSelectedCameraId] = useState<string>('');
  const [isScanning, setIsScanning] = useState(false);
  const [isLoadingCameras, setIsLoadingCameras] = useState(false);
  const [isTransitioning, setIsTransitioning] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);

  useEffect(() => {
    onScanTokenRef.current = onScanToken;
  }, [onScanToken]);

  useEffect(() => {
    pausedRef.current = paused;
    const scanner = scannerRef.current;
    if (!scanner || !runningRef.current) return;

    try {
      if (paused) {
        scanner.pause(true);
      } else {
        scanner.resume();
      }
    } catch {
      // Ignore state transitions when camera is already stopped/resuming
    }
  }, [paused]);

  const stopScannerSafe = useCallback(async () => {
    const scanner = scannerRef.current;
    if (!scanner) {
      runningRef.current = false;
      if (mountedRef.current) setIsScanning(false);
      return;
    }

    if (runningRef.current) {
      try {
        await scanner.stop();
      } catch {
        // Already stopped
      }
      runningRef.current = false;
    }

    try {
      scanner.clear();
    } catch {
      // Ignore clear error
    }

    if (mountedRef.current) {
      setIsScanning(false);
    }
  }, []);

  const loadCameras = useCallback(async (): Promise<CameraOption[]> => {
    if (mountedRef.current) {
      setIsLoadingCameras(true);
      setCameraError(null);
    }

    try {
      const devices = await Html5Qrcode.getCameras();
      const normalized = devices.map((device) => ({
        id: device.id,
        label: device.label,
      }));
      if (mountedRef.current) {
        setCameras(normalized);
        if (normalized.length === 0) {
          setCameraError(
            'Tidak ada kamera terdeteksi pada perangkat ini. Gunakan input manual di bawah.'
          );
        }
      }
      return normalized;
    } catch (err) {
      if (mountedRef.current) {
        setCameras([]);
        setCameraError(mapCameraErrorMessage(err));
      }
      return [];
    } finally {
      if (mountedRef.current) {
        setIsLoadingCameras(false);
      }
    }
  }, []);

  const startScanner = useCallback(
    async (explicitCameraId?: string) => {
      transitionRef.current = transitionRef.current.then(async () => {
        if (!mountedRef.current) return;
        setIsTransitioning(true);
        setCameraError(null);

        try {
          await stopScannerSafe();

          let targetId = explicitCameraId || selectedCameraId;
          let currentCameras = cameras;

          if (!targetId || currentCameras.length === 0) {
            currentCameras = await loadCameras();
            const preferred = selectPreferredCameraId(currentCameras);
            if (preferred) {
              targetId = preferred;
              if (mountedRef.current) {
                setSelectedCameraId(preferred);
              }
            }
          }

          if (!mountedRef.current) return;

          if (!scannerRef.current) {
            scannerRef.current = new Html5Qrcode(READER_ELEMENT_ID, {
              verbose: false,
            });
          }

          const cameraConfig = targetId
            ? targetId
            : { facingMode: 'environment' as const };

          await scannerRef.current.start(
            cameraConfig,
            {
              fps: 10,
              qrbox: (viewfinderWidth, viewfinderHeight) => {
                const minEdge = Math.min(viewfinderWidth, viewfinderHeight);
                const size = Math.max(180, Math.min(280, Math.floor(minEdge * 0.72)));
                return { width: size, height: size };
              },
              aspectRatio: 1.333,
            },
            (decodedText) => {
              if (pausedRef.current) return;
              onScanTokenRef.current(decodedText);
            },
            () => {
              // Frame tanpa QR Code — diabaikan agar console tetap bersih
            }
          );

          runningRef.current = true;

          if (pausedRef.current) {
            try {
              scannerRef.current.pause(true);
            } catch {
              // Ignore
            }
          }

          if (mountedRef.current) {
            setIsScanning(true);
            if (currentCameras.length === 0) {
              // Setelah izin diberikan, label kamera kini tersedia
              void loadCameras().then((refreshed) => {
                if (!mountedRef.current || refreshed.length === 0) return;
                const preferred = selectPreferredCameraId(refreshed);
                if (preferred && !selectedCameraId) {
                  setSelectedCameraId(preferred);
                }
              });
            }
          }
        } catch (err) {
          runningRef.current = false;
          if (mountedRef.current) {
            setIsScanning(false);
            setCameraError(mapCameraErrorMessage(err));
          }
        } finally {
          if (mountedRef.current) {
            setIsTransitioning(false);
          }
        }
      });

      await transitionRef.current;
    },
    [cameras, loadCameras, selectedCameraId, stopScannerSafe]
  );

  const handleStopClick = useCallback(async () => {
    transitionRef.current = transitionRef.current.then(async () => {
      if (mountedRef.current) setIsTransitioning(true);
      await stopScannerSafe();
      if (mountedRef.current) setIsTransitioning(false);
    });
    await transitionRef.current;
  }, [stopScannerSafe]);

  const handleCameraChange = (nextCameraId: string) => {
    setSelectedCameraId(nextCameraId);
    if (runningRef.current) {
      void startScanner(nextCameraId);
    }
  };

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      void stopScannerSafe();
    };
  }, [stopScannerSafe]);

  return (
    <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
      <div className="px-5 py-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h3 className="text-base font-semibold text-[#1E293B]">
            Area Pemindaian Kamera
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Kamera belakang diprioritaskan otomatis pada perangkat HP
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {!isScanning ? (
            <button
              type="button"
              onClick={() => void startScanner()}
              disabled={isTransitioning}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-white bg-[#166534] rounded-lg hover:bg-[#14532d] transition-colors disabled:opacity-50 whitespace-nowrap min-h-[38px]"
            >
              <Camera className="w-3.5 h-3.5" />
              <span>{isTransitioning ? 'Membuka...' : 'Mulai Kamera'}</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => void handleStopClick()}
              disabled={isTransitioning}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors disabled:opacity-50 whitespace-nowrap min-h-[38px]"
            >
              <CameraOff className="w-3.5 h-3.5" />
              <span>Hentikan</span>
            </button>
          )}
        </div>
      </div>

      <div className="p-5 space-y-4">
        {/* Pemilih kamera */}
        <div className="flex flex-col sm:flex-row sm:items-center gap-2.5">
          <label
            htmlFor="camera-select"
            className="text-xs font-medium text-slate-600 whitespace-nowrap shrink-0"
          >
            Pilih Kamera
          </label>
          <div className="flex items-center gap-2 flex-1 min-w-0">
            <select
              id="camera-select"
              value={selectedCameraId}
              onChange={(event) => handleCameraChange(event.target.value)}
              disabled={cameras.length === 0 || isLoadingCameras}
              className="flex-1 min-w-0 px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg text-[#1E293B] focus:outline-none focus:ring-2 focus:ring-[#166534]/30 focus:border-[#166534] disabled:bg-slate-50 disabled:text-slate-400"
            >
              {cameras.length === 0 ? (
                <option value="">Otomatis (kamera belakang)</option>
              ) : (
                cameras.map((cam, index) => (
                  <option key={cam.id} value={cam.id}>
                    {formatCameraLabel(cam, index)}
                  </option>
                ))
              )}
            </select>
            <button
              type="button"
              onClick={() => void loadCameras()}
              disabled={isLoadingCameras}
              title="Muat ulang daftar kamera"
              aria-label="Muat ulang daftar kamera"
              className="p-2 rounded-lg text-slate-600 bg-white border border-slate-300 hover:bg-slate-50 transition-colors disabled:opacity-50 shrink-0"
            >
              <RefreshCw
                className={`w-4 h-4 ${isLoadingCameras ? 'animate-spin' : ''}`}
              />
            </button>
          </div>
        </div>

        {/* Viewport kamera */}
        <div className="relative rounded-lg overflow-hidden border border-slate-200 bg-slate-950 min-h-[280px] sm:min-h-[340px] flex items-center justify-center">
          <div id={READER_ELEMENT_ID} className="w-full" />

          {!isScanning && (
            <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-6 bg-slate-900 text-slate-100">
              <div className="w-12 h-12 rounded-xl bg-white/10 flex items-center justify-center mb-3">
                <Camera className="w-6 h-6 text-slate-200" />
              </div>
              <p className="text-sm font-medium">
                {isTransitioning
                  ? 'Mengaktifkan kamera perangkat...'
                  : 'Kamera belum aktif'}
              </p>
              <p className="mt-1 text-xs text-slate-400 max-w-xs leading-relaxed">
                Tekan tombol Mulai Kamera untuk memindai QR Code kartu anggota, atau
                gunakan input manual di bawah.
              </p>
            </div>
          )}

          {isScanning && paused && (
            <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-6 bg-slate-900/75 text-white">
              <PauseCircle className="w-8 h-8 mb-2 text-amber-400" />
              <p className="text-sm font-semibold">Pemindaian dijeda sementara</p>
              <p className="mt-1 text-xs text-slate-200">
                Selesaikan konfirmasi absensi untuk melanjutkan pemindaian.
              </p>
            </div>
          )}
        </div>

        {cooldownNotice && (
          <div
            role="status"
            className="text-xs text-[#A16207] bg-amber-50 border border-amber-200 rounded-lg px-3.5 py-2.5"
          >
            {cooldownNotice}
          </div>
        )}

        {cameraError && (
          <div
            role="alert"
            className="text-xs text-[#DC2626] bg-red-50 border border-red-200 rounded-lg px-3.5 py-2.5 leading-relaxed"
          >
            {cameraError}
          </div>
        )}
      </div>
    </section>
  );
}
