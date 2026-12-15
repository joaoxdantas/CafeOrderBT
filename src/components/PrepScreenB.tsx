import React, { useEffect, useState } from 'react';
import {
  Bell,
  BellOff,
  Check,
  Maximize2,
  Minimize2,
  RotateCcw,
  ScanLine,
  Trash2,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { decodeOrderShorthand, getDefaultEmojiForName } from '../lib/menuParser';
import { MenuEntry, OrderParts, OrderTicket } from '../types/order';

interface PrepScreenBProps {
  orders: OrderTicket[];
  menuEntries: MenuEntry[];
  isPeerConnected: boolean;
  peerName: string;
  soundEnabled: boolean;
  onToggleSound: () => void;
  onMarkReady: (orderId: string) => void;
  onReopenOrder: (orderId: string) => void;
  onDeleteOrder: (orderId: string) => void;
  onScanOrderQR: () => void;
  onOpenPairing: () => void;
}

function formatTime(ts: number): string {
  try {
    return new Intl.DateTimeFormat(undefined, {
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(ts));
  } catch {
    return '';
  }
}

interface MilkTheme {
  bg: string;
  text: string;
  border: string;
}

function getMilkStyle(milkName: string): MilkTheme {
  const m = milkName.trim().toLowerCase();
  if (m.includes('almond')) {
    return { bg: 'bg-[#C93B32]', text: 'text-white', border: 'border-[#B22E26]' };
  }
  if (m.includes('soy')) {
    return { bg: 'bg-[#FACC15]', text: 'text-[#1C1917]', border: 'border-[#EAB308]' };
  }
  if (m.includes('oat')) {
    return { bg: 'bg-[#78716C]', text: 'text-white', border: 'border-[#57534E]' };
  }
  if (m.includes('skim') || m === 'sk' || m === 'n') {
    return { bg: 'bg-[#228B4E]', text: 'text-white', border: 'border-[#1B703E]' };
  }
  if (m.includes('lactose') || m === 'lf') {
    return { bg: 'bg-[#7DD3FC]', text: 'text-[#0F172A]', border: 'border-[#38BDF8]' };
  }
  if (m.includes('full') || m === 'fc' || m === 'f') {
    return { bg: 'bg-[#1E3A8A]', text: 'text-white', border: 'border-[#172554]' };
  }
  return { bg: 'bg-[#F3EFE6]', text: 'text-[#1C1917]', border: 'border-[#E5DEC9]' };
}

function getMilkTextColor(milkName: string): string {
  const m = milkName.trim().toLowerCase();
  if (m.includes('almond')) return 'text-[#C93B32]';
  if (m.includes('soy')) return 'text-[#B58100]';
  if (m.includes('oat')) return 'text-[#78716C]';
  if (m.includes('skim') || m === 'sk' || m === 'n') return 'text-[#228B4E]';
  if (m.includes('lactose') || m === 'lf') return 'text-[#0284C7]';
  if (m.includes('full') || m === 'fc' || m === 'f') return 'text-[#1E3A8A]';
  return 'text-[#1C1917]';
}

function getExtraEmoji(label: string, menuEntries: MenuEntry[]): string {
  const lower = label.trim().toLowerCase();
  const matched = menuEntries.find((m) => m.name.trim().toLowerCase() === lower);
  if (matched && matched.emoji !== undefined) {
    return matched.emoji.trim();
  }
  return getDefaultEmojiForName(label);
}

const CoffeeCupGraphic: React.FC<{ className?: string }> = ({
  className = 'h-5 w-5',
}) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
    className={className}
  >
    <path d="M4.5 9h11.5v5a5.5 5.5 0 0 1-5.5 5.5H10A5.5 5.5 0 0 1 4.5 14V9Z" fill="currentColor" fillOpacity="0.14" />
    <path d="M16 10.5h1.5a2.5 2.5 0 0 1 0 5H16" />
    <path d="M3.5 20.5h13.5" />
    <path d="M8.5 4c0 1 1 1.4 1 2.4" />
    <path d="M12 4c0 1 1 1.4 1 2.4" />
  </svg>
);

function resolveOrderParts(order: OrderTicket, menuEntries: MenuEntry[]): OrderParts {
  if (order.parts) return order.parts;
  return decodeOrderShorthand(order.rawCode, menuEntries).parts;
}

interface AcronymToken {
  text: string;
  colorClass: string;
  blink?: boolean;
}

interface ExtraVisualStyle {
  boxClass: string;
  titleTextClass: string;
}

function getExtraVisualStyle(label: string): ExtraVisualStyle {
  const m = label.trim().toLowerCase();
  if (m.includes('decaf')) {
    return {
      boxClass: 'border-[#7C3AED] bg-[#EDE9FE] text-[#5B21B6]',
      titleTextClass: 'text-[#7C3AED]',
    };
  }
  if (m.includes('iced')) {
    return {
      boxClass: 'border-[#0D9488] bg-[#CCFBF1] text-[#115E59]',
      titleTextClass: 'text-[#0D9488]',
    };
  }
  if (m.includes('sugar') || m.includes('equal') || m.includes('sweetener')) {
    return {
      boxClass: 'border-[#C026D3] bg-[#FAE8FF] text-[#86198F]',
      titleTextClass: 'text-[#C026D3]',
    };
  }
  return {
    boxClass: 'border-[#EA580C] bg-[#FFEDD5] text-[#9A3412]',
    titleTextClass: 'text-[#EA580C]',
  };
}

function getSizeAcronym(sizeName: string, menuEntries: MenuEntry[]): string {
  const s = sizeName.trim().toLowerCase();
  if (s.includes('piccolo') || s === 'p' || s === 'pic') return 'PIC';
  if (s.includes('small') || s === 's' || s === 'sm') return 'S';
  if (s.includes('medium') || s.includes('regular') || s === 'm' || s === 'med') return 'M';
  if (s.includes('large') || s === 'l' || s === 'lg') return 'L';
  const entry = menuEntries.find(
    (e) => e.category === 'size' && e.name.trim().toLowerCase() === s
  );
  return (entry?.code || sizeName.trim().slice(0, 2)).toUpperCase();
}

function getMilkAcronym(milkName: string, menuEntries: MenuEntry[]): string {
  const m = milkName.trim().toLowerCase();
  if (m.includes('almond')) return 'A';
  if (m.includes('oat')) return 'O';
  if (m.includes('soy')) return 'SOY';
  if (m.includes('skim') || m === 'sk' || m === 'n') return 'SK';
  if (m.includes('lactose') || m === 'lf') return 'LF';
  if (m.includes('full') || m === 'fc' || m === 'f') return 'FC';
  const entry = menuEntries.find(
    (e) => e.category === 'milk' && e.name.trim().toLowerCase() === m
  );
  return (entry?.code || milkName.trim().slice(0, 3)).toUpperCase();
}

function getDrinkAcronym(drinkName: string, menuEntries: MenuEntry[]): string {
  const d = drinkName.trim().toLowerCase();
  if (d.includes('cappuccino')) return 'CAP';
  if (d === 'latte' || d.includes('latte')) return 'L';
  if (d.includes('flat white')) return 'FW';
  if (d.includes('long black')) return 'LB';
  if (d.includes('espresso')) return 'ESP';
  if (d.includes('piccolo')) return 'PIC';
  if (d.includes('mocha')) return 'MOC';
  if (d.includes('macchiato')) return 'MAC';
  if (d.includes('hot chocolate')) return 'HC';
  if (d.includes('chai')) return 'CH';
  if (d.includes('matcha')) return 'MAT';
  if (d === 'tea' || d.includes(' tea')) return 'TEA';
  if (d.includes('magic')) return 'MG';
  const entry = menuEntries.find(
    (e) => e.category === 'drink' && e.name.trim().toLowerCase() === d
  );
  return (entry?.code || drinkName.trim().slice(0, 3)).toUpperCase();
}

function getModifierAcronym(modName: string, menuEntries: MenuEntry[]): string {
  const m = modName.trim().toLowerCase();
  if (m.includes('extra shot') || m === '+') return '+';
  if (m.includes('strong')) return 'STR';
  if (m.includes('decaf')) return 'DEC';
  if (m.includes('iced')) return 'ICE';
  if (m.includes('extra hot')) return 'XH';
  if (m.includes('warm')) return 'WRM';
  if (m.includes('ristretto')) return 'RIS';
  if (m.includes('half') || m.includes('less')) return '1/2';
  if (m.includes('3/4')) return '3/4';
  if (m.includes('dash')) return 'DASH';
  if (m.includes('vanilla')) return 'VAN';
  if (m.includes('caramel')) return 'CAR';
  if (m.includes('hazelnut')) return 'HAZ';
  if (m.includes('honey')) return 'HON';
  const entry = menuEntries.find(
    (e) =>
      (e.category === 'modifier' || e.category === 'syrup') &&
      e.name.trim().toLowerCase() === m
  );
  return (entry?.code || modName.trim().slice(0, 3)).toUpperCase();
}

function getSweetenerAcronym(sweetenerName: string): string {
  const s = sweetenerName.trim().toLowerCase();
  const eqMatch = s.match(/^(\d+\/\d+|\d+)\s*equal/);
  if (eqMatch) return `${eqMatch[1]}=`;
  const sugMatch = s.match(/^(\d+\/\d+|\d+)\s*sugar/);
  if (sugMatch) return sugMatch[1];
  if (s === '=') return '1=';
  return sweetenerName.trim().toUpperCase();
}

function buildOrderAcronymTokens(
  parts: OrderParts,
  menuEntries: MenuEntry[],
  fallbackTitle: string
): AcronymToken[] {
  const tokens: AcronymToken[] = [];

  for (const s of parts.sizes) {
    if (!s.trim()) continue;
    tokens.push({
      text: getSizeAcronym(s, menuEntries),
      colorClass: 'text-[#1C1917]',
    });
  }

  for (const m of parts.milks) {
    if (!m.trim()) continue;
    tokens.push({
      text: getMilkAcronym(m, menuEntries),
      colorClass: getMilkTextColor(m),
    });
  }

  for (const d of parts.drinks) {
    if (!d.trim()) continue;
    tokens.push({
      text: getDrinkAcronym(d, menuEntries),
      colorClass: 'text-[#1C1917]',
    });
  }

  for (const mod of parts.modifiers) {
    if (!mod.trim()) continue;
    const style = getExtraVisualStyle(mod);
    tokens.push({
      text: getModifierAcronym(mod, menuEntries),
      colorClass: style.titleTextClass,
      blink: true,
    });
  }

  for (const sw of parts.sweeteners) {
    if (!sw.trim()) continue;
    const style = getExtraVisualStyle(sw);
    tokens.push({
      text: getSweetenerAcronym(sw),
      colorClass: style.titleTextClass,
      blink: true,
    });
  }

  if (tokens.length === 0 && fallbackTitle.trim()) {
    tokens.push({
      text: fallbackTitle.trim().toUpperCase(),
      colorClass: 'text-[#1C1917]',
    });
  }

  return tokens;
}

const MILK_LEGEND = [
  { label: 'Almond', swatch: 'bg-[#C93B32]' },
  { label: 'Soy', swatch: 'bg-[#FACC15]' },
  { label: 'Oat', swatch: 'bg-[#78716C]' },
  { label: 'Skim', swatch: 'bg-[#228B4E]' },
  { label: 'LF', swatch: 'bg-[#7DD3FC]' },
  { label: 'FC', swatch: 'bg-[#1E3A8A]' },
];

interface MilkSummaryItem {
  key: string;
  shortLabel: string;
  count: number;
  style: MilkTheme;
}

function getShortMilkLabel(milkName: string): { key: string; shortLabel: string; order: number } {
  const m = milkName.trim().toLowerCase();
  if (m.includes('almond')) return { key: 'almond', shortLabel: 'A', order: 1 };
  if (m.includes('soy')) return { key: 'soy', shortLabel: 'Soy', order: 2 };
  if (m.includes('oat')) return { key: 'oat', shortLabel: 'Oat', order: 3 };
  if (m.includes('skim') || m === 'sk' || m === 'n') return { key: 'skim', shortLabel: 'Skim', order: 4 };
  if (m.includes('lactose') || m === 'lf') return { key: 'lf', shortLabel: 'LF', order: 5 };
  if (m.includes('full') || m === 'fc' || m === 'f') return { key: 'fc', shortLabel: 'FC', order: 6 };
  return { key: m, shortLabel: milkName.trim(), order: 99 };
}

function isCoffeeDrink(drinkName: string, menuEntries: MenuEntry[]): boolean {
  const nameLower = drinkName.trim().toLowerCase();
  if (!nameLower) return false;

  const entry = menuEntries.find(
    (m) => m.category === 'drink' && m.name.trim().toLowerCase() === nameLower
  );
  const recipeLower = (entry?.recipe ?? '').toLowerCase();

  // Explicit espresso/ristretto/coffee recipes always count shots (e.g. Dirty Chai, Mocha)
  if (
    recipeLower.includes('espresso') ||
    recipeLower.includes('ristretto') ||
    recipeLower.includes('coffee') ||
    recipeLower.includes('shot')
  ) {
    return true;
  }

  // Non-coffee beverages without espresso in recipe
  if (
    nameLower.includes('chai') ||
    nameLower.includes('chocolate') ||
    nameLower.includes('matcha') ||
    nameLower === 'tea' ||
    nameLower.includes(' tea') ||
    nameLower.includes('babyccino') ||
    nameLower.includes('juice') ||
    nameLower.includes('water')
  ) {
    return false;
  }

  return true;
}

interface CoffeeShotSequenceItem {
  shots: number;
  cupCount: number;
  isHalf: boolean;
  label: string;
  count: number;
}

function getCoffeeSizeBucket(
  sizes: string[]
): { key: 'small' | 'medium' | 'large'; shots: number } {
  const primary = (sizes[0] ?? '').trim().toLowerCase();
  if (primary.includes('large') || primary === 'l' || primary === 'lg') {
    return { key: 'large', shots: 3 };
  }
  if (
    primary.includes('medium') ||
    primary.includes('regular') ||
    primary === 'm' ||
    primary === 'med'
  ) {
    return { key: 'medium', shots: 2 };
  }
  if (primary.includes('piccolo') || primary === 'p' || primary === 'pic') {
    return { key: 'small', shots: 1 };
  }
  return { key: 'small', shots: 1 };
}

function isExtraShotModifier(label: string): boolean {
  const m = label.trim().toLowerCase();
  return (
    m.includes('strong') ||
    m.includes('extra shot') ||
    m.includes('double shot') ||
    m === '+'
  );
}

function formatShotTierLabel(shots: number): string {
  if (shots === 0.5) return 'Half-shot coffee';
  if (shots === 1) return 'Single (1-shot) coffee';
  if (shots === 2) return 'Double (2-shot) coffee';
  if (shots === 3) return 'Triple (3-shot) coffee';
  if (shots === 4) return 'Quad (4-shot) coffee';
  return `${shots}-shot coffee`;
}

function computePrepAid(
  queuedOrders: OrderTicket[],
  menuEntries: MenuEntry[]
): {
  milks: MilkSummaryItem[];
  coffeeShots: CoffeeShotSequenceItem[];
  totalShots: number;
} {
  const milkMap = new Map<string, { item: MilkSummaryItem; order: number }>();
  const coffeeShots: CoffeeShotSequenceItem[] = [];
  let totalShots = 0;

  for (const order of queuedOrders) {
    const parts = resolveOrderParts(order, menuEntries);

    for (const milk of parts.milks) {
      if (!milk.trim()) continue;
      const meta = getShortMilkLabel(milk);
      const existing = milkMap.get(meta.key);
      if (existing) {
        existing.item.count += 1;
      } else {
        milkMap.set(meta.key, {
          order: meta.order,
          item: {
            key: meta.key,
            shortLabel: meta.shortLabel,
            count: 1,
            style: getMilkStyle(milk),
          },
        });
      }
    }

    const sizeBucket = getCoffeeSizeBucket(parts.sizes);
    const coffeeCount = parts.drinks.filter((d) => isCoffeeDrink(d, menuEntries)).length;

    let orderShots = coffeeCount * sizeBucket.shots;

    const halfCount = parts.modifiers.filter((m) =>
      m.toLowerCase().includes('half')
    ).length;
    if (halfCount > 0 && orderShots > 0) {
      orderShots = orderShots > 1 ? Math.max(0.5, orderShots - halfCount) : 0.5;
    }

    const orderExtraShots = parts.modifiers.filter(isExtraShotModifier).length;
    orderShots += orderExtraShots;

    totalShots += orderShots;

    if (orderShots > 0) {
      const unitCount = Math.max(1, coffeeCount);
      const shotsPerUnit = coffeeCount > 1 ? orderShots / coffeeCount : orderShots;
      const last = coffeeShots[coffeeShots.length - 1];
      if (last && last.shots === shotsPerUnit) {
        last.count += unitCount;
      } else {
        coffeeShots.push({
          shots: shotsPerUnit,
          cupCount: Math.max(1, Math.round(shotsPerUnit)),
          isHalf: shotsPerUnit === 0.5,
          label: formatShotTierLabel(shotsPerUnit),
          count: unitCount,
        });
      }
    }
  }

  const milks = Array.from(milkMap.values())
    .sort((a, b) => a.order - b.order)
    .map((entry) => entry.item);

  return { milks, coffeeShots, totalShots };
}

export const PrepScreenB: React.FC<PrepScreenBProps> = ({
  orders,
  menuEntries,
  isPeerConnected,
  peerName,
  soundEnabled,
  onToggleSound,
  onMarkReady,
  onReopenOrder,
  onDeleteOrder,
  onScanOrderQR,
  onOpenPairing,
}) => {
  const [tab, setTab] = useState<'queued' | 'ready'>('queued');
  const [showRecipes, setShowRecipes] = useState(false);
  const [isFullScreen, setIsFullScreen] = useState(false);

  const enterFullScreen = () => {
    setTab('queued');
    setIsFullScreen(true);
    try {
      const el = document.documentElement;
      if (el.requestFullscreen && !document.fullscreenElement) {
        void el.requestFullscreen().catch(() => {});
      }
    } catch {
      // Fallback overlay handles full screen on iOS/restricted browsers
    }
  };

  const exitFullScreen = () => {
    setIsFullScreen(false);
    try {
      if (document.fullscreenElement && document.exitFullscreen) {
        void document.exitFullscreen().catch(() => {});
      }
    } catch {
      // Ignore exit error
    }
  };

  useEffect(() => {
    if (!isFullScreen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsFullScreen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isFullScreen]);

  // Oldest on the left, newest arriving on the right (queue moves R -> L)
  const queuedOrders = orders
    .filter((o) => o.prepStatus === 'queued')
    .sort((a, b) => a.createdAt - b.createdAt);

  const readyOrders = orders
    .filter((o) => o.prepStatus === 'ready')
    .sort((a, b) => b.updatedAt - a.updatedAt);

  const prepAid = computePrepAid(queuedOrders, menuEntries);

  if (isFullScreen) {
    return (
      <div
        role="dialog"
        aria-label="Full screen queue"
        className="fixed inset-0 z-50 flex h-dvh w-screen flex-col gap-2.5 overflow-hidden bg-[#FBF9F5] p-2.5 sm:gap-3.5 sm:p-4 short:gap-1.5 short:p-2"
      >
        {/* Top Strip: Visual Aid Only + Minimal Exit Button */}
        <div className="flex items-start justify-between gap-2">
          <section
            aria-label="Queue milk and coffee shot summary"
            className="flex min-h-[46px] flex-1 flex-wrap items-center justify-center gap-2 rounded-2xl border border-[#E5DEC9] bg-white px-2.5 py-2 sm:gap-3.5 sm:px-4 sm:py-2.5 short:min-h-[38px] short:gap-2 short:px-2.5 short:py-1"
          >
            {queuedOrders.length > 0 ? (
              <>
                <div className="flex flex-wrap items-center justify-center gap-1.5 sm:gap-2">
                  {prepAid.milks.length > 0 ? (
                    prepAid.milks.map((m) => (
                      <span
                        key={m.key}
                        className={`inline-flex items-center rounded-lg border px-2.5 py-1 font-sans text-sm sm:text-lg font-extrabold tabular-nums leading-none short:px-2 short:py-0.5 short:text-sm ${m.style.bg} ${m.style.text} ${m.style.border}`}
                      >
                        {m.count} {m.shortLabel}
                      </span>
                    ))
                  ) : (
                    <span className="text-sm sm:text-base font-medium text-[#6B645C] short:text-xs">
                      No milk
                    </span>
                  )}
                </div>

                <span
                  className="hidden h-6 w-px bg-[#E5DEC9] sm:inline-block short:h-5"
                  aria-hidden="true"
                />

                <div className="flex flex-wrap items-center justify-center gap-1.5 sm:gap-2">
                  {prepAid.coffeeShots.map((item, idx) => (
                    <div
                      key={`${item.shots}-${idx}`}
                      className="inline-flex min-h-[34px] sm:min-h-[38px] items-center gap-1 rounded-lg border border-[#E5DEC9] bg-[#FBF9F5] px-2 py-0.5 sm:px-3 sm:py-1 text-[#1C1917] short:min-h-[28px] short:px-2 short:py-0.5"
                      title={`${item.count} × ${item.label}`}
                      aria-label={`${item.count} × ${item.label}`}
                    >
                      <span className="font-sans text-sm sm:text-lg font-extrabold tabular-nums leading-none short:text-sm">
                        {item.count}
                      </span>
                      <span className="inline-flex items-center -space-x-0.5">
                        {Array.from({ length: item.cupCount }).map((_, cupIdx) => (
                          <CoffeeCupGraphic
                            key={`${item.shots}-${idx}-fs-cup-${cupIdx}`}
                            className="h-4 w-4 sm:h-6 sm:w-6 short:h-4 short:w-4"
                          />
                        ))}
                      </span>
                      {item.isHalf && (
                        <span className="font-sans text-[11px] font-bold leading-none text-[#6B645C]">
                          ½
                        </span>
                      )}
                    </div>
                  ))}

                  <span
                    className="inline-flex min-h-[34px] sm:min-h-[38px] items-center rounded-lg border border-[#1C1917]/20 bg-[#F3EFE6] px-2.5 py-0.5 sm:px-3 sm:py-1 font-sans text-sm sm:text-lg font-extrabold tabular-nums leading-none text-[#1C1917] short:min-h-[28px] short:px-2 short:text-sm"
                    title={`${prepAid.totalShots} total coffee ${
                      prepAid.totalShots === 1 ? 'shot' : 'shots'
                    }`}
                  >
                    {prepAid.totalShots} {prepAid.totalShots === 1 ? 'shot' : 'shots'}
                  </span>
                </div>
              </>
            ) : (
              <span className="font-sans text-sm sm:text-base font-bold text-[#6B645C]">
                Queue Clear
              </span>
            )}
          </section>

          <button
            type="button"
            onClick={exitFullScreen}
            aria-label="Exit full screen"
            className="inline-flex min-h-[46px] min-w-[46px] shrink-0 items-center justify-center gap-1.5 rounded-2xl border border-[#E5DEC9] bg-white px-3 text-sm font-semibold text-[#1C1917] hover:bg-[#F3EFE6] short:min-h-[38px] short:min-w-[38px] short:px-2.5"
          >
            <Minimize2 className="h-5 w-5 text-[#EA580C] short:h-4 short:w-4" />
            <span className="hidden sm:inline">Exit</span>
          </button>
        </div>

        {/* Full-Height Screen-Adapted Queue Cards */}
        {queuedOrders.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center rounded-2xl border border-[#E5DEC9] bg-white p-8 text-center">
            <p className="font-display text-2xl font-semibold text-[#1C1917]">
              No orders in queue
            </p>
            <p className="mt-2 text-base text-[#6B645C]">
              New drinks will appear here automatically.
            </p>
          </div>
        ) : (
          <div
            aria-label="Full screen preparation queue, oldest on left"
            className="flex min-h-0 flex-1 snap-x snap-mandatory items-stretch gap-3 overflow-x-auto pb-1 sm:gap-4 short:gap-2.5"
          >
            <AnimatePresence initial={false} mode="popLayout">
              {queuedOrders.map((order, idx) => {
                const parts = resolveOrderParts(order, menuEntries);
                const acronymTokens = buildOrderAcronymTokens(
                  parts,
                  menuEntries,
                  order.decodedTitle
                );
                const sizeText = parts.sizes.join(' ') || 'Standard';
                const milkText = parts.milks.join(' · ');
                const drinkText = parts.drinks.join(' · ') || order.decodedTitle;
                const extras = [...parts.modifiers, ...parts.sweeteners];

                return (
                  <motion.article
                    key={order.id}
                    layout
                    initial={{ opacity: 0, x: 48 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -48 }}
                    transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                    className={`flex h-full min-h-0 shrink-0 flex-col justify-between overflow-hidden rounded-2xl bg-white ${
                      queuedOrders.length === 1
                        ? 'mx-auto w-full max-w-[440px] snap-center short:max-w-[540px]'
                        : 'w-[calc(100vw-2.75rem)] max-w-[390px] sm:w-[300px] lg:w-[320px] short:w-[min(48vw,340px)] snap-center sm:snap-start'
                    } ${
                      idx === 0
                        ? 'border-2 border-[#1C1917] shadow-md'
                        : 'border border-[#E5DEC9]'
                    }`}
                  >
                    <div className="flex min-h-0 flex-1 flex-col">
                      {/* Ticket Meta Header */}
                      <div className="flex items-center justify-between gap-2 border-b border-[#E5DEC9] px-4 py-2.5 text-base text-[#6B645C] short:px-3.5 short:py-1.5 short:text-sm">
                        <div className="flex min-w-0 items-center gap-1.5">
                          <span className="font-mono font-bold text-[#1C1917] tabular-nums shrink-0">
                            #{String(order.orderNumber).padStart(2, '0')}
                          </span>
                          {order.customerName && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="truncate font-bold text-[#EA580C]">
                                {order.customerName}
                              </span>
                            </>
                          )}
                        </div>
                        <span className="font-mono text-sm font-medium tabular-nums shrink-0 short:text-xs">
                          {formatTime(order.createdAt)}
                        </span>
                      </div>

                      {/* Big Colored Acronym Title */}
                      <div className="border-b border-[#E5DEC9] bg-[#FBF9F5] px-4 py-3 sm:py-4 short:px-3.5 short:py-2">
                        <h2
                          aria-label={order.decodedTitle}
                          className="flex flex-wrap items-baseline gap-x-3 gap-y-1 font-sans text-4xl sm:text-[42px] font-black leading-none tracking-wide short:gap-x-2 short:text-2xl"
                        >
                          {acronymTokens.map((tok, tIdx) => (
                            <span
                              key={`${order.id}-fs-tok-${tIdx}`}
                              className={`${tok.colorClass} ${
                                tok.blink ? 'animate-modifier-blink' : ''
                              }`}
                            >
                              {tok.text}
                            </span>
                          ))}
                        </h2>
                      </div>

                      {/* Screen-Adapted Body (Fully Visible Even on Landscape Phone) */}
                      <div className="min-h-0 flex-1 space-y-2.5 overflow-y-auto p-4 sm:p-5 short:space-y-1.5 short:px-3.5 short:py-2">
                        <div className="space-y-0.5 short:flex short:flex-wrap short:items-baseline short:gap-x-2.5 short:space-y-0">
                          <p className="font-sans text-2xl sm:text-[32px] font-extrabold leading-tight tracking-tight text-[#1C1917] short:text-xl">
                            {sizeText}
                          </p>
                          <p className="font-sans text-2xl sm:text-[32px] font-extrabold leading-tight tracking-tight text-[#1C1917] short:text-xl">
                            {drinkText}
                          </p>
                        </div>

                        {milkText && (
                          <p
                            className={`font-sans text-xl sm:text-2xl font-extrabold leading-snug tracking-tight short:text-lg ${getMilkTextColor(
                              milkText
                            )}`}
                          >
                            {milkText}
                          </p>
                        )}

                        {extras.length > 0 && (
                          <div className="space-y-1.5 border-t border-[#E5DEC9] pt-2.5 short:flex short:flex-wrap short:items-center short:gap-1.5 short:space-y-0 short:pt-1.5">
                            {extras.map((extra, eIdx) => {
                              const emoji = getExtraEmoji(extra, menuEntries);
                              const style = getExtraVisualStyle(extra);
                              return (
                                <p
                                  key={`${order.id}-fs-ext-${eIdx}`}
                                  className={`animate-modifier-blink flex items-center gap-2 rounded-xl border-2 px-3 py-1.5 font-sans text-lg sm:text-xl font-extrabold leading-snug tracking-tight short:gap-1.5 short:rounded-lg short:px-2 short:py-0.5 short:text-base ${style.boxClass}`}
                                >
                                  {emoji && (
                                    <span
                                      aria-hidden="true"
                                      className="text-xl sm:text-2xl leading-none short:text-lg"
                                    >
                                      {emoji}
                                    </span>
                                  )}
                                  <span>{extra}</span>
                                </p>
                              );
                            })}
                          </div>
                        )}

                        {showRecipes && order.recipeNote && (
                          <p className="border-t border-[#E5DEC9] pt-2 text-sm leading-snug text-[#6B645C] short:pt-1.5 short:text-xs">
                            {order.recipeNote}
                          </p>
                        )}
                      </div>
                    </div>

                    {/* Bottom Mark Ready CTA */}
                    <div className="border-t border-[#E5DEC9] p-3 short:p-2">
                      <button
                        type="button"
                        onClick={() => onMarkReady(order.id)}
                        className="inline-flex min-h-[56px] w-full items-center justify-center gap-2 rounded-xl bg-[#2A6243] px-4 py-3 text-lg font-bold text-white transition-colors hover:bg-[#225036] short:min-h-[42px] short:py-1.5 short:text-base"
                      >
                        <Check className="h-5 w-5 short:h-4 short:w-4" />
                        <span>Mark Ready</span>
                      </button>
                    </div>
                  </motion.article>
                );
              })}
            </AnimatePresence>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="mx-auto w-full space-y-3">
      {/* Compact Landscape Prep Header Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E5DEC9] bg-white px-4 py-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5">
            <h1 className="font-display text-lg sm:text-xl font-semibold text-[#1C1917]">
              Screen B · Order Preparation
            </h1>
            <p className="text-xs sm:text-sm text-[#6B645C]">
              {isPeerConnected ? (
                <span className="font-medium text-[#2A6243]">
                  Linked to {peerName || 'Screen A'}
                </span>
              ) : (
                <button
                  type="button"
                  onClick={onOpenPairing}
                  className="font-medium text-[#EA580C] underline underline-offset-2"
                >
                  Pair Screen A
                </button>
              )}
              <span aria-hidden="true"> · </span>
              <span>Oldest on left</span>
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="grid grid-cols-2 gap-1 rounded-xl bg-[#F3EFE6] p-1">
            <button
              type="button"
              onClick={() => setTab('queued')}
              className={`min-h-[36px] rounded-lg px-3.5 py-1 text-xs sm:text-sm font-semibold tabular-nums transition-colors ${
                tab === 'queued'
                  ? 'bg-white text-[#1C1917] shadow-xs'
                  : 'text-[#6B645C] hover:text-[#1C1917]'
              }`}
            >
              In Queue ({queuedOrders.length})
            </button>
            <button
              type="button"
              onClick={() => setTab('ready')}
              className={`min-h-[36px] rounded-lg px-3.5 py-1 text-xs sm:text-sm font-semibold tabular-nums transition-colors ${
                tab === 'ready'
                  ? 'bg-white text-[#1C1917] shadow-xs'
                  : 'text-[#6B645C] hover:text-[#1C1917]'
              }`}
            >
              Completed ({readyOrders.length})
            </button>
          </div>

          <button
            type="button"
            role="switch"
            aria-checked={showRecipes}
            onClick={() => setShowRecipes((prev) => !prev)}
            className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap ${
              showRecipes
                ? 'border-[#EA580C] bg-[#EA580C] text-white'
                : 'border-[#E5DEC9] bg-[#FBF9F5] text-[#6B645C] hover:bg-[#F3EFE6] hover:text-[#1C1917]'
            }`}
          >
            <span>Recipes: {showRecipes ? 'On' : 'Off'}</span>
          </button>

          <button
            type="button"
            onClick={onScanOrderQR}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#E5DEC9] bg-[#FBF9F5] px-3 py-1.5 text-xs sm:text-sm font-medium text-[#1C1917] hover:bg-[#F3EFE6]"
          >
            <ScanLine className="h-4 w-4 text-[#EA580C]" />
            <span>Scan QR</span>
          </button>

          <button
            type="button"
            onClick={enterFullScreen}
            aria-label="Full screen queue"
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-[#EA580C] px-3 py-1.5 text-xs sm:text-sm font-semibold text-white transition-colors hover:bg-[#C2410C]"
          >
            <Maximize2 className="h-4 w-4" />
            <span>Full Screen</span>
          </button>

          <button
            type="button"
            onClick={onToggleSound}
            aria-label={soundEnabled ? 'Mute arrival chime' : 'Enable arrival chime'}
            className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-xl border border-[#E5DEC9] bg-[#FBF9F5] text-[#1C1917] hover:bg-[#F3EFE6]"
          >
            {soundEnabled ? (
              <Bell className="h-4 w-4 text-[#EA580C]" />
            ) : (
              <BellOff className="h-4 w-4 text-[#9C948A]" />
            )}
          </button>
        </div>
      </div>

      {/* Visual Aid: Milk Doses & Coffee Shots Centered Above Queue */}
      {tab === 'queued' && queuedOrders.length > 0 && (
        <section
          aria-label="Queue milk and coffee shot summary"
          className="flex flex-wrap items-center justify-center gap-3.5 rounded-2xl border border-[#E5DEC9] bg-white px-4 py-2.5"
        >
          <div className="flex flex-wrap items-center justify-center gap-2">
            {prepAid.milks.length > 0 ? (
              prepAid.milks.map((m) => (
                <span
                  key={m.key}
                  className={`inline-flex items-center rounded-lg border px-3 py-1.5 font-sans text-base sm:text-lg font-extrabold tabular-nums leading-none ${m.style.bg} ${m.style.text} ${m.style.border}`}
                >
                  {m.count} {m.shortLabel}
                </span>
              ))
            ) : (
              <span className="text-sm sm:text-base font-medium text-[#6B645C]">No milk</span>
            )}
          </div>

          <span className="h-7 w-px bg-[#E5DEC9]" aria-hidden="true" />

          <div className="flex flex-wrap items-center justify-center gap-2">
            {prepAid.coffeeShots.map((item, idx) => (
              <div
                key={`${item.shots}-${idx}`}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-[#E5DEC9] bg-[#FBF9F5] px-3 py-1 text-[#1C1917]"
                title={`${item.count} × ${item.label}`}
                aria-label={`${item.count} × ${item.label}`}
              >
                <span className="font-sans text-base sm:text-lg font-extrabold tabular-nums leading-none">
                  {item.count}
                </span>
                <span className="inline-flex items-center -space-x-0.5">
                  {Array.from({ length: item.cupCount }).map((_, cupIdx) => (
                    <CoffeeCupGraphic
                      key={`${item.shots}-${idx}-cup-${cupIdx}`}
                      className="h-5 w-5 sm:h-6 sm:w-6"
                    />
                  ))}
                </span>
                {item.isHalf && (
                  <span className="font-sans text-xs font-bold leading-none text-[#6B645C]">
                    ½
                  </span>
                )}
              </div>
            ))}

            <span
              className="inline-flex min-h-[38px] items-center rounded-lg border border-[#1C1917]/20 bg-[#F3EFE6] px-3 py-1 font-sans text-base sm:text-lg font-extrabold tabular-nums leading-none text-[#1C1917]"
              title={`${prepAid.totalShots} total coffee ${prepAid.totalShots === 1 ? 'shot' : 'shots'}`}
            >
              {prepAid.totalShots} {prepAid.totalShots === 1 ? 'shot' : 'shots'}
            </span>
          </div>
        </section>
      )}

      {/* Subtle Milk Color Reference Strip */}
      <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-xs font-medium text-[#6B645C]">
        {MILK_LEGEND.map((item) => (
          <span key={item.label} className="inline-flex items-center gap-1.5">
            <span
              aria-hidden="true"
              className={`inline-block h-2.5 w-2.5 rounded-xs ${item.swatch}`}
            />
            <span>{item.label}</span>
          </span>
        ))}
      </div>

      {/* Horizontal R -> L Vertical Card Queue */}
      {tab === 'queued' ? (
        queuedOrders.length === 0 ? (
          <div className="rounded-2xl border border-[#E5DEC9] bg-white p-10 text-center">
            <p className="font-display text-lg font-semibold text-[#1C1917]">
              No orders in queue
            </p>
            <p className="mt-1 text-sm text-[#6B645C]">
              Orders from Screen A enter from the right and advance left as you clear them.
            </p>
          </div>
        ) : (
          <div
            aria-label="Horizontal preparation queue, oldest on left"
            className="flex snap-x snap-mandatory items-stretch gap-3.5 lg:gap-4 overflow-x-auto pb-2"
          >
            <AnimatePresence initial={false} mode="popLayout">
              {queuedOrders.map((order, idx) => {
                const parts = resolveOrderParts(order, menuEntries);
                const acronymTokens = buildOrderAcronymTokens(
                  parts,
                  menuEntries,
                  order.decodedTitle
                );
                const sizeText = parts.sizes.join(' ') || 'Standard';
                const milkText = parts.milks.join(' · ');
                const drinkText = parts.drinks.join(' · ') || order.decodedTitle;
                const extras = [...parts.modifiers, ...parts.sweeteners];

                return (
                  <motion.article
                    key={order.id}
                    layout
                    initial={{ opacity: 0, x: 48 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -48 }}
                    transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                    className={`flex min-h-[390px] sm:min-h-[420px] lg:min-h-[450px] w-[258px] sm:w-[272px] lg:w-[286px] shrink-0 snap-start flex-col justify-between overflow-hidden rounded-2xl bg-white ${
                      idx === 0
                        ? 'border-2 border-[#1C1917] shadow-md'
                        : 'border border-[#E5DEC9]'
                    }`}
                  >
                    <div className="flex flex-1 flex-col">
                      {/* Ticket Meta Header */}
                      <div className="flex items-center justify-between gap-2 border-b border-[#E5DEC9] px-4 py-2.5 text-sm sm:text-base text-[#6B645C]">
                        <div className="flex min-w-0 items-center gap-1.5">
                          <span className="font-mono font-bold text-[#1C1917] tabular-nums shrink-0">
                            #{String(order.orderNumber).padStart(2, '0')}
                          </span>
                          {order.customerName && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="truncate font-bold text-[#EA580C]">
                                {order.customerName}
                              </span>
                            </>
                          )}
                        </div>
                        <span className="font-mono text-xs sm:text-sm font-medium tabular-nums shrink-0">
                          {formatTime(order.createdAt)}
                        </span>
                      </div>

                      {/* Big Colored Acronym Title */}
                      <div className="border-b border-[#E5DEC9] bg-[#FBF9F5] px-4 py-3.5">
                        <h2
                          aria-label={order.decodedTitle}
                          className="flex flex-wrap items-baseline gap-x-2.5 gap-y-1 font-sans text-3xl sm:text-4xl lg:text-[40px] font-black leading-none tracking-wide"
                        >
                          {acronymTokens.map((tok, tIdx) => (
                            <span
                              key={`${order.id}-tok-${tIdx}`}
                              className={`${tok.colorClass} ${
                                tok.blink ? 'animate-modifier-blink' : ''
                              }`}
                            >
                              {tok.text}
                            </span>
                          ))}
                        </h2>
                      </div>

                      {/* Vertical Ticket Body: Bigger Letters */}
                      <div className="flex-1 space-y-3 p-4 sm:p-5">
                        <div className="space-y-1">
                          <p className="font-sans text-2xl sm:text-3xl font-extrabold leading-tight tracking-tight text-[#1C1917]">
                            {sizeText}
                          </p>
                          <p className="font-sans text-2xl sm:text-3xl font-extrabold leading-tight tracking-tight text-[#1C1917]">
                            {drinkText}
                          </p>
                        </div>

                        {milkText && (
                          <p
                            className={`font-sans text-xl sm:text-2xl font-extrabold leading-snug tracking-tight ${getMilkTextColor(
                              milkText
                            )}`}
                          >
                            {milkText}
                          </p>
                        )}

                        {extras.length > 0 && (
                          <div className="space-y-2 border-t border-[#E5DEC9] pt-2.5">
                            {extras.map((extra, eIdx) => {
                              const emoji = getExtraEmoji(extra, menuEntries);
                              const style = getExtraVisualStyle(extra);
                              return (
                                <p
                                  key={`${order.id}-ext-${eIdx}`}
                                  className={`animate-modifier-blink flex items-center gap-2.5 rounded-xl border-2 px-3 py-2 font-sans text-lg sm:text-xl font-extrabold leading-snug tracking-tight ${style.boxClass}`}
                                >
                                  {emoji && (
                                    <span aria-hidden="true" className="text-2xl leading-none">
                                      {emoji}
                                    </span>
                                  )}
                                  <span>{extra}</span>
                                </p>
                              );
                            })}
                          </div>
                        )}

                        {showRecipes && order.recipeNote && (
                          <p className="border-t border-[#E5DEC9] pt-2.5 text-sm leading-snug text-[#6B645C]">
                            {order.recipeNote}
                          </p>
                        )}
                      </div>
                    </div>

                    {/* Bottom Mark Ready CTA */}
                    <div className="border-t border-[#E5DEC9] p-3">
                      <button
                        type="button"
                        onClick={() => onMarkReady(order.id)}
                        className="inline-flex min-h-[54px] w-full items-center justify-center gap-2 rounded-xl bg-[#2A6243] px-4 py-3 text-lg font-bold text-white transition-colors hover:bg-[#225036]"
                      >
                        <Check className="h-5 w-5" />
                        <span>Mark Ready</span>
                      </button>
                    </div>
                  </motion.article>
                );
              })}
            </AnimatePresence>
          </div>
        )
      ) : readyOrders.length === 0 ? (
        <div className="rounded-2xl border border-[#E5DEC9] bg-white p-10 text-center">
          <p className="font-display text-lg font-semibold text-[#1C1917]">
            No completed orders yet
          </p>
          <p className="mt-1 text-sm text-[#6B645C]">
            Orders marked ready move here for quick recall.
          </p>
        </div>
      ) : (
        <div className="flex snap-x snap-mandatory items-stretch gap-3.5 lg:gap-4 overflow-x-auto pb-2">
          {readyOrders.map((order) => {
            const parts = resolveOrderParts(order, menuEntries);
            const acronymTokens = buildOrderAcronymTokens(
              parts,
              menuEntries,
              order.decodedTitle
            );
            const sizeText = parts.sizes.join(' ') || 'Standard';
            const milkText = parts.milks.join(' · ');
            const drinkText = parts.drinks.join(' · ') || order.decodedTitle;
            const extras = [...parts.modifiers, ...parts.sweeteners];

            return (
              <article
                key={order.id}
                className="flex min-h-[390px] sm:min-h-[420px] lg:min-h-[450px] w-[258px] sm:w-[272px] lg:w-[286px] shrink-0 snap-start flex-col justify-between overflow-hidden rounded-2xl border border-[#E5DEC9] bg-white opacity-90"
              >
                <div className="flex flex-1 flex-col">
                  <div className="flex items-center justify-between gap-2 border-b border-[#E5DEC9] px-4 py-2.5 text-sm sm:text-base text-[#6B645C]">
                    <div className="flex min-w-0 items-center gap-1.5">
                      <span className="font-mono font-bold text-[#1C1917] tabular-nums shrink-0">
                        #{String(order.orderNumber).padStart(2, '0')}
                      </span>
                      {order.customerName && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="truncate font-bold text-[#EA580C]">
                            {order.customerName}
                          </span>
                        </>
                      )}
                    </div>
                    <span className="font-mono text-xs sm:text-sm font-medium tabular-nums shrink-0">
                      {formatTime(order.updatedAt)}
                    </span>
                  </div>

                  {/* Big Colored Acronym Title */}
                  <div className="border-b border-[#E5DEC9] bg-[#FBF9F5] px-4 py-3.5">
                    <h2
                      aria-label={order.decodedTitle}
                      className="flex flex-wrap items-baseline gap-x-2.5 gap-y-1 font-sans text-3xl sm:text-4xl lg:text-[40px] font-black leading-none tracking-wide"
                    >
                      {acronymTokens.map((tok, tIdx) => (
                        <span
                          key={`${order.id}-done-tok-${tIdx}`}
                          className={tok.colorClass}
                        >
                          {tok.text}
                        </span>
                      ))}
                    </h2>
                  </div>

                  <div className="flex-1 space-y-3 p-4 sm:p-5">
                    <div className="space-y-1">
                      <p className="font-sans text-2xl sm:text-3xl font-extrabold leading-tight tracking-tight text-[#1C1917]">
                        {sizeText}
                      </p>
                      <p className="font-sans text-2xl sm:text-3xl font-extrabold leading-tight tracking-tight text-[#1C1917]">
                        {drinkText}
                      </p>
                    </div>
                    {milkText && (
                      <p
                        className={`font-sans text-xl sm:text-2xl font-extrabold leading-snug tracking-tight ${getMilkTextColor(
                          milkText
                        )}`}
                      >
                        {milkText}
                      </p>
                    )}
                    {extras.length > 0 && (
                      <div className="space-y-2 border-t border-[#E5DEC9] pt-2.5">
                        {extras.map((extra, eIdx) => {
                          const emoji = getExtraEmoji(extra, menuEntries);
                          const style = getExtraVisualStyle(extra);
                          return (
                            <p
                              key={`${order.id}-done-ext-${eIdx}`}
                              className={`flex items-center gap-2.5 rounded-xl border-2 px-3 py-2 font-sans text-lg sm:text-xl font-extrabold leading-snug tracking-tight ${style.boxClass}`}
                            >
                              {emoji && (
                                <span aria-hidden="true" className="text-2xl leading-none">
                                  {emoji}
                                </span>
                              )}
                              <span>{extra}</span>
                            </p>
                          );
                        })}
                      </div>
                    )}
                    {showRecipes && order.recipeNote && (
                      <p className="border-t border-[#E5DEC9] pt-2.5 text-sm leading-snug text-[#6B645C]">
                        {order.recipeNote}
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-2 border-t border-[#E5DEC9] p-3">
                  <button
                    type="button"
                    onClick={() => onReopenOrder(order.id)}
                    className="inline-flex min-h-[48px] flex-1 items-center justify-center gap-1.5 rounded-xl border border-[#E5DEC9] bg-[#FBF9F5] px-3 py-1.5 text-base font-bold text-[#1C1917] hover:bg-[#F3EFE6]"
                  >
                    <RotateCcw className="h-4 w-4" />
                    <span>Requeue</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteOrder(order.id)}
                    aria-label="Delete completed order"
                    className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-[#9C948A] hover:bg-[#FDF3F1] hover:text-[#8C3322]"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};
