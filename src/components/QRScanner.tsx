import React, { useEffect, useRef, useState } from 'react';
import jsQR from 'jsqr';
import { Camera, RefreshCw, X } from 'lucide-react';

interface QRScannerProps {
  onScan: (rawValue: string) => void;
  onCancel?: () => void;
  placeholder?: string;
  submitLabel?: string;
}

export const QRScanner: React.FC<QRScannerProps> = ({
  onScan,
  onCancel,
  placeholder = 'Paste pairing or note code here...',
  submitLabel = 'Apply Code',
}) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [facingMode, setFacingMode] = useState<'environment' | 'user'>('environment');
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [cameraReady, setCameraReady] = useState(false);
  const [manualInput, setManualInput] = useState('');
  const scannedRef = useRef(false);

  useEffect(() => {
    let stream: MediaStream | null = null;
    let rafId = 0;
    let lastTick = 0;
    let cancelled = false;
    scannedRef.current = false;
    setCameraReady(false);
    setCameraError(null);

    async function startCamera() {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        setCameraError(
          'Camera access requires a secure (HTTPS) connection or a device with a camera. You can paste the code below instead.'
        );
        return;
      }

      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: { ideal: facingMode },
            width: { ideal: 1280 },
            height: { ideal: 720 },
          },
          audio: false,
        });

        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }

        const video = videoRef.current;
        if (!video) return;
        video.srcObject = stream;
        await video.play();
        setCameraReady(true);

        const scanFrame = (timestamp: number) => {
          if (cancelled || scannedRef.current) return;
          if (timestamp - lastTick >= 80 && video.readyState === video.HAVE_ENOUGH_DATA) {
            lastTick = timestamp;
            const canvas = canvasRef.current;
            if (canvas) {
              const width = video.videoWidth;
              const height = video.videoHeight;
              if (width > 0 && height > 0) {
                canvas.width = width;
                canvas.height = height;
                const ctx = canvas.getContext('2d', { willReadFrequently: true });
                if (ctx) {
                  ctx.drawImage(video, 0, 0, width, height);
                  const imageData = ctx.getImageData(0, 0, width, height);
                  const code = jsQR(imageData.data, width, height, {
                    inversionAttempts: 'dontInvert',
                  });
                  if (code?.data) {
                    scannedRef.current = true;
                    onScan(code.data);
                    return;
                  }
                }
              }
            }
          }
          rafId = window.requestAnimationFrame(scanFrame);
        };

        rafId = window.requestAnimationFrame(scanFrame);
      } catch (err) {
        if (cancelled) return;
        const msg =
          err instanceof Error && err.name === 'NotAllowedError'
            ? 'Camera permission was denied. Allow camera access or paste the code below.'
            : 'Camera could not be started on this device. Paste the code below instead.';
        setCameraError(msg);
      }
    }

    startCamera();

    return () => {
      cancelled = true;
      window.cancelAnimationFrame(rafId);
      if (stream) {
        stream.getTracks().forEach((track) => track.stop());
      }
    };
  }, [facingMode, onScan]);

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = manualInput.trim();
    if (!cleaned) return;
    onScan(cleaned);
  };

  return (
    <div className="flex flex-col gap-4">
      {!cameraError ? (
        <div className="relative overflow-hidden rounded-2xl border border-[#E5DEC9] bg-[#1C1917]">
          <video
            ref={videoRef}
            playsInline
            muted
            className="aspect-[4/3] w-full object-cover"
          />
          <canvas ref={canvasRef} className="hidden" />

          {!cameraReady && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-[#1C1917]/80 text-xs text-[#FBF9F5]">
              <Camera className="h-5 w-5" />
              <span>Starting camera...</span>
            </div>
          )}

          {cameraReady && (
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
              <div className="h-44 w-44 rounded-2xl border-2 border-[#FBF9F5]/80 shadow-[0_0_0_9999px_rgba(28,25,23,0.35)]" />
            </div>
          )}

          <div className="absolute right-3 top-3 flex items-center gap-2">
            <button
              type="button"
              onClick={() =>
                setFacingMode((prev) => (prev === 'environment' ? 'user' : 'environment'))
              }
              aria-label="Switch camera"
              className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl bg-[#1C1917]/75 px-3 text-xs font-medium text-white backdrop-blur-sm hover:bg-[#1C1917]"
            >
              <RefreshCw className="h-4 w-4" />
            </button>
            {onCancel && (
              <button
                type="button"
                onClick={onCancel}
                aria-label="Close scanner"
                className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl bg-[#1C1917]/75 text-white backdrop-blur-sm hover:bg-[#1C1917]"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>
      ) : (
        <div className="rounded-xl border border-[#E5DEC9] bg-[#F3EFE6] p-4 text-sm text-[#6B645C]">
          {cameraError}
        </div>
      )}

      <form onSubmit={handleManualSubmit} className="flex flex-col gap-2 sm:flex-row">
        <input
          type="text"
          value={manualInput}
          onChange={(e) => setManualInput(e.target.value)}
          placeholder={placeholder}
          className="min-h-[44px] flex-1 rounded-xl border border-[#E5DEC9] bg-white px-3.5 py-2 font-mono text-xs text-[#1C1917] placeholder:font-sans placeholder:text-[#9C948A] focus:border-[#1E4068] focus:outline-none"
        />
        <button
          type="submit"
          disabled={!manualInput.trim()}
          className="min-h-[44px] rounded-xl bg-[#1E4068] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#173354] disabled:cursor-not-allowed disabled:opacity-40 whitespace-nowrap shrink-0"
        >
          {submitLabel}
        </button>
      </form>
    </div>
  );
};
