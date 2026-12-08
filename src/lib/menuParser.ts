import { MenuEntry, OrderParts } from '../types/order';

export const ALLOWED_KEYBOARD_CHARS = new Set([
  's', 'm', 'l', 'd', 'c', 'a', 'f', 'g', 'o', 'r', 'v',
  'h', 't', 'n', 'k', 'e', 'w', 'p', 'i', 'b',
  '1', '2', '3', '4', '=', '+', '-', ' ', '/',
]);

export function getDefaultEmojiForName(label: string): string {
  const lower = label.trim().toLowerCase();
  if (lower.includes('extra shot') || lower.includes('strong')) return '⚡';
  if (lower.includes('iced')) return '🧊';
  if (lower.includes('extra hot')) return '🔥';
  if (lower.includes('warm')) return '🌡️';
  if (lower.includes('decaf')) return '🌙';
  if (lower.includes('ristretto')) return '💧';
  if (lower.includes('half') || lower.includes('less')) return '📉';
  if (lower.includes('dash') && lower.includes('milk')) return '🥛';
  if (lower.includes('3/4')) return '🥃';
  if (lower.includes('honey')) return '🍯';
  if (lower.includes('vanilla')) return '🌼';
  if (lower.includes('caramel')) return '🍮';
  if (lower.includes('hazelnut')) return '🌰';
  if (lower.includes('sugar')) return '🥄';
  if (lower.includes('equal') || lower.includes('sweetener')) return '🔹';
  return '➕';
}

export const DEFAULT_MENU_ENTRIES: MenuEntry[] = [
  // Sizes
  { id: 'size-s', code: 's', name: 'Small', category: 'size', createdAt: 1 },
  { id: 'size-m', code: 'm', name: 'Medium', category: 'size', createdAt: 2 },
  { id: 'size-l', code: 'l', name: 'Large', category: 'size', createdAt: 3 },
  { id: 'size-pic', code: 'p', name: 'Piccolo', category: 'size', createdAt: 3.5 },

  // Milks
  { id: 'milk-f', code: 'f', name: 'Full Cream', category: 'milk', createdAt: 4 },
  { id: 'milk-a', code: 'a', name: 'Almond', category: 'milk', createdAt: 5 },
  { id: 'milk-o', code: 'o', name: 'Oat', category: 'milk', createdAt: 6 },
  { id: 'milk-sk', code: 'sk', name: 'Skim', category: 'milk', createdAt: 8 },
  { id: 'milk-lf', code: 'lf', name: 'Lactose-Free', category: 'milk', createdAt: 9 },
  { id: 'milk-so', code: 'so', name: 'Soy', category: 'milk', createdAt: 10 },

  // Syrups
  { id: 'syrup-v', code: 'v', name: 'Vanilla', category: 'syrup', emoji: '🌼', createdAt: 15 },
  { id: 'syrup-car', code: 'car', name: 'Caramel', category: 'syrup', emoji: '🍮', createdAt: 18 },
  { id: 'syrup-haz', code: 'haz', name: 'Hazelnut', category: 'syrup', emoji: '🌰', createdAt: 19 },
  { id: 'syrup-hon', code: 'hon', name: 'Honey', category: 'syrup', emoji: '🍯', createdAt: 20 },

  // Modifiers
  { id: 'mod-d', code: 'd', name: 'Decaf', category: 'modifier', emoji: '🌙', createdAt: 11 },
  { id: 'mod-e', code: 'e', name: 'Extra Shot', category: 'modifier', emoji: '⚡', createdAt: 12 },
  { id: 'mod-str', code: 'sg', name: 'Strong', category: 'modifier', emoji: '⚡', createdAt: 12.5 },
  { id: 'mod-i', code: 'i', name: 'Iced', category: 'modifier', emoji: '🧊', createdAt: 13 },
  { id: 'mod-h', code: 'h', name: 'Extra Hot', category: 'modifier', emoji: '🔥', createdAt: 14 },
  { id: 'mod-r', code: 'r', name: 'Ristretto', category: 'modifier', emoji: '💧', createdAt: 16 },
  { id: 'mod-w', code: 'w', name: 'Warm', category: 'modifier', emoji: '🌡️', createdAt: 17 },
  { id: 'mod-dm', code: 'dm', name: 'Dash of Milk', category: 'modifier', emoji: '🥛', createdAt: 17.5 },
  { id: 'mod-34', code: '3/4', name: '3/4', category: 'modifier', emoji: '🥃', createdAt: 17.8 },

  // Drinks / Recipes (all codes strictly use the keyboard alphabet)
  {
    id: 'drink-cap',
    code: 'c',
    name: 'Cappuccino',
    category: 'drink',
    defaultMilk: 'Full Cream',
    recipe: 'Espresso shot, steamed textured milk, chocolate dust',
    createdAt: 20,
  },
  {
    id: 'drink-ch',
    code: 'ch',
    name: 'Chai',
    category: 'drink',
    defaultMilk: 'Full Cream',
    recipe: 'Chai base, steamed milk, cinnamon dust',
    createdAt: 21,
  },
  {
    id: 'drink-lat',
    code: 'l',
    name: 'Latte',
    category: 'drink',
    defaultMilk: 'Full Cream',
    recipe: 'Espresso shot, silky steamed milk, light foam',
    createdAt: 22,
  },
  {
    id: 'drink-fw',
    code: 'fw',
    name: 'Flat White',
    category: 'drink',
    defaultMilk: 'Full Cream',
    recipe: 'Espresso shot, microfoam milk',
    createdAt: 23,
  },
  {
    id: 'drink-es',
    code: 'e',
    name: 'Espresso',
    category: 'drink',
    defaultMilk: '',
    recipe: 'Single/double espresso extraction',
    createdAt: 24,
  },
  {
    id: 'drink-lb',
    code: 'lb',
    name: 'Long Black',
    category: 'drink',
    defaultMilk: '',
    recipe: 'Hot water topped with espresso shot',
    createdAt: 25,
  },
  {
    id: 'drink-mac',
    code: 'mac',
    name: 'Macchiato',
    category: 'drink',
    defaultMilk: '',
    recipe: 'Espresso stained with a dash of textured milk',
    createdAt: 27,
  },
  {
    id: 'drink-moc',
    code: 'mo',
    name: 'Mocha',
    category: 'drink',
    defaultMilk: 'Full Cream',
    recipe: 'Espresso, cocoa blend, steamed milk',
    createdAt: 28,
  },
  {
    id: 'drink-hc',
    code: 'hc',
    name: 'Hot Chocolate',
    category: 'drink',
    defaultMilk: 'Full Cream',
    recipe: 'Cocoa blend with steamed milk',
    createdAt: 29,
  },
  {
    id: 'drink-mat',
    code: 'mat',
    name: 'Matcha',
    category: 'drink',
    defaultMilk: 'Full Cream',
    recipe: 'Whisked matcha with steamed milk',
    createdAt: 30,
  },
  {
    id: 'drink-t',
    code: 't',
    name: 'Tea',
    category: 'drink',
    defaultMilk: '',
    recipe: 'Steeped tea',
    createdAt: 31,
  },
  {
    id: '3f5b18f3-5e50-4125-85c5-db864efca53d',
    code: 'mg',
    name: 'Magic',
    category: 'drink',
    defaultMilk: 'Full Cream',
    recipe: 'Ristretto',
    createdAt: 1796505200573,
  },
];

export interface DecodedOrderResult {
  decodedTitle: string;
  recipeNote: string;
  unknownTokens: string[];
  matchedDrink?: MenuEntry;
  parts: OrderParts;
}

type ParsedPart =
  | { kind: 'size'; label: string }
  | { kind: 'milk'; label: string }
  | { kind: 'modifier'; label: string }
  | { kind: 'drink'; entry: MenuEntry }
  | { kind: 'sweetener'; label: string }
  | { kind: 'unknown'; text: string };

interface CandidatePath {
  parts: ParsedPart[];
  score: number;
  sizeCount: number;
  milkCount: number;
  drinkCount: number;
  unknownChars: number;
}

function matchFixedSymbolToken(
  str: string,
  index: number
): { len: number; part: ParsedPart } | null {
  const rest = str.slice(index);

  // "1/2=" -> 1/2 equals (sweetener)
  if (rest.startsWith('1/2=')) {
    return { len: 4, part: { kind: 'sweetener', label: '1/2 equals (sweetener)' } };
  }
  // "2=" -> 2 equals (sweetener)
  const eqNum = rest.match(/^([1-4])=/);
  if (eqNum) {
    const qty = eqNum[1];
    return {
      len: 2,
      part: {
        kind: 'sweetener',
        label: qty === '1' ? '1 equal (sweetener)' : `${qty} equals (sweetener)`,
      },
    };
  }
  // "=" standalone -> 1 equal (sweetener)
  if (rest.startsWith('=')) {
    return { len: 1, part: { kind: 'sweetener', label: '1 equal (sweetener)' } };
  }
  // "1/2" -> 1/2 sugar
  if (rest.startsWith('1/2')) {
    return { len: 3, part: { kind: 'sweetener', label: '1/2 sugar' } };
  }
  // "1".."4" -> N sugar(s)
  const numMatch = rest.match(/^([1-4])/);
  if (numMatch) {
    const qty = numMatch[1];
    return {
      len: 1,
      part: {
        kind: 'sweetener',
        label: qty === '1' ? '1 sugar' : `${qty} sugars`,
      },
    };
  }
  // "+" -> Extra Shot
  if (rest.startsWith('+')) {
    return { len: 1, part: { kind: 'modifier', label: 'Extra Shot' } };
  }
  // "-" -> Half Strength / Less
  if (rest.startsWith('-')) {
    return { len: 1, part: { kind: 'modifier', label: 'Half / Less' } };
  }

  return null;
}

function segmentChunk(
  chunk: string,
  menuEntries: MenuEntry[],
  allowLeadingSizeBonus: boolean,
  initialHasDrink: boolean
): ParsedPart[] {
  const n = chunk.length;
  if (n === 0) return [];

  // Build top-down DP table keyed by position and prefix flags
  const memo = new Map<string, CandidatePath>();

  const solve = (
    pos: number,
    hasSize: boolean,
    hasMilk: boolean,
    hasDrink: boolean
  ): CandidatePath => {
    if (pos === n) {
      return {
        parts: [],
        score: 0,
        sizeCount: 0,
        milkCount: 0,
        drinkCount: 0,
        unknownChars: 0,
      };
    }

    const key = `${pos}|${hasSize ? 1 : 0}|${hasMilk ? 1 : 0}|${hasDrink ? 1 : 0}`;
    const cached = memo.get(key);
    if (cached) return cached;

    let best: CandidatePath | null = null;

    const consider = (len: number, part: ParsedPart, rawScore: number) => {
      let score = rawScore;
      if (part.kind === 'size' && hasSize) score -= 55;
      if (part.kind === 'milk' && hasMilk) score -= 30;
      if (part.kind === 'drink' && hasDrink) score -= 60;

      const tail = solve(
        pos + len,
        hasSize || part.kind === 'size',
        hasMilk || part.kind === 'milk',
        hasDrink || part.kind === 'drink'
      );

      const candidate: CandidatePath = {
        parts: [part, ...tail.parts],
        score: score + tail.score,
        sizeCount: tail.sizeCount + (part.kind === 'size' ? 1 : 0),
        milkCount: tail.milkCount + (part.kind === 'milk' ? 1 : 0),
        drinkCount: tail.drinkCount + (part.kind === 'drink' ? 1 : 0),
        unknownChars: tail.unknownChars + (part.kind === 'unknown' ? len : 0),
      };

      if (
        !best ||
        candidate.unknownChars < best.unknownChars ||
        (candidate.unknownChars === best.unknownChars && candidate.score > best.score)
      ) {
        best = candidate;
      }
    };

    // 1. Try fixed numbers/symbols (=, +, -, 1..4, 1/2)
    const sym = matchFixedSymbolToken(chunk, pos);
    if (sym) {
      consider(sym.len, sym.part, 35);
    }

    // 2. Try matching any MenuEntry code at pos
    for (const entry of menuEntries) {
      const code = entry.code.trim().toLowerCase();
      if (!code) continue;
      if (chunk.startsWith(code, pos)) {
        const lenBonus = code.length * code.length * 18 - 35;
        if (entry.category === 'drink') {
          consider(code.length, { kind: 'drink', entry }, 60 + lenBonus);
        } else if (entry.category === 'size') {
          const posBonus = allowLeadingSizeBonus && pos === 0 ? 80 : 15;
          consider(code.length, { kind: 'size', label: entry.name }, posBonus + lenBonus);
        } else if (entry.category === 'milk') {
          consider(code.length, { kind: 'milk', label: entry.name }, 28 + lenBonus);
        } else {
          consider(code.length, { kind: 'modifier', label: entry.name }, 22 + lenBonus);
        }
      }
    }

    // 3. Fallback: consume 1 character as unknown if nothing else forms a complete match
    consider(1, { kind: 'unknown', text: chunk[pos] }, -100);

    memo.set(key, best!);
    return best!;
  };

  const result = solve(0, false, false, initialHasDrink).parts;

  // Merge adjacent unknown characters into a single token (e.g. ['x','y','z'] -> 'xyz')
  const merged: ParsedPart[] = [];
  for (const part of result) {
    const last = merged[merged.length - 1];
    if (part.kind === 'unknown' && last?.kind === 'unknown') {
      last.text += part.text;
    } else {
      merged.push({ ...part });
    }
  }
  return merged;
}

export function decodeOrderShorthand(
  rawInput: string,
  menuEntries: MenuEntry[]
): DecodedOrderResult {
  const normalized = rawInput.trim().toLowerCase().replace(/\s+/g, ' ');
  if (!normalized) {
    return {
      decodedTitle: '',
      recipeNote: '',
      unknownTokens: [],
      parts: {
        sizes: [],
        milks: [],
        drinks: [],
        modifiers: [],
        sweeteners: [],
      },
    };
  }

  // Merge spaced numeric + "=" like "2 =" into "2="
  const rawChunks = normalized.split(' ');
  const chunks: string[] = [];
  for (let i = 0; i < rawChunks.length; i++) {
    const curr = rawChunks[i];
    const next = rawChunks[i + 1];
    if (/^(1\/2|[1-4])$/.test(curr) && next === '=') {
      chunks.push(`${curr}=`);
      i += 1;
    } else {
      chunks.push(curr);
    }
  }

  const allParts: ParsedPart[] = [];
  let hasDrinkSoFar = false;
  chunks.forEach((chunk, idx) => {
    const parts = segmentChunk(chunk, menuEntries, idx === 0, hasDrinkSoFar);
    if (parts.some((p) => p.kind === 'drink')) {
      hasDrinkSoFar = true;
    }
    allParts.push(...parts);
  });

  const sizes: string[] = [];
  const modifiers: string[] = [];
  const milks: string[] = [];
  const drinks: MenuEntry[] = [];
  const sweeteners: string[] = [];
  const unknownTokens: string[] = [];

  for (const part of allParts) {
    if (part.kind === 'size') sizes.push(part.label);
    else if (part.kind === 'milk') milks.push(part.label);
    else if (part.kind === 'modifier') modifiers.push(part.label);
    else if (part.kind === 'drink') drinks.push(part.entry);
    else if (part.kind === 'sweetener') sweeteners.push(part.label);
    else if (part.kind === 'unknown') unknownTokens.push(part.text);
  }

  // Any size selected without an explicit drink defaults to Latte (Full Cream via defaultMilk)
  if (drinks.length === 0 && sizes.length > 0) {
    const latteEntry = menuEntries.find(
      (e) => e.category === 'drink' && e.name.trim().toLowerCase() === 'latte'
    );
    if (latteEntry) {
      drinks.push(latteEntry);
    }
  }

  const primaryDrink = drinks[0];

  // Auto-apply defaultMilk (e.g. Full Cream for Chai/Cappuccino/Latte) when no milk token was entered
  if (milks.length === 0 && primaryDrink?.defaultMilk) {
    milks.push(primaryDrink.defaultMilk);
  }

  const orderedParts = [
    ...sizes,
    ...milks,
    ...drinks.map((d) => d.name),
    ...modifiers,
    ...sweeteners,
  ];

  if (unknownTokens.length > 0 && orderedParts.length > 0) {
    orderedParts.push(unknownTokens.map((t) => `[${t}]`).join(' '));
  } else if (unknownTokens.length > 0) {
    orderedParts.push(unknownTokens.join(' '));
  }

  const drinkNames = drinks.map((d) => d.name);

  return {
    decodedTitle: orderedParts.join(' '),
    recipeNote: drinks
      .map((d) => d.recipe)
      .filter(Boolean)
      .join(' · '),
    unknownTokens,
    matchedDrink: primaryDrink,
    parts: {
      sizes,
      milks,
      drinks: drinkNames,
      modifiers,
      sweeteners,
    },
  };
}
