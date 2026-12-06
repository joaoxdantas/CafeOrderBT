import React from 'react';
import { Delete, Send } from 'lucide-react';

interface OrderKeyboardProps {
  onKey: (value: string) => void;
  onBackspace: () => void;
  onSend: () => void;
  canSend: boolean;
  isPeerConnected: boolean;
}

const ROW_1_NUMBERS = ['1', '2', '3', '4', '1/2', '=', '+', '-'];
const ROW_2_QWERTY_TOP = ['W', 'E', 'R', 'T', 'I', 'O', 'P'];
const ROW_3_QWERTY_HOME = ['A', 'S', 'D', 'F', 'G', 'H', 'K', 'L'];
const ROW_4_QWERTY_BOTTOM = ['C', 'V', 'B', 'N', 'M'];

export const OrderKeyboard: React.FC<OrderKeyboardProps> = ({
  onKey,
  onBackspace,
  onSend,
  canSend,
  isPeerConnected,
}) => {
  const keyClass =
    'flex min-h-[48px] sm:min-h-[54px] items-center justify-center rounded-xl border border-[#D8CEBC] bg-white font-mono text-base font-semibold text-[#1C1917] shadow-[0_2px_0_0_#D8CEBC] transition-transform active:translate-y-[1px] active:bg-[#F3EFE6] active:shadow-none select-none focus-visible:outline-2 focus-visible:outline-[#1E4068]';

  return (
    <div
      role="group"
      aria-label="Order shorthand keyboard"
      className="select-none rounded-2xl border border-[#E5DEC9] bg-[#F3EFE6] p-2.5 sm:p-3.5"
    >
      <div className="space-y-2">
        {/* Row 1: Numbers & Symbols */}
        <div className="grid grid-cols-8 gap-1.5 sm:gap-2">
          {ROW_1_NUMBERS.map((k) => (
            <button
              key={k}
              type="button"
              onClick={() => onKey(k)}
              className={`${keyClass} ${k === '1/2' ? 'text-xs sm:text-sm' : ''}`}
            >
              {k}
            </button>
          ))}
        </div>

        {/* Row 2: QWERTY Top Row */}
        <div className="grid grid-cols-7 gap-1.5 sm:gap-2">
          {ROW_2_QWERTY_TOP.map((k) => (
            <button
              key={k}
              type="button"
              onClick={() => onKey(k.toLowerCase())}
              className={keyClass}
            >
              {k}
            </button>
          ))}
        </div>

        {/* Row 3: QWERTY Home Row */}
        <div className="grid grid-cols-8 gap-1.5 sm:gap-2">
          {ROW_3_QWERTY_HOME.map((k) => (
            <button
              key={k}
              type="button"
              onClick={() => onKey(k.toLowerCase())}
              className={keyClass}
            >
              {k}
            </button>
          ))}
        </div>

        {/* Row 4: QWERTY Bottom Row + Backspace */}
        <div className="grid grid-cols-7 gap-1.5 sm:gap-2">
          {ROW_4_QWERTY_BOTTOM.map((k) => (
            <button
              key={k}
              type="button"
              onClick={() => onKey(k.toLowerCase())}
              className={keyClass}
            >
              {k}
            </button>
          ))}

          <button
            type="button"
            onClick={onBackspace}
            aria-label="Backspace"
            className="col-span-2 flex min-h-[48px] sm:min-h-[54px] items-center justify-center rounded-xl border border-[#D8CEBC] bg-[#E8E0D1] text-[#1C1917] shadow-[0_2px_0_0_#CFC3AE] transition-transform active:translate-y-[1px] active:shadow-none focus-visible:outline-2 focus-visible:outline-[#1E4068]"
          >
            <Delete className="h-5 w-5" />
          </button>
        </div>

        {/* Row 5: Spacebar & Send */}
        <div className="grid grid-cols-7 gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={() => onKey(' ')}
            className="col-span-5 flex min-h-[48px] sm:min-h-[54px] items-center justify-center rounded-xl border border-[#D8CEBC] bg-white font-sans text-xs font-semibold tracking-wider text-[#6B645C] shadow-[0_2px_0_0_#D8CEBC] transition-transform active:translate-y-[1px] active:bg-[#F3EFE6] active:shadow-none focus-visible:outline-2 focus-visible:outline-[#1E4068]"
          >
            SPACEBAR
          </button>

          <button
            type="button"
            disabled={!canSend}
            onClick={onSend}
            className="col-span-2 flex min-h-[48px] sm:min-h-[54px] items-center justify-center gap-1.5 rounded-xl bg-[#1E4068] px-2 text-xs font-semibold text-white shadow-[0_2px_0_0_#122742] transition-all hover:bg-[#173354] active:translate-y-[1px] active:shadow-none disabled:cursor-not-allowed disabled:opacity-40 whitespace-nowrap"
          >
            <Send className="h-4 w-4 shrink-0" />
            <span>{isPeerConnected ? 'SEND' : 'LOG'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
