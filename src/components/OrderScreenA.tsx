import React, { useMemo, useRef } from 'react';
import { CheckCheck, Keyboard, LayoutGrid, QrCode, RotateCcw, Send, X } from 'lucide-react';
import { decodeOrderShorthand } from '../lib/menuParser';
import {
  MenuEntry,
  OrderBuilderDraft,
  OrderInputMode,
  OrderParts,
  OrderTicket,
} from '../types/order';
import { OrderKeyboard } from './OrderKeyboard';

interface OrderScreenAProps {
  menuEntries: MenuEntry[];
  recentOrders: OrderTicket[];
  draft: OrderBuilderDraft;
  onChangeDraft: React.Dispatch<React.SetStateAction<OrderBuilderDraft>>;
  inputMode: OrderInputMode;
  onChangeInputMode: (mode: OrderInputMode) => void;
  isPeerConnected: boolean;
  peerName: string;
  onSendOrder: (
    rawCode: string,
    customerName?: string,
    structuredOrder?: {
      decodedTitle: string;
      recipeNote: string;
      parts: OrderParts;
    }
  ) => void;
  onShareOrderQR: (order: OrderTicket) => void;
  onOpenPairing: () => void;
  onAddUnknownCode?: (code: string) => void;
}

const SUGAR_OPTIONS = [
  { key: '1/2', shortLabel: '1/2', orderLabel: '1/2 Sugar' },
  { key: '1', shortLabel: '1', orderLabel: '1 Sugar' },
  { key: '2', shortLabel: '2', orderLabel: '2 Sugars' },
  { key: '3', shortLabel: '3', orderLabel: '3 Sugars' },
];

const SWEETENER_OPTIONS = [
  { key: '1/2=', shortLabel: '1/2', orderLabel: '1/2 Equal' },
  { key: '1=', shortLabel: '1', orderLabel: '1 Equal' },
  { key: '2=', shortLabel: '2', orderLabel: '2 Equals' },
  { key: '3=', shortLabel: '3', orderLabel: '3 Equals' },
];

function getMilkSwatchColor(milkName: string): string | null {
  const m = milkName.trim().toLowerCase();
  if (m.includes('almond')) return 'bg-[#C93B32]';
  if (m.includes('soy')) return 'bg-[#FACC15]';
  if (m.includes('oat')) return 'bg-[#78716C]';
  if (m.includes('skim') || m === 'sk' || m === 'n') return 'bg-[#228B4E]';
  if (m.includes('lactose') || m === 'lf') return 'bg-[#7DD3FC]';
  if (m.includes('full') || m === 'fc' || m === 'f') return 'bg-[#1E3A8A]';
  return null;
}

export const OrderScreenA: React.FC<OrderScreenAProps> = ({
  menuEntries,
  recentOrders,
  draft,
  onChangeDraft,
  inputMode,
  onChangeInputMode,
  isPeerConnected,
  peerName,
  onSendOrder,
  onShareOrderQR,
  onOpenPairing,
  onAddUnknownCode,
}) => {
  const {
    selectedSizeId,
    milkState,
    selectedDrinkId,
    selectedSugarKey,
    selectedSweetenerKey,
    selectedSyrupIds,
    selectedModifierIds,
    customerName,
    rawCode: draftRawCode,
  } = draft;
  const nameInputRef = useRef<HTMLInputElement | null>(null);

  const sizeEntries = useMemo(
    () => menuEntries.filter((e) => e.category === 'size'),
    [menuEntries]
  );
  const milkEntries = useMemo(
    () => menuEntries.filter((e) => e.category === 'milk'),
    [menuEntries]
  );
  const drinkEntries = useMemo(
    () => menuEntries.filter((e) => e.category === 'drink'),
    [menuEntries]
  );
  const syrupEntries = useMemo(
    () => menuEntries.filter((e) => e.category === 'syrup'),
    [menuEntries]
  );
  const modifierEntries = useMemo(
    () => menuEntries.filter((e) => e.category === 'modifier'),
    [menuEntries]
  );

  const selectedSize = sizeEntries.find((e) => e.id === selectedSizeId) ?? null;
  const selectedDrink = drinkEntries.find((e) => e.id === selectedDrinkId) ?? null;
  const selectedSugar = SUGAR_OPTIONS.find((s) => s.key === selectedSugarKey) ?? null;
  const selectedSweetener =
    SWEETENER_OPTIONS.find((s) => s.key === selectedSweetenerKey) ?? null;
  const selectedSyrups = syrupEntries.filter((e) => selectedSyrupIds.includes(e.id));
  const selectedModifiers = modifierEntries.filter((e) => selectedModifierIds.includes(e.id));

  const effectiveMilkName = useMemo(() => {
    if (milkState.mode === 'custom') return milkState.name;
    if (milkState.mode === 'none') return '';
    return selectedDrink?.defaultMilk?.trim() || '';
  }, [milkState, selectedDrink]);

  const effectiveMilkEntry = useMemo(
    () =>
      effectiveMilkName
        ? milkEntries.find(
            (m) => m.name.trim().toLowerCase() === effectiveMilkName.trim().toLowerCase()
          ) ?? null
        : null,
    [effectiveMilkName, milkEntries]
  );

  const decodedKeyboard = useMemo(
    () => decodeOrderShorthand(draftRawCode, menuEntries),
    [draftRawCode, menuEntries]
  );

  const builtOrder = useMemo(() => {
    if (inputMode === 'keyboard') {
      return {
        rawCode: draftRawCode.trim(),
        decodedTitle: decodedKeyboard.decodedTitle,
        recipeNote: decodedKeyboard.recipeNote,
        parts: decodedKeyboard.parts,
        unknownTokens: decodedKeyboard.unknownTokens,
      };
    }

    const sizes = selectedSize ? [selectedSize.name] : [];
    const milks = effectiveMilkName ? [effectiveMilkName] : [];
    const drinks = selectedDrink ? [selectedDrink.name] : [];
    const modifiers = [
      ...selectedSyrups.map((s) => s.name),
      ...selectedModifiers.map((m) => m.name),
    ];
    const sweeteners = [
      ...(selectedSugar ? [selectedSugar.orderLabel] : []),
      ...(selectedSweetener ? [selectedSweetener.orderLabel] : []),
    ];

    const parts: OrderParts = { sizes, milks, drinks, modifiers, sweeteners };
    const decodedTitle = [...sizes, ...milks, ...drinks, ...modifiers, ...sweeteners].join(' ');
    const recipeNote = selectedDrink?.recipe?.trim() || '';
    const rawCode = [
      selectedSize?.code,
      effectiveMilkEntry?.code,
      selectedDrink?.code,
      ...selectedSyrups.map((s) => s.code),
      ...selectedModifiers.map((m) => m.code),
      selectedSugar?.key,
      selectedSweetener?.key,
    ]
      .filter(Boolean)
      .join(' ');

    return {
      rawCode: rawCode || decodedTitle,
      decodedTitle,
      recipeNote,
      parts,
      unknownTokens: [] as string[],
    };
  }, [
    decodedKeyboard,
    draftRawCode,
    effectiveMilkEntry,
    effectiveMilkName,
    inputMode,
    selectedDrink,
    selectedModifiers,
    selectedSize,
    selectedSugar,
    selectedSweetener,
    selectedSyrups,
  ]);

  const hasAnySelection =
    inputMode === 'keyboard'
      ? draftRawCode.trim().length > 0
      : Boolean(selectedSizeId) ||
        milkState.mode !== 'auto' ||
        Boolean(selectedDrinkId) ||
        Boolean(selectedSugarKey) ||
        Boolean(selectedSweetenerKey) ||
        selectedSyrupIds.length > 0 ||
        selectedModifierIds.length > 0;

  const canSend = builtOrder.decodedTitle.trim().length > 0;

  const resetBuilder = () => {
    onChangeDraft({
      selectedSizeId: null,
      milkState: { mode: 'auto', name: '' },
      selectedDrinkId: null,
      selectedSugarKey: null,
      selectedSweetenerKey: null,
      selectedSyrupIds: [],
      selectedModifierIds: [],
      customerName: '',
      rawCode: '',
    });
  };

  const handleSend = () => {
    if (!canSend) return;
    const trimmedName = customerName.trim();
    onSendOrder(builtOrder.rawCode, trimmedName || undefined, {
      decodedTitle: builtOrder.decodedTitle,
      recipeNote: builtOrder.recipeNote,
      parts: builtOrder.parts,
    });
    resetBuilder();
  };

  const handleSelectSize = (entry: MenuEntry) => {
    const isDeselecting = selectedSizeId === entry.id;
    const isPiccolo = entry.name.trim().toLowerCase() === 'piccolo';
    const latteEntry = drinkEntries.find(
      (d) => d.name.trim().toLowerCase() === 'latte'
    );

    onChangeDraft((prev) => {
      if (isDeselecting) {
        return { ...prev, selectedSizeId: null };
      }
      const nextDrinkId =
        isPiccolo && !prev.selectedDrinkId && latteEntry
          ? latteEntry.id
          : prev.selectedDrinkId;
      return {
        ...prev,
        selectedSizeId: entry.id,
        selectedDrinkId: nextDrinkId,
      };
    });
  };

  const handleSelectMilk = (milkName: string) => {
    const isSameAsActive =
      effectiveMilkName.trim().toLowerCase() === milkName.trim().toLowerCase();
    onChangeDraft((prev) => ({
      ...prev,
      milkState: isSameAsActive ? { mode: 'none', name: '' } : { mode: 'custom', name: milkName },
    }));
  };

  const handleToggleNoMilk = () => {
    onChangeDraft((prev) => ({
      ...prev,
      milkState:
        prev.milkState.mode === 'none'
          ? { mode: 'auto', name: '' }
          : { mode: 'none', name: '' },
    }));
  };

  const toggleMultiField = (
    field: 'selectedSyrupIds' | 'selectedModifierIds',
    id: string
  ) => {
    onChangeDraft((prev) => {
      const list = prev[field];
      return {
        ...prev,
        [field]: list.includes(id) ? list.filter((item) => item !== id) : [...list, id],
      };
    });
  };

  const latestSent = recentOrders.slice(0, 3);

  const columnCardClass =
    'flex h-full flex-col rounded-2xl border border-[#E5DEC9] bg-white p-2.5 lg:p-3';
  const columnTitleClass =
    'mb-1.5 border-b border-[#E5DEC9] pb-1 text-center text-xs font-bold uppercase tracking-wider text-[#6B645C] shrink-0';
  const optionBtnBase =
    'flex min-h-[46px] w-full items-center gap-1.5 rounded-xl border px-2.5 py-2 text-base lg:text-[17px] xl:text-lg font-extrabold leading-tight transition-colors select-none';
  const optionBtnInactive =
    'border-[#E5DEC9] bg-[#FBF9F5] text-[#1C1917] hover:bg-[#F3EFE6]';
  const optionBtnActive =
    'border-[#EA580C] bg-[#EA580C] text-white shadow-xs';

  return (
    <div className="mx-auto flex w-full flex-col gap-2.5 sm:gap-3">
      {/* Compact Horizontal Order Readout & Ready Customer Name Card */}
      <section
        aria-label="Current order readout"
        className="rounded-2xl border border-[#E5DEC9] bg-white px-3.5 py-2.5 sm:px-4 sm:py-3"
      >
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="text-xs sm:text-sm text-[#6B645C] shrink-0">
            <span>Screen A · Order</span>
            <span aria-hidden="true"> · </span>
            {isPeerConnected ? (
              <span className="font-semibold text-[#2A6243]">
                Sending to {peerName || 'Screen B'}
              </span>
            ) : (
              <button
                type="button"
                onClick={onOpenPairing}
                className="font-semibold text-[#EA580C] underline underline-offset-2"
              >
                Pair Screen B
              </button>
            )}
          </div>

          {/* Centered Ready-to-Type Optional Customer Name Input */}
          <div className="order-last flex w-full justify-center sm:order-none sm:flex-1">
            <div className="flex w-full max-w-sm items-center gap-1.5">
              <input
                ref={nameInputRef}
                type="text"
                maxLength={32}
                value={customerName}
                onChange={(e) =>
                  onChangeDraft((prev) => ({ ...prev, customerName: e.target.value }))
                }
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    if (canSend) handleSend();
                    else nameInputRef.current?.blur();
                  } else if (e.key === 'Escape') {
                    onChangeDraft((prev) => ({ ...prev, customerName: '' }));
                  }
                }}
                aria-label="Customer name (optional)"
                placeholder="Customer name (optional)"
                className="min-h-[40px] flex-1 rounded-xl border border-[#EA580C]/40 bg-[#FBF9F5] px-3.5 text-center text-sm sm:text-base font-medium text-[#1C1917] placeholder:text-[#9C948A] focus:border-[#EA580C] focus:bg-white focus:outline-none"
              />
              {customerName.length > 0 && (
                <button
                  type="button"
                  onClick={() => onChangeDraft((prev) => ({ ...prev, customerName: '' }))}
                  aria-label="Clear customer name"
                  className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-xl border border-[#E5DEC9] bg-[#FBF9F5] text-[#6B645C] hover:bg-[#F3EFE6] hover:text-[#1C1917]"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 shrink-0">
            <div
              role="group"
              aria-label="Order input mode"
              className="inline-grid grid-cols-2 gap-1 rounded-xl bg-[#F3EFE6] p-1"
            >
              <button
                type="button"
                aria-pressed={inputMode === 'buttons'}
                onClick={() => onChangeInputMode('buttons')}
                className={`inline-flex min-h-[34px] items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors ${
                  inputMode === 'buttons'
                    ? 'bg-white text-[#1C1917] shadow-xs'
                    : 'text-[#6B645C] hover:text-[#1C1917]'
                }`}
              >
                <LayoutGrid className="h-3.5 w-3.5" />
                <span>Buttons</span>
              </button>
              <button
                type="button"
                aria-pressed={inputMode === 'keyboard'}
                onClick={() => onChangeInputMode('keyboard')}
                className={`inline-flex min-h-[34px] items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors ${
                  inputMode === 'keyboard'
                    ? 'bg-white text-[#1C1917] shadow-xs'
                    : 'text-[#6B645C] hover:text-[#1C1917]'
                }`}
              >
                <Keyboard className="h-3.5 w-3.5" />
                <span>Keyboard</span>
              </button>
            </div>

            {(hasAnySelection || customerName.trim().length > 0) && (
              <button
                type="button"
                onClick={resetBuilder}
                className="inline-flex min-h-[36px] items-center gap-1 rounded-lg px-2.5 text-xs sm:text-sm font-semibold text-[#6B645C] hover:bg-[#F3EFE6] hover:text-[#1C1917]"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Clear</span>
              </button>
            )}
          </div>
        </div>

        {/* Live Order Preview */}
        <div className="mt-2 flex min-h-[36px] flex-wrap items-baseline justify-center gap-x-3 gap-y-0.5 text-center">
          {builtOrder.decodedTitle ? (
            <>
              {customerName.trim() && (
                <span className="text-sm font-bold text-[#EA580C]">
                  {customerName.trim()}:
                </span>
              )}
              <p className="font-display text-2xl font-bold leading-tight text-[#1C1917] lg:text-[26px]">
                {builtOrder.decodedTitle}
              </p>
              {builtOrder.recipeNote && (
                <p className="text-xs sm:text-sm text-[#6B645C]">
                  · {builtOrder.recipeNote}
                </p>
              )}
              {builtOrder.unknownTokens.length > 0 && onAddUnknownCode && (
                <button
                  type="button"
                  onClick={() => onAddUnknownCode(builtOrder.unknownTokens[0])}
                  className="rounded-lg border border-amber-300 bg-amber-50 px-2 py-0.5 text-xs font-semibold text-amber-900 hover:bg-amber-100"
                >
                  + Add "{builtOrder.unknownTokens[0]}" to Menu
                </button>
              )}
            </>
          ) : (
            <p className="font-display text-lg sm:text-xl text-[#9C948A]">
              {customerName.trim()
                ? `Order for ${customerName.trim()}`
                : inputMode === 'keyboard'
                ? 'Type shorthand code below to build an order'
                : 'Tap options below to build an order'}
            </p>
          )}
        </div>
      </section>

      {/* Wide Send Button on Top */}
      <button
        type="button"
        disabled={!canSend}
        onClick={handleSend}
        className="flex min-h-[54px] sm:min-h-[58px] w-full items-center justify-center gap-2.5 rounded-2xl bg-[#EA580C] px-6 py-3 text-lg sm:text-xl font-extrabold text-white shadow-[0_3px_0_0_#9A3412] transition-all hover:bg-[#C2410C] active:translate-y-[1px] active:shadow-none disabled:cursor-not-allowed disabled:opacity-40"
      >
        <Send className="h-5 w-5 shrink-0" />
        <span className="truncate">
          {canSend ? `Send Order · ${builtOrder.decodedTitle}` : 'Send Order'}
        </span>
      </button>

      {inputMode === 'keyboard' ? (
        <OrderKeyboard
          value={draftRawCode}
          canSend={canSend}
          onChange={(next) => onChangeDraft((prev) => ({ ...prev, rawCode: next }))}
          onSend={handleSend}
          onClear={resetBuilder}
        />
      ) : (
        /* Order Button Columns (Landscape iPad Proportional 5-Group Grid) */
        <section
          aria-label="Order option columns"
          className="grid grid-cols-2 gap-2.5 md:min-h-[clamp(440px,calc(100dvh-252px),640px)] md:grid-cols-[2.8fr_3.6fr_1.6fr_2fr_2fr] items-stretch"
        >
        {/* Column 1: Size + Milk below Size */}
        <div className={`${columnCardClass} col-span-1 order-1 md:order-1`}>
          <div className="flex flex-col">
            <h2 className={columnTitleClass}>Size</h2>
            <div className="grid grid-cols-2 auto-rows-fr gap-1.5">
              {sizeEntries.map((entry) => {
                const active = selectedSizeId === entry.id;
                return (
                  <button
                    key={entry.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => handleSelectSize(entry)}
                    className={`${optionBtnBase} min-h-[54px] lg:min-h-[60px] justify-center text-center text-base lg:text-lg xl:text-xl ${
                      active ? optionBtnActive : optionBtnInactive
                    }`}
                  >
                    <span>{entry.name}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="mt-2.5 flex min-h-0 flex-1 flex-col">
            <h2 className={columnTitleClass}>Milk</h2>
            <div className="grid flex-1 grid-cols-1 auto-rows-fr gap-1.5 lg:grid-cols-2">
              {milkEntries.map((entry) => {
                const active =
                  effectiveMilkName.trim().toLowerCase() === entry.name.trim().toLowerCase();
                const swatch = getMilkSwatchColor(entry.name);
                return (
                  <button
                    key={entry.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => handleSelectMilk(entry.name)}
                    className={`${optionBtnBase} min-h-[48px] text-left text-sm lg:text-[15px] xl:text-base ${
                      active ? optionBtnActive : optionBtnInactive
                    }`}
                  >
                    {swatch && (
                      <span
                        aria-hidden="true"
                        className={`h-3 w-3 shrink-0 rounded-xs ${swatch} ${
                          active ? 'ring-1 ring-white/80' : ''
                        }`}
                      />
                    )}
                    <span className="break-words">{entry.name}</span>
                  </button>
                );
              })}

              <button
                type="button"
                aria-pressed={milkState.mode === 'none'}
                onClick={handleToggleNoMilk}
                className={`${optionBtnBase} min-h-[46px] justify-center text-center text-sm lg:text-base lg:col-span-2 ${
                  milkState.mode === 'none'
                    ? 'border-[#1C1917] bg-[#1C1917] text-white'
                    : 'border-dashed border-[#D8CEBC] bg-[#FBF9F5] text-[#6B645C] hover:bg-[#F3EFE6] hover:text-[#1C1917]'
                }`}
              >
                <span>No Milk</span>
              </button>
            </div>
          </div>
        </div>

        {/* Columns 2-3: Drinks in Two Columns */}
        <div className={`${columnCardClass} col-span-2 order-3 md:col-span-1 md:order-2`}>
          <h2 className={columnTitleClass}>Drink</h2>
          <div className="grid flex-1 grid-cols-2 auto-rows-fr gap-2">
            {drinkEntries.map((entry) => {
              const active = selectedDrinkId === entry.id;
              return (
                <button
                  key={entry.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() =>
                    onChangeDraft((prev) => ({
                      ...prev,
                      selectedDrinkId: prev.selectedDrinkId === entry.id ? null : entry.id,
                    }))
                  }
                  className={`${optionBtnBase} min-h-[54px] justify-center text-center text-base lg:text-lg xl:text-[19px] ${
                    active ? optionBtnActive : optionBtnInactive
                  }`}
                >
                  <span>{entry.name}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Column 4: Sugar + Sweetener below Sugar (max 3) */}
        <div className={`${columnCardClass} col-span-1 order-2 md:order-3`}>
          <div className="flex min-h-0 flex-1 flex-col">
            <h2 className={columnTitleClass}>Sugar</h2>
            <div className="grid flex-1 grid-cols-2 auto-rows-fr gap-1.5">
              {SUGAR_OPTIONS.map((opt) => {
                const active = selectedSugarKey === opt.key;
                return (
                  <button
                    key={opt.key}
                    type="button"
                    aria-pressed={active}
                    onClick={() =>
                      onChangeDraft((prev) => ({
                        ...prev,
                        selectedSugarKey: prev.selectedSugarKey === opt.key ? null : opt.key,
                      }))
                    }
                    className={`${optionBtnBase} min-h-[52px] justify-center text-center text-xl lg:text-2xl font-extrabold ${
                      active ? optionBtnActive : optionBtnInactive
                    }`}
                  >
                    <span>{opt.shortLabel}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="mt-2.5 flex min-h-0 flex-1 flex-col">
            <h2 className={columnTitleClass}>Sweetener</h2>
            <div className="grid flex-1 grid-cols-2 auto-rows-fr gap-1.5">
              {SWEETENER_OPTIONS.map((opt) => {
                const active = selectedSweetenerKey === opt.key;
                return (
                  <button
                    key={opt.key}
                    type="button"
                    aria-pressed={active}
                    onClick={() =>
                      onChangeDraft((prev) => ({
                        ...prev,
                        selectedSweetenerKey:
                          prev.selectedSweetenerKey === opt.key ? null : opt.key,
                      }))
                    }
                    className={`${optionBtnBase} min-h-[52px] justify-center text-center text-xl lg:text-2xl font-extrabold ${
                      active ? optionBtnActive : optionBtnInactive
                    }`}
                  >
                    <span>{opt.shortLabel}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Column 5: Syrup */}
        <div className={`${columnCardClass} col-span-1 order-4 md:order-4`}>
          <h2 className={columnTitleClass}>Syrup</h2>
          <div className="grid flex-1 grid-cols-1 auto-rows-fr gap-2">
            {syrupEntries.map((entry) => {
              const active = selectedSyrupIds.includes(entry.id);
              return (
                <button
                  key={entry.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => toggleMultiField('selectedSyrupIds', entry.id)}
                  className={`${optionBtnBase} min-h-[54px] justify-center text-center text-base lg:text-lg xl:text-xl ${
                    active ? optionBtnActive : optionBtnInactive
                  }`}
                >
                  {entry.emoji && (
                    <span aria-hidden="true" className="text-xl lg:text-2xl leading-none">
                      {entry.emoji}
                    </span>
                  )}
                  <span>{entry.name}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Column 6: Modifiers */}
        <div className={`${columnCardClass} col-span-1 order-5 md:order-5`}>
          <h2 className={columnTitleClass}>Modifiers</h2>
          <div className="grid flex-1 grid-cols-1 auto-rows-fr gap-1.5">
            {modifierEntries.map((entry) => {
              const active = selectedModifierIds.includes(entry.id);
              return (
                <button
                  key={entry.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => toggleMultiField('selectedModifierIds', entry.id)}
                  className={`${optionBtnBase} min-h-[48px] justify-center text-center text-base lg:text-[17px] xl:text-lg ${
                    active ? optionBtnActive : optionBtnInactive
                  }`}
                >
                  {entry.emoji && (
                    <span aria-hidden="true" className="text-lg lg:text-xl leading-none">
                      {entry.emoji}
                    </span>
                  )}
                  <span>{entry.name}</span>
                </button>
              );
            })}
          </div>
        </div>
      </section>
      )}

      {/* Compact Recent Sent Status Strip */}
      {latestSent.length > 0 && (
        <section aria-label="Recent sent orders" className="space-y-1.5 pt-0.5">
          <p className="text-xs font-semibold text-[#6B645C]">Recent Orders</p>
          <div className="divide-y divide-[#E5DEC9] rounded-2xl border border-[#E5DEC9] bg-white">
            {latestSent.map((order) => (
              <div
                key={order.id}
                className="flex items-center justify-between gap-3 px-4 py-2"
              >
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-[#1C1917]">
                    <span className="mr-2 font-mono text-xs text-[#6B645C] tabular-nums">
                      #{String(order.orderNumber).padStart(2, '0')}
                    </span>
                    {order.customerName && (
                      <span className="mr-1.5 font-semibold text-[#EA580C]">
                        {order.customerName} ·
                      </span>
                    )}
                    {order.decodedTitle}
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
