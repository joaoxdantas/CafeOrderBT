import React, { useMemo, useState } from 'react';
import { QrCode, ScanLine, X } from 'lucide-react';
import { decodeOrderFromQR, encodeOrderForQR } from '../lib/codec';
import { generateId } from '../lib/storage';
import { OrderTicket } from '../types/order';
import { QRCodeDisplay } from './QRCodeDisplay';
import { QRScanner } from './QRScanner';

interface OrderQRModalProps {
  mode: 'share' | 'scan' | null;
  order: OrderTicket | null;
  onClose: () => void;
  onImportOrder: (order: OrderTicket) => void;
}

export const OrderQRModal: React.FC<OrderQRModalProps> = ({
  mode,
  order,
  onClose,
  onImportOrder,
}) => {
  const [scanError, setScanError] = useState<string | null>(null);

  const encoded = useMemo(() => {
    if (mode !== 'share' || !order) return '';
    return encodeOrderForQR(order);
  }, [mode, order]);

  if (!mode) return null;

  const handleScannedOrder = (raw: string) => {
    try {
      setScanError(null);
      const imported = decodeOrderFromQR(raw, generateId);
      onImportOrder(imported);
      onClose();
    } catch (err) {
      setScanError(
        err instanceof Error ? err.message : 'Could not decode an order from this QR.'
      );
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-[#1C1917]/50 p-0 backdrop-blur-xs sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
    >
      <div className="max-h-[90dvh] w-full max-w-md overflow-y-auto rounded-t-3xl border border-[#E5DEC9] bg-[#FBF9F5] p-5 shadow-xl sm:rounded-2xl sm:p-6">
        <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-[#D8CEBC] sm:hidden" />

        <div className="flex items-start justify-between gap-3 border-b border-[#E5DEC9] pb-3.5">
          <div className="flex items-center gap-2">
            {mode === 'share' ? (
              <QrCode className="h-5 w-5 text-[#EA580C]" />
            ) : (
              <ScanLine className="h-5 w-5 text-[#EA580C]" />
            )}
            <h2 className="font-display text-lg font-semibold text-[#1C1917]">
              {mode === 'share' ? 'Direct Order QR' : 'Scan Order QR'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close order QR"
            className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-[#E5DEC9] bg-white text-[#6B645C]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {mode === 'share' && order ? (
          <div className="mt-4 space-y-3 text-center">
            <p className="text-sm font-semibold text-[#1C1917]">{order.decodedTitle}</p>
            <div className="rounded-2xl border border-[#E5DEC9] bg-white p-4">
              <QRCodeDisplay value={encoded} errorCorrectionLevel="M" size={220} />
            </div>
          </div>
        ) : (
          <div className="mt-4 space-y-3">
            {scanError && (
              <div className="rounded-xl border border-[#C25E4A]/30 bg-[#FDF3F1] p-3 text-xs text-[#8C3322]">
                {scanError}
              </div>
            )}
            <QRScanner
              placeholder="Paste PD1R:... order code"
              submitLabel="Add to Prep"
              onScan={handleScannedOrder}
            />
          </div>
        )}
      </div>
    </div>
  );
};
