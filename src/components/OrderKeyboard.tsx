import React, { useEffect } from 'react';
import { CornerDownLeft, Delete, RotateCcw, Space } from 'lucide-react';
import { ALLOWED_KEYBOARD_CHARS } from '../lib/menuParser';

interface OrderKeyboardProps {
  value: string;
  canSend: boolean;
  onChange: (next: string) => void;
  onSend: () => void;
  onClear: () => void;
}

const NUMBER_SYMBOL_KEYS = ['1', '2', '3', '4', '/', '=', '+', '-'];
const LETTER_ROW_1 = ['s', 'm', 'l', 'a', 'o', 'f', 'k'];
const LETTER_ROW_2 = ['c', 'e', 'p', 'w', 'h', 't', 'g'];
const LETTER_ROW_3 = ['d', 'r', 'v', 'n', 'i', 'b'];

export const OrderKeyboard: React.FC<OrderKeyboardProps> = ({
  value,
  canSend,
  onChange,
  onSend,
  onClear,
}) => {
  const appendChar = (ch: string) => {
    onChange(value + ch);
  };

  const handleBackspace = () => {
    if (!value.length) return;
    onChange(value.slice(0, -1));
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable)
      ) {
        return;
      }
      if (e.metaKey || e.ctrlKey || e.altKey) return;

      if (e.key === 'Backspace') {
        e.preventDefault();
        if (value.length > 0) onChange(value.slice(0, -1));
        return;
      }
      if (e.key === 'Enter') {
        e.preventDefault();
        if (canSend) onSend();
        return;
      }
      if (e.key === 'Escape') {
        e.preventDefault();
        onClear();
        return;
      }

      const lower = e.key.toLowerCase();
      if (ALLOWED_KEYBOARD_CHARS.has(lower)) {
        e.preventDefault();
        onChange(value + lower);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [canSend, onChange, onClear, onSend, value]);

  const keyBase =
    'flex min-h-[56px] sm:min-h-[64px] items-center justify-center rounded-xl border border-[#D8CEBC] bg-[#FBF9F5] font-mono text-xl sm:text-2xl font-extrabold text-[#1C1917] shadow-[0_2px_0_0_#E5DEC9] transition-all select-none hover:bg-[#F3EFE6] active:translate-y-[1px] active:bg-[#EAE3D5] active:shadow-none';

  return (
    <section
      aria-label="Shorthand order keyboard"
      className="rounded-2xl border border-[#E5DEC9] bg-white p-3 sm:p-4 space-y-2.5"
    >
      {/* Code Readout Strip */}
      <div className="flex items-center justify-between gap-2 rounded-xl border border-[#E5DEC9] bg-[#FBF9F5] px-3.5 py-2">
        <span className="text-xs font-bold uppercase tracking-wider text-[#6B645C]">
          Code
        </span>
        <span className="min-h-[28px] flex-1 text-center font-mono text-xl sm:text-2xl font-bold tracking-wider text-[#EA580C]">
          {value ? value.toUpperCase() : <span className="text-[#B8B0A6]">—</span>}
        </span>
        <button
          type="button"
          onClick={handleBackspace}
          disabled={!value.length}
          aria-label="Backspace"
          className="inline-flex min-h-[36px] min-w-[36px] items-center justify-center rounded-lg border border-[#E5DEC9] bg-white px-2 text-[#6B645C] hover:bg-[#F3EFE6] hover:text-[#1C1917] disabled:opacity-35"
        >
          <Delete className="h-4 w-4" />
        </button>
      </div>

      {/* Row 1: Numbers & Modifiers */}
      <div className="grid grid-cols-8 gap-1.5 sm:gap-2">
        {NUMBER_SYMBOL_KEYS.map((key) => (
          <button
            key={key}
            type="button"
            onClick={() => appendChar(key)}
            className={`${keyBase} bg-[#F3EFE6]/70`}
          >
            {key}
          </button>
        ))}
      </div>

      {/* Row 2: Letters */}
      <div className="grid grid-cols-7 gap-1.5 sm:gap-2">
        {LETTER_ROW_1.map((key) => (
          <button
            key={key}
            type="button"
            onClick={() => appendChar(key)}
            className={`${keyBase} uppercase`}
          >
            {key}
          </button>
        ))}
      </div>

      {/* Row 3: Letters */}
      <div className="grid grid-cols-7 gap-1.5 sm:gap-2">
        {LETTER_ROW_2.map((key) => (
          <button
            key={key}
            type="button"
            onClick={() => appendChar(key)}
            className={`${keyBase} uppercase`}
          >
            {key}
          </button>
        ))}
      </div>

      {/* Row 4: Letters + Backspace */}
      <div className="grid grid-cols-7 gap-1.5 sm:gap-2">
        {LETTER_ROW_3.map((key) => (
          <button
            key={key}
            type="button"
            onClick={() => appendChar(key)}
            className={`${keyBase} uppercase`}
          >
            {key}
          </button>
        ))}
        <button
          type="button"
          onClick={handleBackspace}
          aria-label="Delete last character"
          className={`${keyBase} bg-[#F3EFE6] text-[#6B645C]`}
        >
          <Delete className="h-5 w-5" />
        </button>
      </div>

      {/* Row 5: Clear, Space, Send */}
      <div className="grid grid-cols-7 gap-1.5 sm:gap-2 pt-0.5">
        <button
          type="button"
          onClick={onClear}
          className="col-span-2 flex min-h-[50px] sm:min-h-[54px] items-center justify-center gap-1.5 rounded-xl border border-[#E5DEC9] bg-[#FBF9F5] px-3 text-sm sm:text-base font-bold text-[#6B645C] hover:bg-[#F3EFE6] hover:text-[#1C1917]"
        >
          <RotateCcw className="h-4 w-4" />
          <span>Clear</span>
        </button>

        <button
          type="button"
          onClick={() => appendChar(' ')}
          aria-label="Space"
          className="col-span-3 flex min-h-[50px] sm:min-h-[54px] items-center justify-center gap-1.5 rounded-xl border border-[#D8CEBC] bg-[#FBF9F5] px-3 text-sm sm:text-base font-bold text-[#1C1917] shadow-[0_2px_0_0_#E5DEC9] hover:bg-[#F3EFE6] active:translate-y-[1px] active:shadow-none"
        >
          <Space className="h-4 w-4" />
          <span>Space</span>
        </button>

        <button
          type="button"
          disabled={!canSend}
          onClick={onSend}
          className="col-span-2 flex min-h-[54px] sm:min-h-[60px] items-center justify-center gap-1.5 rounded-xl bg-[#EA580C] px-3 text-base sm:text-lg font-extrabold text-white shadow-[0_2px_0_0_#9A3412] hover:bg-[#C2410C] active:translate-y-[1px] active:shadow-none disabled:cursor-not-allowed disabled:opacity-40"
        >
          <CornerDownLeft className="h-4 w-4" />
          <span>Send</span>
        </button>
      </div>

      <p className="text-center text-xs text-[#6B645C]">
        Examples: <span className="font-mono font-semibold text-[#1C1917]">safw</span> (Small Almond Flat White),{' '}
        <span className="font-mono font-semibold text-[#1C1917]">moc 1=</span> (Medium Oat Cappuccino 1 Equal),{' '}
        <span className="font-mono font-semibold text-[#1C1917]">+</span> (Extra Shot),{' '}
        <span className="font-mono font-semibold text-[#1C1917]">dm</span> (Dash of Milk)
      </p>
    </section>
  );
};
