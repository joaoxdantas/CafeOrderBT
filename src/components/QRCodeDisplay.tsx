import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { Check, Copy } from 'lucide-react';

interface QRCodeDisplayProps {
  value: string;
  label?: string;
  errorCorrectionLevel?: 'L' | 'M' | 'Q';
  size?: number;
}

export const QRCodeDisplay: React.FC<QRCodeDisplayProps> = ({
  value,
  label,
  errorCorrectionLevel = 'L',
  size = 240,
}) => {
  const [dataUrl, setDataUrl] = useState<string>('');
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setError(null);
    QRCode.toDataURL(value, {
      errorCorrectionLevel,
      margin: 3,
      width: size * 2,
      color: {
        dark: '#1C1917',
        light: '#FFFFFF',
      },
    })
      .then((url) => {
        if (!cancelled) setDataUrl(url);
      })
      .catch(() => {
        if (!cancelled) {
          setError('Payload is too large for a single QR code. Use Copy Code below instead.');
        }
      });

    return () => {
      cancelled = true;
    };
  }, [value, errorCorrectionLevel, size]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Fallback handled silently if clipboard blocked
    }
  };

  return (
    <div className="flex flex-col items-center gap-3">
      {error ? (
        <div className="w-full rounded-xl border border-[#E5DEC9] bg-[#F3EFE6] p-4 text-center text-sm text-[#6B645C]">
          {error}
        </div>
      ) : dataUrl ? (
        <div className="rounded-2xl border border-[#E5DEC9] bg-white p-3 shadow-xs">
          <img
            src={dataUrl}
            alt={label ?? 'Paperdrop QR code'}
            width={size}
            height={size}
            className="block h-auto max-w-full rounded-lg"
            referrerPolicy="no-referrer"
          />
        </div>
      ) : (
        <div
          style={{ width: size, height: size }}
          className="flex items-center justify-center rounded-2xl border border-[#E5DEC9] bg-[#F3EFE6] text-xs text-[#6B645C]"
        >
          Rendering QR...
        </div>
      )}

      <button
        type="button"
        onClick={handleCopy}
        className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg border border-[#E5DEC9] bg-white px-4 py-2 text-xs font-medium text-[#1C1917] transition-colors hover:bg-[#F3EFE6] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E4068] whitespace-nowrap shrink-0"
      >
        {copied ? (
          <>
            <Check className="h-3.5 w-3.5 text-[#2A6243]" />
            <span>Code Copied</span>
          </>
        ) : (
          <>
            <Copy className="h-3.5 w-3.5 text-[#6B645C]" />
            <span>Copy Pairing Code</span>
          </>
        )}
      </button>
    </div>
  );
};
