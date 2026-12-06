import React, { useEffect, useState } from 'react';
import { CheckCircle2, Link2Off, ScanLine, X } from 'lucide-react';
import { PeerLinkState } from '../lib/webrtc';
import { QRCodeDisplay } from './QRCodeDisplay';
import { QRScanner } from './QRScanner';

interface PairingModalProps {
  isOpen: boolean;
  onClose: () => void;
  peer: PeerLinkState;
  deviceName: string;
  onChangeDeviceName: (name: string) => void;
  onStartHost: () => Promise<void>;
  onJoinWithOffer: (offerCode: string) => Promise<void>;
  onCompleteHost: (answerCode: string) => Promise<void>;
  onDisconnect: () => void;
}

export const PairingModal: React.FC<PairingModalProps> = ({
  isOpen,
  onClose,
  peer,
  deviceName,
  onChangeDeviceName,
  onStartHost,
  onJoinWithOffer,
  onCompleteHost,
  onDisconnect,
}) => {
  const [mode, setMode] = useState<'show' | 'scan'>('show');
  const [showHostScanner, setShowHostScanner] = useState(false);

  // Auto-generate offer QR when opening in "Show QR" mode so pairing is 1 tap faster
  useEffect(() => {
    if (isOpen && mode === 'show' && peer.status === 'idle') {
      void onStartHost();
    }
  }, [isOpen, mode, peer.status, onStartHost]);

  if (!isOpen) return null;

  const isConnected = peer.status === 'connected';
  const isGathering = peer.status === 'gathering';

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-[#1C1917]/50 p-0 backdrop-blur-xs sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pairing-modal-title"
    >
      <div className="max-h-[92dvh] w-full max-w-md overflow-y-auto rounded-t-3xl border border-[#E5DEC9] bg-[#FBF9F5] p-5 shadow-xl sm:rounded-2xl sm:p-6">
        <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-[#D8CEBC] sm:hidden" />

        <div className="flex items-start justify-between gap-4 border-b border-[#E5DEC9] pb-3.5">
          <div>
            <h2
              id="pairing-modal-title"
              className="font-display text-xl font-semibold text-[#1C1917]"
            >
              Link Order &amp; Prep Screens
            </h2>
            <p className="mt-0.5 text-xs text-[#6B645C]">
              Direct closed-Wi-Fi connection. No internet needed.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close pairing"
            className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-[#E5DEC9] bg-white text-[#6B645C] hover:bg-[#F3EFE6]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-4">
          <label htmlFor="station-name-input" className="block text-xs font-medium text-[#6B645C]">
            Station label
          </label>
          <input
            id="station-name-input"
            type="text"
            maxLength={28}
            value={deviceName}
            onChange={(e) => onChangeDeviceName(e.target.value)}
            placeholder="e.g. Counter Phone"
            className="mt-1 min-h-[42px] w-full rounded-xl border border-[#E5DEC9] bg-white px-3.5 py-2 text-sm text-[#1C1917] focus:border-[#1E4068] focus:outline-none"
          />
        </div>

        {peer.errorMessage && (
          <div className="mt-3 rounded-xl border border-[#C25E4A]/30 bg-[#FDF3F1] p-3 text-xs text-[#8C3322]">
            {peer.errorMessage}
          </div>
        )}

        {isConnected ? (
          <div className="mt-4 rounded-2xl border border-[#2A6243]/30 bg-white p-5">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#2A6243]/10 text-[#2A6243]">
                <CheckCircle2 className="h-5 w-5" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-[#1C1917]">
                  Linked with {peer.peerName || 'Paired Screen'}
                </p>
                <p className="font-mono text-xs text-[#6B645C] tabular-nums">
                  Ready on closed Wi-Fi{peer.rttMs !== null ? ` · ${peer.rttMs} ms` : ''}
                </p>
              </div>
            </div>

            <div className="mt-4 flex items-center gap-2.5">
              <button
                type="button"
                onClick={onClose}
                className="min-h-[44px] flex-1 rounded-xl bg-[#1E4068] px-4 py-2 text-sm font-semibold text-white hover:bg-[#173354]"
              >
                Done
              </button>
              <button
                type="button"
                onClick={onDisconnect}
                className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-[#E5DEC9] bg-[#F3EFE6] px-4 py-2 text-xs font-semibold text-[#1C1917] hover:bg-[#E5DEC9]"
              >
                <Link2Off className="h-4 w-4" />
                <span>Unlink</span>
              </button>
            </div>
          </div>
        ) : (
          <>
            <div className="mt-4 grid grid-cols-2 gap-1 rounded-xl bg-[#F3EFE6] p-1">
              <button
                type="button"
                onClick={() => {
                  setMode('show');
                  setShowHostScanner(false);
                  if (peer.role !== 'host' || !peer.localCode) {
                    void onStartHost();
                  }
                }}
                className={`min-h-[42px] rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                  mode === 'show'
                    ? 'bg-white text-[#1C1917] shadow-xs'
                    : 'text-[#6B645C] hover:text-[#1C1917]'
                }`}
              >
                Device 1 · Show QR
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('scan');
                  setShowHostScanner(false);
                }}
                className={`min-h-[42px] rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                  mode === 'scan'
                    ? 'bg-white text-[#1C1917] shadow-xs'
                    : 'text-[#6B645C] hover:text-[#1C1917]'
                }`}
              >
                Device 2 · Scan QR
              </button>
            </div>

            {mode === 'show' ? (
              <div className="mt-4 rounded-2xl border border-[#E5DEC9] bg-white p-4">
                {isGathering ? (
                  <div className="py-10 text-center text-xs text-[#6B645C]">
                    Preparing closed-Wi-Fi QR...
                  </div>
                ) : !showHostScanner && peer.role === 'host' && peer.localCode ? (
                  <div className="space-y-4">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-[#1C1917]">
                        1. Scan this on Device 2
                      </span>
                      <button
                        type="button"
                        onClick={() => void onStartHost()}
                        className="font-medium text-[#1E4068] underline underline-offset-2"
                      >
                        Refresh
                      </button>
                    </div>
                    <QRCodeDisplay value={peer.localCode} size={220} />
                    <button
                      type="button"
                      onClick={() => setShowHostScanner(true)}
                      className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-[#1E4068] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#173354]"
                    >
                      <ScanLine className="h-4 w-4" />
                      <span>2. Scan Reply QR Back</span>
                    </button>
                  </div>
                ) : showHostScanner ? (
                  <div className="space-y-3">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-[#1C1917]">
                        Scan Reply QR from Device 2
                      </span>
                      <button
                        type="button"
                        onClick={() => setShowHostScanner(false)}
                        className="font-medium text-[#1E4068] underline underline-offset-2"
                      >
                        Back
                      </button>
                    </div>
                    <QRScanner
                      placeholder="Paste PD1A:... reply code"
                      submitLabel="Connect"
                      onScan={(code) => {
                        void onCompleteHost(code);
                      }}
                    />
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => void onStartHost()}
                    className="min-h-[44px] w-full rounded-xl bg-[#1E4068] px-4 py-2.5 text-sm font-semibold text-white"
                  >
                    Generate Pairing QR
                  </button>
                )}
              </div>
            ) : (
              <div className="mt-4 rounded-2xl border border-[#E5DEC9] bg-white p-4">
                {peer.role === 'joiner' && peer.localCode ? (
                  <div className="space-y-3">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-[#1C1917]">
                        Show Reply QR to Device 1
                      </span>
                      <button
                        type="button"
                        onClick={onDisconnect}
                        className="font-medium text-[#1E4068] underline underline-offset-2"
                      >
                        Rescan
                      </button>
                    </div>
                    <QRCodeDisplay value={peer.localCode} size={220} />
                    <p className="text-center text-xs text-[#6B645C]">
                      Connection opens automatically once Device 1 scans this.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    <p className="text-xs font-semibold text-[#1C1917]">
                      Scan Offer QR shown on Device 1
                    </p>
                    <QRScanner
                      placeholder="Paste PD1O:... offer code"
                      submitLabel="Reply"
                      onScan={(code) => {
                        void onJoinWithOffer(code);
                      }}
                    />
                  </div>
                )}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};
