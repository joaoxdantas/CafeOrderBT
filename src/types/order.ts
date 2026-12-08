export type ScreenRole = 'order' | 'prep' | 'menu';

export type MenuCategory = 'drink' | 'size' | 'milk' | 'syrup' | 'modifier';

export interface MenuEntry {
  id: string;
  code: string;
  name: string;
  category: MenuCategory;
  defaultMilk?: string;
  recipe?: string;
  emoji?: string;
  createdAt: number;
}

export type OrderDeliveryStatus = 'saved' | 'sending' | 'pending' | 'delivered';

export type OrderPrepStatus = 'queued' | 'ready';

export interface OrderParts {
  sizes: string[];
  milks: string[];
  drinks: string[];
  modifiers: string[];
  sweeteners: string[];
}

export type OrderInputMode = 'buttons' | 'keyboard';

export interface OrderBuilderDraft {
  selectedSizeId: string | null;
  milkState: { mode: 'auto' | 'custom' | 'none'; name: string };
  selectedDrinkId: string | null;
  selectedSugarKey: string | null;
  selectedSweetenerKey: string | null;
  selectedSyrupIds: string[];
  selectedModifierIds: string[];
  customerName: string;
  rawCode: string;
}

export interface OrderTicket {
  id: string;
  orderNumber: number;
  customerName?: string;
  rawCode: string;
  decodedTitle: string;
  recipeNote: string;
  parts?: OrderParts;
  unknownTokens: string[];
  direction: 'local' | 'sent' | 'received';
  deliveryStatus: OrderDeliveryStatus;
  prepStatus: OrderPrepStatus;
  senderName: string;
  createdAt: number;
  updatedAt: number;
}

export interface DeviceProfile {
  deviceId: string;
  deviceName: string;
  preferredRole: ScreenRole;
}

export type PeerStatus =
  | 'idle'
  | 'gathering'
  | 'awaiting-answer'
  | 'connecting'
  | 'connected'
  | 'disconnected'
  | 'error';

export type WirePacket =
  | { type: 'hello'; deviceName: string }
  | { type: 'order'; payload: OrderTicket }
  | { type: 'ack'; orderId: string }
  | { type: 'order-status'; orderId: string; prepStatus: OrderPrepStatus }
  | { type: 'menu-sync'; entries: MenuEntry[] }
  | { type: 'ping'; ts: number }
  | { type: 'pong'; ts: number };
