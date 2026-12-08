import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  ClipboardList,
  Keyboard,
  Link2,
  X,
} from 'lucide-react';
import { MenuDatabaseView } from './components/MenuDatabaseView';
import { OrderQRModal } from './components/OrderQRModal';
import { OrderScreenA } from './components/OrderScreenA';
import { PairingModal } from './components/PairingModal';
import { PrepScreenB } from './components/PrepScreenB';
import { PWAInstallButton } from './components/PWAInstallButton';
import { useOnlineStatus } from './hooks/useOnlineStatus';
import { decodeOrderShorthand, DEFAULT_MENU_ENTRIES } from './lib/menuParser';
import {
  deleteMenuEntry,
  deleteOrderFromStore,
  generateId,
  getAllOrders,
  getDeviceProfile,
  getMenuEntries,
  replaceMenuEntries,
  saveDeviceProfile,
  saveMenuEntry,
  saveOrderToStore,
} from './lib/storage';
import { usePeerLink } from './lib/webrtc';
import {
  DeviceProfile,
  MenuEntry,
  OrderBuilderDraft,
  OrderInputMode,
  OrderParts,
  OrderPrepStatus,
  OrderTicket,
  ScreenRole,
} from './types/order';

const LS_INPUT_MODE_KEY = 'paperdrop_order_input_mode_v1';

export const EMPTY_ORDER_DRAFT: OrderBuilderDraft = {
  selectedSizeId: null,
  milkState: { mode: 'auto', name: '' },
  selectedDrinkId: null,
  selectedSugarKey: null,
  selectedSweetenerKey: null,
  selectedSyrupIds: [],
  selectedModifierIds: [],
  customerName: '',
  rawCode: '',
};

function playOrderChime() {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;

    const playTone = (freq: number, start: number, duration: number) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.exponentialRampToValueAtTime(0.12, start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, start + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + duration);
    };

    playTone(1046.5, now, 0.16); // C6
    playTone(1318.5, now + 0.12, 0.24); // E6
  } catch {
    // Audio playback blocked silently
  }
}

export default function App() {
  const isOnline = useOnlineStatus();

  const [role, setRole] = useState<ScreenRole>('order');
  const [orders, setOrders] = useState<OrderTicket[]>([]);
  const [menuEntries, setMenuEntries] = useState<MenuEntry[]>(DEFAULT_MENU_ENTRIES);
  const [profile, setProfile] = useState<DeviceProfile>({
    deviceId: 'local',
    deviceName: 'Counter Device',
    preferredRole: 'order',
  });

  const [soundEnabled, setSoundEnabled] = useState(true);
  const [isPairingOpen, setIsPairingOpen] = useState(false);
  const [prefillMenuCode, setPrefillMenuCode] = useState('');
  const [orderDraft, setOrderDraft] = useState<OrderBuilderDraft>(EMPTY_ORDER_DRAFT);
  const [orderInputMode, setOrderInputMode] = useState<OrderInputMode>(() => {
    try {
      const saved = localStorage.getItem(LS_INPUT_MODE_KEY);
      return saved === 'keyboard' ? 'keyboard' : 'buttons';
    } catch {
      return 'buttons';
    }
  });

  const handleChangeOrderInputMode = (mode: OrderInputMode) => {
    setOrderInputMode(mode);
    try {
      localStorage.setItem(LS_INPUT_MODE_KEY, mode);
    } catch {
      // Ignore storage error
    }
  };
  const [orderQRState, setOrderQRState] = useState<{
    mode: 'share' | 'scan' | null;
    order: OrderTicket | null;
  }>({ mode: null, order: null });

  const [arrivalToast, setArrivalToast] = useState<{
    id: string;
    title: string;
    sender: string;
  } | null>(null);

  const soundRef = useRef(soundEnabled);
  soundRef.current = soundEnabled;

  useEffect(() => {
    let active = true;
    Promise.all([getAllOrders(), getMenuEntries(), getDeviceProfile()]).then(
      ([loadedOrders, loadedMenu, loadedProfile]) => {
        if (!active) return;
        setOrders(loadedOrders);
        setMenuEntries(loadedMenu);
        setProfile(loadedProfile);
        setRole(loadedProfile.preferredRole || 'order');
      }
    );
    return () => {
      active = false;
    };
  }, []);

  const handleReceiveOrder = useCallback((incoming: OrderTicket) => {
    const received: OrderTicket = {
      ...incoming,
      direction: 'received',
      deliveryStatus: 'saved',
      prepStatus: 'queued',
      updatedAt: Date.now(),
    };

    setOrders((prev) => {
      const exists = prev.some((o) => o.id === received.id);
      return exists
        ? prev.map((o) => (o.id === received.id ? received : o))
        : [received, ...prev];
    });
    void saveOrderToStore(received);

    if (soundRef.current) {
      playOrderChime();
    }

    setArrivalToast({
      id: received.id,
      title: received.decodedTitle,
      sender: received.senderName || 'Screen A',
    });
  }, []);

  const handleOrderAck = useCallback((orderId: string) => {
    setOrders((prev) =>
      prev.map((o) => {
        if (o.id !== orderId) return o;
        const updated: OrderTicket = { ...o, deliveryStatus: 'delivered' };
        void saveOrderToStore(updated);
        return updated;
      })
    );
  }, []);

  const handleOrderStatusUpdate = useCallback(
    (orderId: string, prepStatus: OrderPrepStatus) => {
      setOrders((prev) =>
        prev.map((o) => {
          if (o.id !== orderId) return o;
          const updated: OrderTicket = {
            ...o,
            prepStatus,
            updatedAt: Date.now(),
          };
          void saveOrderToStore(updated);
          return updated;
        })
      );
    },
    []
  );

  const handleReceiveMenuSync = useCallback((entries: MenuEntry[]) => {
    setMenuEntries(entries);
    void replaceMenuEntries(entries);
  }, []);

  const {
    peer,
    startHostPairing,
    joinWithOffer,
    completeHostPairing,
    disconnect,
    sendOrderToPeer,
    sendOrderStatus,
    sendMenuSync,
  } = usePeerLink({
    deviceName: profile.deviceName,
    onReceiveOrder: handleReceiveOrder,
    onOrderAck: handleOrderAck,
    onOrderStatusUpdate: handleOrderStatusUpdate,
    onReceiveMenuSync: handleReceiveMenuSync,
  });

  const handleSelectRole = (nextRole: ScreenRole) => {
    setRole(nextRole);
    const updated: DeviceProfile = { ...profile, preferredRole: nextRole };
    setProfile(updated);
    void saveDeviceProfile(updated);
  };

  const handleChangeDeviceName = (name: string) => {
    const updated: DeviceProfile = { ...profile, deviceName: name };
    setProfile(updated);
    void saveDeviceProfile(updated);
  };

  const nextOrderNumber = useMemo(() => {
    if (orders.length === 0) return 1;
    return Math.max(...orders.map((o) => o.orderNumber || 0)) + 1;
  }, [orders]);

  const handleSendOrder = useCallback(
    (
      rawCode: string,
      customerName?: string,
      structuredOrder?: {
        decodedTitle: string;
        recipeNote: string;
        parts: OrderParts;
      }
    ) => {
      const decoded = structuredOrder
        ? {
            decodedTitle: structuredOrder.decodedTitle,
            recipeNote: structuredOrder.recipeNote,
            parts: structuredOrder.parts,
            unknownTokens: [] as string[],
          }
        : decodeOrderShorthand(rawCode, menuEntries);
      const now = Date.now();
      const isConnected = peer.status === 'connected';

      const newOrder: OrderTicket = {
        id: generateId(),
        orderNumber: nextOrderNumber,
        customerName,
        rawCode,
        decodedTitle: decoded.decodedTitle || rawCode,
        recipeNote: decoded.recipeNote,
        parts: decoded.parts,
        unknownTokens: decoded.unknownTokens,
        direction: isConnected ? 'sent' : 'local',
        deliveryStatus: isConnected ? 'sending' : 'saved',
        prepStatus: 'queued',
        senderName: profile.deviceName || 'Screen A',
        createdAt: now,
        updatedAt: now,
      };

      if (isConnected) {
        const queued = sendOrderToPeer(newOrder);
        if (!queued) {
          newOrder.deliveryStatus = 'pending';
        }
      }

      setOrders((prev) => [newOrder, ...prev]);
      void saveOrderToStore(newOrder);
    },
    [menuEntries, nextOrderNumber, peer.status, profile.deviceName, sendOrderToPeer]
  );

  const handleMarkReady = (orderId: string) => {
    setOrders((prev) =>
      prev.map((o) => {
        if (o.id !== orderId) return o;
        const updated: OrderTicket = { ...o, prepStatus: 'ready', updatedAt: Date.now() };
        void saveOrderToStore(updated);
        return updated;
      })
    );
    sendOrderStatus(orderId, 'ready');
  };

  const handleReopenOrder = (orderId: string) => {
    setOrders((prev) =>
      prev.map((o) => {
        if (o.id !== orderId) return o;
        const updated: OrderTicket = { ...o, prepStatus: 'queued', updatedAt: Date.now() };
        void saveOrderToStore(updated);
        return updated;
      })
    );
    sendOrderStatus(orderId, 'queued');
  };

  const handleDeleteOrder = (orderId: string) => {
    setOrders((prev) => prev.filter((o) => o.id !== orderId));
    void deleteOrderFromStore(orderId);
  };

  const handleSaveMenuEntry = (entry: MenuEntry) => {
    setMenuEntries((prev) => {
      const exists = prev.some((m) => m.id === entry.id);
      return exists ? prev.map((m) => (m.id === entry.id ? entry : m)) : [...prev, entry];
    });
    void saveMenuEntry(entry);
  };

  const handleDeleteMenuEntry = (id: string) => {
    setMenuEntries((prev) => prev.filter((m) => m.id !== id));
    void deleteMenuEntry(id);
  };

  const handleResetMenuDefaults = () => {
    setMenuEntries(DEFAULT_MENU_ENTRIES);
    void replaceMenuEntries(DEFAULT_MENU_ENTRIES);
  };

  const handleImportQROrder = (order: OrderTicket) => {
    setOrders((prev) => [order, ...prev]);
    void saveOrderToStore(order);
    setRole('prep');
  };

  const isPeerConnected = peer.status === 'connected';
  const queuedCount = orders.filter((o) => o.prepStatus === 'queued').length;

  return (
    <div className="min-h-dvh bg-[#FBF9F5] text-[#1C1917] pb-20 md:pb-5">
      {/* Three-Zone Minimal Top Bar */}
      <header className="sticky top-0 z-30 border-b border-[#E5DEC9] bg-[#FBF9F5]/95 backdrop-blur-sm">
        <div className="mx-auto flex h-12 max-w-[1440px] items-center justify-between gap-6 px-3 sm:px-5 lg:px-6">
          <a
            href="#top"
            onClick={(e) => {
              e.preventDefault();
              handleSelectRole('order');
            }}
            className="font-display text-lg font-semibold tracking-tight text-[#1C1917] whitespace-nowrap shrink-0"
          >
            Paperdrop
          </a>

          <nav
            aria-label="Screen selector"
            className="hidden items-center gap-6 text-sm sm:text-[15px] font-medium md:flex"
          >
            <button
              type="button"
              onClick={() => handleSelectRole('order')}
              className={`py-1 transition-colors whitespace-nowrap shrink-0 ${
                role === 'order'
                  ? 'border-b-2 border-[#1E4068] font-semibold text-[#1C1917]'
                  : 'text-[#6B645C] hover:text-[#1C1917]'
              }`}
            >
              Screen A · Order
            </button>
            <button
              type="button"
              onClick={() => handleSelectRole('prep')}
              className={`py-1 transition-colors whitespace-nowrap shrink-0 tabular-nums ${
                role === 'prep'
                  ? 'border-b-2 border-[#1E4068] font-semibold text-[#1C1917]'
                  : 'text-[#6B645C] hover:text-[#1C1917]'
              }`}
            >
              Screen B · Prep{queuedCount > 0 ? ` (${queuedCount})` : ''}
            </button>
            <button
              type="button"
              onClick={() => handleSelectRole('menu')}
              className={`py-1 transition-colors whitespace-nowrap shrink-0 ${
                role === 'menu'
                  ? 'border-b-2 border-[#1E4068] font-semibold text-[#1C1917]'
                  : 'text-[#6B645C] hover:text-[#1C1917]'
              }`}
            >
              Menu DB
            </button>
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setIsPairingOpen(true)}
              className={`inline-flex min-h-[40px] items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                isPeerConnected
                  ? 'border border-[#2A6243]/35 bg-[#2A6243]/10 text-[#2A6243] hover:bg-[#2A6243]/15'
                  : 'bg-[#1E4068] text-white hover:bg-[#173354]'
              }`}
            >
              {isPeerConnected ? (
                <>
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  <span className="max-w-[130px] truncate">
                    Paired · {peer.peerName || 'Screen'}
                  </span>
                </>
              ) : (
                <>
                  <Link2 className="h-3.5 w-3.5" />
                  <span>Pair</span>
                </>
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Incoming Order Arrival Toast */}
      {arrivalToast && (
        <div className="fixed right-4 top-16 z-40 w-[calc(100%-2rem)] max-w-sm rounded-2xl border border-[#1E4068] bg-white p-3.5 shadow-lg">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold text-[#1E4068]">
                New order from {arrivalToast.sender}
              </p>
              <p className="mt-0.5 truncate text-sm font-semibold text-[#1C1917]">
                {arrivalToast.title}
              </p>
            </div>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => {
                  handleSelectRole('prep');
                  setArrivalToast(null);
                }}
                className="rounded-lg bg-[#F3EFE6] px-2.5 py-1 text-xs font-semibold text-[#1C1917] hover:bg-[#E5DEC9]"
              >
                Open Prep
              </button>
              <button
                type="button"
                onClick={() => setArrivalToast(null)}
                aria-label="Dismiss alert"
                className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-[#6B645C] hover:bg-[#F3EFE6]"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main Content */}
      <main id="top" className="mx-auto max-w-[1440px] px-3 pt-2.5 sm:px-5 sm:pt-3.5 lg:px-6">
        {role === 'order' && (
          <OrderScreenA
            menuEntries={menuEntries}
            recentOrders={orders.filter((o) => o.direction !== 'received')}
            draft={orderDraft}
            onChangeDraft={setOrderDraft}
            inputMode={orderInputMode}
            onChangeInputMode={handleChangeOrderInputMode}
            isPeerConnected={isPeerConnected}
            peerName={peer.peerName}
            onSendOrder={handleSendOrder}
            onShareOrderQR={(order) => setOrderQRState({ mode: 'share', order })}
            onOpenPairing={() => setIsPairingOpen(true)}
            onAddUnknownCode={(code) => {
              setPrefillMenuCode(code);
              handleSelectRole('menu');
            }}
          />
        )}

        {role === 'prep' && (
          <PrepScreenB
            orders={orders}
            menuEntries={menuEntries}
            isPeerConnected={isPeerConnected}
            peerName={peer.peerName}
            soundEnabled={soundEnabled}
            onToggleSound={() => setSoundEnabled((prev) => !prev)}
            onMarkReady={handleMarkReady}
            onReopenOrder={handleReopenOrder}
            onDeleteOrder={handleDeleteOrder}
            onScanOrderQR={() => setOrderQRState({ mode: 'scan', order: null })}
            onOpenPairing={() => setIsPairingOpen(true)}
          />
        )}

        {role === 'menu' && (
          <MenuDatabaseView
            entries={menuEntries}
            prefillCode={prefillMenuCode}
            onClearPrefill={() => setPrefillMenuCode('')}
            isPeerConnected={isPeerConnected}
            onSaveEntry={handleSaveMenuEntry}
            onDeleteEntry={handleDeleteMenuEntry}
            onResetDefaults={handleResetMenuDefaults}
            onSyncMenuToPeer={() => sendMenuSync(menuEntries)}
          />
        )}

        {/* Quiet Offline & Install Footer */}
        <footer className="mx-auto mt-5 flex max-w-5xl flex-wrap items-center justify-between gap-3 border-t border-[#E5DEC9] pt-3 text-xs text-[#6B645C]">
          <span>
            {isOnline
              ? 'Offline cache ready · Closed Wi-Fi supported'
              : 'Offline mode active · Running locally'}
          </span>
          <PWAInstallButton />
        </footer>
      </main>

      {/* Mobile Bottom Navigation */}
      <nav
        aria-label="Mobile screens"
        className="fixed bottom-0 left-0 right-0 z-30 border-t border-[#E5DEC9] bg-[#FBF9F5]/95 backdrop-blur-md pb-safe md:hidden"
      >
        <div className="grid h-14 grid-cols-3 items-center">
          <button
            type="button"
            onClick={() => handleSelectRole('order')}
            className={`flex h-full flex-col items-center justify-center gap-0.5 text-[11px] font-semibold ${
              role === 'order' ? 'text-[#1E4068]' : 'text-[#6B645C]'
            }`}
          >
            <Keyboard className="h-5 w-5" />
            <span>Screen A</span>
          </button>

          <button
            type="button"
            onClick={() => handleSelectRole('prep')}
            className={`flex h-full flex-col items-center justify-center gap-0.5 text-[11px] font-semibold tabular-nums ${
              role === 'prep' ? 'text-[#1E4068]' : 'text-[#6B645C]'
            }`}
          >
            <ClipboardList className="h-5 w-5" />
            <span>Screen B{queuedCount > 0 ? ` (${queuedCount})` : ''}</span>
          </button>

          <button
            type="button"
            onClick={() => handleSelectRole('menu')}
            className={`flex h-full flex-col items-center justify-center gap-0.5 text-[11px] font-semibold ${
              role === 'menu' ? 'text-[#1E4068]' : 'text-[#6B645C]'
            }`}
          >
            <BookOpen className="h-5 w-5" />
            <span>Menu DB</span>
          </button>
        </div>
      </nav>

      <PairingModal
        isOpen={isPairingOpen}
        onClose={() => setIsPairingOpen(false)}
        peer={peer}
        deviceName={profile.deviceName}
        onChangeDeviceName={handleChangeDeviceName}
        onStartHost={startHostPairing}
        onJoinWithOffer={joinWithOffer}
        onCompleteHost={completeHostPairing}
        onDisconnect={disconnect}
      />

      <OrderQRModal
        mode={orderQRState.mode}
        order={orderQRState.order}
        onClose={() => setOrderQRState({ mode: null, order: null })}
        onImportOrder={handleImportQROrder}
      />
    </div>
  );
}
