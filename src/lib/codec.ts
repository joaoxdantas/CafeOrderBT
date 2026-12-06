import { deflateSync, inflateSync, strFromU8, strToU8 } from 'fflate';
import { OrderTicket } from '../types/order';

const OFFER_PREFIX = 'PD1O:';
const ANSWER_PREFIX = 'PD1A:';
const ORDER_PREFIX = 'PD1R:';

function toBase64Url(bytes: Uint8Array): string {
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64Url(str: string): Uint8Array {
  const padded = str.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((str.length + 3) % 4);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function compressObject(obj: unknown): string {
  const jsonBytes = strToU8(JSON.stringify(obj));
  const deflated = deflateSync(jsonBytes, { level: 9 });
  return toBase64Url(deflated);
}

function decompressObject<T>(encoded: string): T {
  const bytes = fromBase64Url(encoded.trim());
  const inflated = inflateSync(bytes);
  return JSON.parse(strFromU8(inflated)) as T;
}

export function encodeSignal(type: 'offer' | 'answer', sdp: string): string {
  const prefix = type === 'offer' ? OFFER_PREFIX : ANSWER_PREFIX;
  return prefix + compressObject({ s: sdp });
}

export function decodeSignal(raw: string): { type: 'offer' | 'answer'; sdp: string } {
  const trimmed = raw.trim();
  if (trimmed.startsWith(OFFER_PREFIX)) {
    const parsed = decompressObject<{ s: string }>(trimmed.slice(OFFER_PREFIX.length));
    if (!parsed?.s) throw new Error('Invalid offer code.');
    return { type: 'offer', sdp: parsed.s };
  }
  if (trimmed.startsWith(ANSWER_PREFIX)) {
    const parsed = decompressObject<{ s: string }>(trimmed.slice(ANSWER_PREFIX.length));
    if (!parsed?.s) throw new Error('Invalid reply code.');
    return { type: 'answer', sdp: parsed.s };
  }
  throw new Error('Unrecognized pairing QR code.');
}

interface CompactOrderPayload {
  n: number;
  cn?: string;
  r: string;
  t: string;
  p: string;
  sn: string;
}

export function encodeOrderForQR(order: OrderTicket): string {
  const compact: CompactOrderPayload = {
    n: order.orderNumber,
    cn: order.customerName || undefined,
    r: order.rawCode,
    t: order.decodedTitle,
    p: order.recipeNote,
    sn: order.senderName,
  };
  return ORDER_PREFIX + compressObject(compact);
}

export function decodeOrderFromQR(
  raw: string,
  createId: () => string
): OrderTicket {
  const trimmed = raw.trim();
  if (!trimmed.startsWith(ORDER_PREFIX)) {
    throw new Error('Not a Paperdrop order QR code.');
  }
  const parsed = decompressObject<CompactOrderPayload>(trimmed.slice(ORDER_PREFIX.length));
  const now = Date.now();
  return {
    id: createId(),
    orderNumber: parsed.n ?? 1,
    customerName: parsed.cn || undefined,
    rawCode: parsed.r ?? '',
    decodedTitle: parsed.t ?? parsed.r ?? 'Order',
    recipeNote: parsed.p ?? '',
    unknownTokens: [],
    direction: 'received',
    deliveryStatus: 'saved',
    prepStatus: 'queued',
    senderName: parsed.sn || 'Order Screen',
    createdAt: now,
    updatedAt: now,
  };
}
