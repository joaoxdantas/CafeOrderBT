import React, { useEffect, useMemo, useRef, useState } from 'react';
import { CheckCheck, Plus, QrCode, RotateCcw, UserPlus, X } from 'lucide-react';
import { ALLOWED_KEYBOARD_CHARS, decodeOrderShorthand } from '../lib/menuParser';
import { MenuEntry, OrderTicket } from '../types/order';
import { OrderKeyboard } from './OrderKeyboard';

interface OrderScreenAProps {
  menuEntries: MenuEntry[];
  recentOrders: OrderTicket[];
  isPeerConnected: boolean;
  peerName: string;
  onSendOrder: (rawCode: string, customerName?: string) => void;
  onOpenMenuWithCode: (code: string) => void;
  onShareOrderQR: (order: OrderTicket) => void;
  onOpenPairing: () => void;
}

export const OrderScreenA: React.FC<OrderScreenAProps> = ({
  menuEntries,
  recentOrders,
  isPeerConnected,
  peerName,
  onSendOrder,
  onOpenMenuWithCode,
  onShareOrderQR,
  onOpenPairing,
}) => {
  const [rawCode, setRawCode] = useState('');
  const [showNameInput, setShowNameInput] = useState(false);
  const [customerName, setCustomerName] = useState('');
  const nameInputRef = useRef<HTMLInputElement | null>(null);

  const decoded = useMemo(
    () => decodeOrderShorthand(rawCode, menuEntries),
    [rawCode, menuEntries]
  );

  const canSend = rawCode.trim().length > 0;

  const handleKey = (val: string) => {
    setRawCode((prev) => {
      if (val === ' ' && (prev.length === 0 || prev.endsWith(' '))) {
        return prev;
      }
      return prev + val;
    });
  };

  const handleBackspace = () => {
    setRawCode((prev) => {
      if (prev.endsWith('1/2')) {
        return prev.slice(0, -3);
      }
      return prev.slice(0, -1);
    });
  };

  const handleSend = () => {
    if (!canSend) return;
    const trimmedName = customerName.trim();
    onSendOrder(rawCode.trim(), trimmedName || undefined);
    setRawCode('');
    setCustomerName('');
    setShowNameInput(false);
  };

  const handleOpenName = () => {
    setShowNameInput(true);
    window.setTimeout(() => nameInputRef.current?.focus(), 40);
  };

  const handleClearName = () => {
    setCustomerName('');
    setShowNameInput(false);
  };

  // Support physical keyboard input constrained to the exact Screen A alphabet
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT')
      ) {
        return;
      }
      if (e.metaKey || e.ctrlKey || e.altKey) return;

      if (e.key === 'Backspace') {
        e.preventDefault();
        handleBackspace();
        return;
      }
      if (e.key === 'Enter') {
        e.preventDefault();
        if (rawCode.trim().length > 0) {
          const trimmedName = customerName.trim();
          onSendOrder(rawCode.trim(), trimmedName || undefined);
          setRawCode('');
          setCustomerName('');
          setShowNameInput(false);
        }
        return;
      }
      if (e.key === 'Escape') {
        setRawCode('');
        return;
      }

      const lower = e.key.toLowerCase();
      if (ALLOWED_KEYBOARD_CHARS.has(lower)) {
        e.preventDefault();
        handleKey(lower);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [rawCode, customerName, onSendOrder]);

  const latestSent = recentOrders.slice(0, 3);

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-4">
      {/* Objective Order Readout Card */}
      <section
        aria-label="Current order readout"
        className="rounded-2xl border border-[#E5DEC9] bg-white p-4 sm:p-6"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="text-xs text-[#6B645C]">
            <span>Screen A · Order</span>
            <span aria-hidden="true"> · </span>
            {isPeerConnected ? (
              <span className="font-medium text-[#2A6243]">
                Sending to {peerName || 'Screen B'}
              </span>
            ) : (
              <button
                type="button"
                onClick={onOpenPairing}
                className="font-medium text-[#1E4068] underline underline-offset-2"
              >
                Pair Screen B
              </button>
            )}
          </div>

          {rawCode.length > 0 && (
            <button
              type="button"
              onClick={() => setRawCode('')}
              className="inline-flex min-h-[34px] items-center gap-1 rounded-lg px-2.5 text-xs font-medium text-[#6B645C] hover:bg-[#F3EFE6] hover:text-[#1C1917]"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Clear</span>
            </button>
          )}
        </div>

        {/* Centered Prominent Optional Customer Name Control */}
        <div className="mt-4 flex justify-center">
          {!showNameInput ? (
            <button
              type="button"
              onClick={handleOpenName}
              className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-[#1E4068]/40 bg-[#F3EFE6] px-5 py-2 text-sm font-semibold text-[#1E4068] transition-colors hover:bg-[#1E4068] hover:text-white"
            >
              <UserPlus className="h-4 w-4" />
              <span>Add Name (Optional)</span>
            </button>
          ) : (
            <div className="flex w-full max-w-sm items-center gap-2">
              <input
                ref={nameInputRef}
                type="text"
                maxLength={32}
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    if (canSend) handleSend();
                    else nameInputRef.current?.blur();
                  } else if (e.key === 'Escape') {
                    handleClearName();
                  }
                }}
                placeholder="Customer name (optional)"
                className="min-h-[44px] flex-1 rounded-xl border border-[#1E4068] bg-white px-3.5 text-center text-sm font-medium text-[#1C1917] placeholder:text-[#9C948A] focus:outline-none"
              />
              <button
                type="button"
                onClick={handleClearName}
                aria-label="Remove customer name"
                className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-[#E5DEC9] bg-[#FBF9F5] text-[#6B645C] hover:bg-[#F3EFE6] hover:text-[#1C1917]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          )}
        </div>

        {/* Raw Keystroke Line */}
        <div className="mt-3 flex min-h-[44px] items-center rounded-xl border border-[#E5DEC9] bg-[#FBF9F5] px-3.5 py-2 font-mono text-base tracking-wide text-[#1C1917]">
          {rawCode ? (
            <span>{rawCode}</span>
          ) : (
            <span className="text-sm text-[#9C948A]">
              Tap code e.g. slb or sac+1
            </span>
          )}
          <span className="ml-0.5 inline-block h-5 w-[2px] bg-[#1E4068]" aria-hidden="true" />
        </div>

        {/* Live Translated Order Name */}
        <div className="mt-4 min-h-[60px]">
          {decoded.decodedTitle ? (
            <div>
              {customerName.trim() && (
                <p className="text-xs font-semibold text-[#1E4068]">
                  For: {customerName.trim()}
                </p>
              )}
              <p className="font-display text-2xl font-semibold leading-snug text-[#1C1917] sm:text-3xl">
                {decoded.decodedTitle}
              </p>
              {decoded.recipeNote && (
                <p className="mt-1 text-xs text-[#6B645C]">{decoded.recipeNote}</p>
              )}
              {decoded.unknownTokens.length > 0 && (
                <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-[#6B645C]">
                  <span>Unlisted code:</span>
                  {decoded.unknownTokens.map((tok) => (
                    <button
                      key={tok}
                      type="button"
                      onClick={() => onOpenMenuWithCode(tok)}
                      className="inline-flex items-center gap-1 font-mono font-semibold text-[#1E4068] underline underline-offset-2"
                    >
                      <Plus className="h-3 w-3" />
                      <span>Log &quot;{tok}&quot; to Menu</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <p className="font-display text-xl text-[#9C948A]">
              {customerName.trim()
                ? `Order for ${customerName.trim()}`
                : 'Order preview appears here'}
            </p>
          )}
        </div>
      </section>

      {/* Dedicated Shorthand Keyboard */}
      <OrderKeyboard
        onKey={handleKey}
        onBackspace={handleBackspace}
        onSend={handleSend}
        canSend={canSend}
        isPeerConnected={isPeerConnected}
      />

      {/* Compact Recent Sent Status Strip */}
      {latestSent.length > 0 && (
        <section aria-label="Recent sent orders" className="space-y-2 pt-1">
          <p className="text-xs font-medium text-[#6B645C]">Recent Orders</p>
          <div className="divide-y divide-[#E5DEC9] rounded-2xl border border-[#E5DEC9] bg-white">
            {latestSent.map((order) => (
              <div
                key={order.id}
                className="flex items-center justify-between gap-3 px-4 py-2.5"
              >
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-[#1C1917]">
                    <span className="mr-2 font-mono text-xs text-[#6B645C] tabular-nums">
                      #{String(order.orderNumber).padStart(2, '0')}
                    </span>
                    {order.customerName && (
                      <span className="mr-1.5 font-semibold text-[#1E4068]">
                        {order.customerName} ·
                      </span>
                    )}
                    {order.decodedTitle}
                  </p>
                  <p className="mt-0.5 truncate font-mono text-xs text-[#6B645C]">
                    {order.rawCode}
                  </p>
                </div>

                <div className="flex shrink-0 items-center gap-2.5">
                  <span
                    className={`inline-flex items-center gap-1 text-xs font-medium ${
                      order.prepStatus === 'ready' || order.deliveryStatus === 'delivered'
                        ? 'text-[#2A6243]'
                        : 'text-[#6B645C]'
                    }`}
                  >
                    {(order.prepStatus === 'ready' || order.deliveryStatus === 'delivered') && (
                      <CheckCheck className="h-3.5 w-3.5" />
                    )}
                    <span>
                      {order.prepStatus === 'ready'
                        ? 'Ready'
                        : order.deliveryStatus === 'delivered'
                        ? 'Delivered'
                        : order.deliveryStatus === 'sending'
                        ? 'Sending'
                        : 'Saved'}
                    </span>
                  </span>

                  <button
                    type="button"
                    onClick={() => onShareOrderQR(order)}
                    aria-label="Show order QR"
                    className="inline-flex min-h-[36px] min-w-[36px] items-center justify-center rounded-lg border border-[#E5DEC9] bg-[#FBF9F5] text-[#6B645C] hover:bg-[#F3EFE6] hover:text-[#1C1917]"
                  >
                    <QrCode className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
};
