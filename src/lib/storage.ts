import { DEFAULT_MENU_ENTRIES, getDefaultEmojiForName } from './menuParser';
import { DeviceProfile, MenuEntry, OrderTicket } from '../types/order';

const DB_NAME = 'paperdrop-orders-db';
const DB_VERSION = 1;
const ORDERS_STORE = 'orders';
const MENU_STORE = 'menu';
const META_STORE = 'meta';

const LS_ORDERS_KEY = 'paperdrop_orders_v1';
const LS_MENU_KEY = 'paperdrop_menu_v1';
const LS_PROFILE_KEY = 'paperdrop_order_profile_v1';

function createFallbackId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `pd-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

function guessDeviceName(): string {
  if (typeof navigator === 'undefined') return 'Counter Device';
  const ua = navigator.userAgent.toLowerCase();
  if (/iphone/.test(ua)) return 'iPhone';
  if (/ipad/.test(ua)) return 'iPad';
  if (/android/.test(ua)) return 'Android';
  if (/macintosh|mac os/.test(ua)) return 'Mac';
  if (/windows/.test(ua)) return 'Windows PC';
  return 'Counter Device';
}

function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(ORDERS_STORE)) {
        db.createObjectStore(ORDERS_STORE, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(MENU_STORE)) {
        db.createObjectStore(MENU_STORE, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(META_STORE)) {
        db.createObjectStore(META_STORE, { keyPath: 'key' });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('Failed to open IndexedDB'));
  });
}

export async function getAllOrders(): Promise<OrderTicket[]> {
  try {
    const db = await openDB();
    const list = await new Promise<OrderTicket[]>((resolve, reject) => {
      const tx = db.transaction(ORDERS_STORE, 'readonly');
      const req = tx.objectStore(ORDERS_STORE).getAll();
      req.onsuccess = () => resolve((req.result as OrderTicket[]) ?? []);
      req.onerror = () => reject(req.error);
    });
    return list.sort((a, b) => b.createdAt - a.createdAt);
  } catch {
    try {
      const raw = localStorage.getItem(LS_ORDERS_KEY);
      const parsed = raw ? (JSON.parse(raw) as OrderTicket[]) : [];
      return parsed.sort((a, b) => b.createdAt - a.createdAt);
    } catch {
      return [];
    }
  }
}

export async function saveOrderToStore(order: OrderTicket): Promise<void> {
  try {
    const db = await openDB();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(ORDERS_STORE, 'readwrite');
      tx.objectStore(ORDERS_STORE).put(order);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    try {
      const current = await getAllOrders();
      const idx = current.findIndex((o) => o.id === order.id);
      if (idx >= 0) current[idx] = order;
      else current.unshift(order);
      localStorage.setItem(LS_ORDERS_KEY, JSON.stringify(current));
    } catch {
      // Ignore
    }
  }
}

export async function deleteOrderFromStore(id: string): Promise<void> {
  try {
    const db = await openDB();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(ORDERS_STORE, 'readwrite');
      tx.objectStore(ORDERS_STORE).delete(id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    try {
      const current = await getAllOrders();
      localStorage.setItem(
        LS_ORDERS_KEY,
        JSON.stringify(current.filter((o) => o.id !== id))
      );
    } catch {
      // Ignore
    }
  }
}

export async function getMenuEntries(): Promise<MenuEntry[]> {
  try {
    const db = await openDB();
    const list = await new Promise<MenuEntry[]>((resolve, reject) => {
      const tx = db.transaction(MENU_STORE, 'readonly');
      const req = tx.objectStore(MENU_STORE).getAll();
      req.onsuccess = () => resolve((req.result as MenuEntry[]) ?? []);
      req.onerror = () => reject(req.error);
    });
    if (list.length > 0) {
      const hasOldDefaults =
        list.some((m) => m.id === 'drink-cap' && m.code === 'cap') &&
        list.some((m) => m.id === 'drink-lat' && m.code === 'lat') &&
        !list.some((m) => m.code.toLowerCase() === 'mg');
      if (hasOldDefaults) {
        await replaceMenuEntries(DEFAULT_MENU_ENTRIES);
        return DEFAULT_MENU_ENTRIES;
      }

      let current = list;
      let changed = false;

      const hasSyrup = current.some((m) => m.category === 'syrup');
      if (!hasSyrup) {
        const migrated = current.map((m) =>
          m.id === 'mod-v' || m.name.trim().toLowerCase() === 'vanilla'
            ? { ...m, category: 'syrup' as const }
            : m
        );
        if (!migrated.some((m) => m.name.trim().toLowerCase() === 'vanilla')) {
          migrated.push({
            id: 'syrup-v',
            code: 'v',
            name: 'Vanilla',
            category: 'syrup',
            createdAt: 15,
          });
        }
        if (!migrated.some((m) => m.name.trim().toLowerCase() === 'caramel')) {
          migrated.push({
            id: 'syrup-car',
            code: 'car',
            name: 'Caramel',
            category: 'syrup',
            createdAt: 18,
          });
        }
        if (!migrated.some((m) => m.name.trim().toLowerCase() === 'hazelnut')) {
          migrated.push({
            id: 'syrup-haz',
            code: 'haz',
            name: 'Hazelnut',
            category: 'syrup',
            createdAt: 19,
          });
        }
        current = migrated;
        changed = true;
      }

      const honeySeeded = await new Promise<boolean>((resolve) => {
        try {
          const tx = db.transaction(META_STORE, 'readonly');
          const req = tx.objectStore(META_STORE).get('honey_syrup_v1');
          req.onsuccess = () => resolve(Boolean(req.result?.value));
          req.onerror = () => resolve(false);
        } catch {
          resolve(false);
        }
      });

      if (!honeySeeded) {
        if (!current.some((m) => m.name.trim().toLowerCase() === 'honey')) {
          current = [
            ...current,
            {
              id: 'syrup-hon',
              code: 'hon',
              name: 'Honey',
              category: 'syrup',
              createdAt: 20,
            },
          ];
          changed = true;
        }
        try {
          await new Promise<void>((resolve) => {
            const tx = db.transaction(META_STORE, 'readwrite');
            tx.objectStore(META_STORE).put({ key: 'honey_syrup_v1', value: true });
            tx.oncomplete = () => resolve();
            tx.onerror = () => resolve();
          });
        } catch {
          // Ignore meta write error
        }
      }

      const emojisSeeded = await new Promise<boolean>((resolve) => {
        try {
          const tx = db.transaction(META_STORE, 'readonly');
          const req = tx.objectStore(META_STORE).get('emoji_defaults_v1');
          req.onsuccess = () => resolve(Boolean(req.result?.value));
          req.onerror = () => resolve(false);
        } catch {
          resolve(false);
        }
      });

      if (!emojisSeeded) {
        current = current.map((m) => {
          if ((m.category === 'syrup' || m.category === 'modifier') && m.emoji === undefined) {
            changed = true;
            return { ...m, emoji: getDefaultEmojiForName(m.name) };
          }
          return m;
        });
        try {
          await new Promise<void>((resolve) => {
            const tx = db.transaction(META_STORE, 'readwrite');
            tx.objectStore(META_STORE).put({ key: 'emoji_defaults_v1', value: true });
            tx.oncomplete = () => resolve();
            tx.onerror = () => resolve();
          });
        } catch {
          // Ignore meta write error
        }
      }

      const strongSeeded = true;
      if (!strongSeeded) {
        // Legacy Strong modifier removed from defaults
      }

      const piccoloMigrated = await new Promise<boolean>((resolve) => {
        try {
          const tx = db.transaction(META_STORE, 'readonly');
          const req = tx.objectStore(META_STORE).get('piccolo_as_size_v1');
          req.onsuccess = () => resolve(Boolean(req.result?.value));
          req.onerror = () => resolve(false);
        } catch {
          resolve(false);
        }
      });

      if (!piccoloMigrated) {
        const hasPiccolo = current.some(
          (m) => m.name.trim().toLowerCase() === 'piccolo'
        );
        if (hasPiccolo) {
          current = current.map((m) => {
            if (m.name.trim().toLowerCase() === 'piccolo' && m.category !== 'size') {
              changed = true;
              return {
                ...m,
                category: 'size',
                defaultMilk: undefined,
                recipe: undefined,
                createdAt: 3.5,
              };
            }
            return m;
          });
        } else {
          current = [
            ...current,
            {
              id: 'size-pic',
              code: 'p',
              name: 'Piccolo',
              category: 'size',
              createdAt: 3.5,
            },
          ];
          changed = true;
        }
        try {
          await new Promise<void>((resolve) => {
            const tx = db.transaction(META_STORE, 'readwrite');
            tx.objectStore(META_STORE).put({ key: 'piccolo_as_size_v1', value: true });
            tx.oncomplete = () => resolve();
            tx.onerror = () => resolve();
          });
        } catch {
          // Ignore meta write error
        }
      }

      const dashAndThreeQuarterSeeded = await new Promise<boolean>((resolve) => {
        try {
          const tx = db.transaction(META_STORE, 'readonly');
          const req = tx.objectStore(META_STORE).get('dash_34_modifiers_v1');
          req.onsuccess = () => resolve(Boolean(req.result?.value));
          req.onerror = () => resolve(false);
        } catch {
          resolve(false);
        }
      });

      if (!dashAndThreeQuarterSeeded) {
        if (!current.some((m) => m.name.trim().toLowerCase() === 'dash of milk')) {
          current = [
            ...current,
            {
              id: 'mod-dm',
              code: 'dm',
              name: 'Dash of Milk',
              category: 'modifier',
              emoji: '🥛',
              createdAt: 17.5,
            },
          ];
          changed = true;
        }
        if (!current.some((m) => m.name.trim().toLowerCase() === '3/4')) {
          current = [
            ...current,
            {
              id: 'mod-34',
              code: '3/4',
              name: '3/4',
              category: 'modifier',
              emoji: '🥃',
              createdAt: 17.8,
            },
          ];
          changed = true;
        }
        try {
          await new Promise<void>((resolve) => {
            const tx = db.transaction(META_STORE, 'readwrite');
            tx.objectStore(META_STORE).put({ key: 'dash_34_modifiers_v1', value: true });
            tx.oncomplete = () => resolve();
            tx.onerror = () => resolve();
          });
        } catch {
          // Ignore meta write error
        }
      }

      const strongRemoved = await new Promise<boolean>((resolve) => {
        try {
          const tx = db.transaction(META_STORE, 'readonly');
          const req = tx.objectStore(META_STORE).get('remove_strong_modifier_v1');
          req.onsuccess = () => resolve(Boolean(req.result?.value));
          req.onerror = () => resolve(false);
        } catch {
          resolve(false);
        }
      });

      if (!strongRemoved) {
        const filtered = current.filter(
          (m) =>
            m.id !== 'mod-str' &&
            !(m.category === 'modifier' && m.name.trim().toLowerCase() === 'strong')
        );
        if (filtered.length !== current.length) {
          current = filtered;
          changed = true;
        }
        try {
          await new Promise<void>((resolve) => {
            const tx = db.transaction(META_STORE, 'readwrite');
            tx.objectStore(META_STORE).put({ key: 'remove_strong_modifier_v1', value: true });
            tx.oncomplete = () => resolve();
            tx.onerror = () => resolve();
          });
        } catch {
          // Ignore meta write error
        }
      }

      if (changed) {
        await replaceMenuEntries(current);
      }

      return current.sort((a, b) => a.createdAt - b.createdAt);
    }
    await replaceMenuEntries(DEFAULT_MENU_ENTRIES);
    return DEFAULT_MENU_ENTRIES;
  } catch {
    try {
      const raw = localStorage.getItem(LS_MENU_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as MenuEntry[];
        if (parsed.length > 0) return parsed;
      }
      localStorage.setItem(LS_MENU_KEY, JSON.stringify(DEFAULT_MENU_ENTRIES));
      return DEFAULT_MENU_ENTRIES;
    } catch {
      return DEFAULT_MENU_ENTRIES;
    }
  }
}

export async function saveMenuEntry(entry: MenuEntry): Promise<void> {
  try {
    const db = await openDB();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(MENU_STORE, 'readwrite');
      tx.objectStore(MENU_STORE).put(entry);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    try {
      const current = await getMenuEntries();
      const idx = current.findIndex((m) => m.id === entry.id);
      if (idx >= 0) current[idx] = entry;
      else current.push(entry);
      localStorage.setItem(LS_MENU_KEY, JSON.stringify(current));
    } catch {
      // Ignore
    }
  }
}

export async function deleteMenuEntry(id: string): Promise<void> {
  try {
    const db = await openDB();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(MENU_STORE, 'readwrite');
      tx.objectStore(MENU_STORE).delete(id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    try {
      const current = await getMenuEntries();
      localStorage.setItem(
        LS_MENU_KEY,
        JSON.stringify(current.filter((m) => m.id !== id))
      );
    } catch {
      // Ignore
    }
  }
}

export async function replaceMenuEntries(entries: MenuEntry[]): Promise<void> {
  try {
    const db = await openDB();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(MENU_STORE, 'readwrite');
      const store = tx.objectStore(MENU_STORE);
      store.clear();
      for (const entry of entries) {
        store.put(entry);
      }
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    try {
      localStorage.setItem(LS_MENU_KEY, JSON.stringify(entries));
    } catch {
      // Ignore
    }
  }
}

export async function getDeviceProfile(): Promise<DeviceProfile> {
  const defaultProfile: DeviceProfile = {
    deviceId: createFallbackId(),
    deviceName: guessDeviceName(),
    preferredRole: 'order',
  };

  try {
    const db = await openDB();
    const existing = await new Promise<DeviceProfile | undefined>((resolve, reject) => {
      const tx = db.transaction(META_STORE, 'readonly');
      const req = tx.objectStore(META_STORE).get('profile');
      req.onsuccess = () => resolve(req.result?.value as DeviceProfile | undefined);
      req.onerror = () => reject(req.error);
    });
    if (existing?.deviceName) return existing;
    await saveDeviceProfile(defaultProfile);
    return defaultProfile;
  } catch {
    try {
      const raw = localStorage.getItem(LS_PROFILE_KEY);
      if (raw) return JSON.parse(raw) as DeviceProfile;
      localStorage.setItem(LS_PROFILE_KEY, JSON.stringify(defaultProfile));
      return defaultProfile;
    } catch {
      return defaultProfile;
    }
  }
}

export async function saveDeviceProfile(profile: DeviceProfile): Promise<void> {
  try {
    const db = await openDB();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(META_STORE, 'readwrite');
      tx.objectStore(META_STORE).put({ key: 'profile', value: profile });
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    try {
      localStorage.setItem(LS_PROFILE_KEY, JSON.stringify(profile));
    } catch {
      // Ignore
    }
  }
}

export function generateId(): string {
  return createFallbackId();
}
