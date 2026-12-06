import { useCallback, useEffect, useRef, useState } from 'react';
import { decodeSignal, encodeSignal } from './codec';
import { MenuEntry, OrderPrepStatus, OrderTicket, PeerStatus, WirePacket } from '../types/order';

interface UsePeerLinkOptions {
  deviceName: string;
  onReceiveOrder: (order: OrderTicket) => void;
  onOrderAck: (orderId: string) => void;
  onOrderStatusUpdate: (orderId: string, prepStatus: OrderPrepStatus) => void;
  onReceiveMenuSync: (entries: MenuEntry[]) => void;
}

export interface PeerLinkState {
  status: PeerStatus;
  role: 'host' | 'joiner' | null;
  peerName: string;
  localCode: string;
  errorMessage: string | null;
  rttMs: number | null;
}

const HEARTBEAT_INTERVAL_MS = 5000;
const HEARTBEAT_TIMEOUT_MS = 15000;

function waitForIceGathering(pc: RTCPeerConnection): Promise<void> {
  if (pc.iceGatheringState === 'complete') {
    return Promise.resolve();
  }

  return new Promise((resolve) => {
    let settled = false;
    let candidateSeenTimer: number | null = null;

    const finish = () => {
      if (settled) return;
      settled = true;
      pc.removeEventListener('icegatheringstatechange', onStateChange);
      pc.removeEventListener('icecandidate', onCandidate);
      window.clearTimeout(hardTimer);
      if (candidateSeenTimer !== null) window.clearTimeout(candidateSeenTimer);
      resolve();
    };

    const onStateChange = () => {
      if (pc.iceGatheringState === 'complete') finish();
    };

    const onCandidate = (event: RTCPeerConnectionIceEvent) => {
      if (event.candidate === null) {
        finish();
      } else if (candidateSeenTimer === null) {
        candidateSeenTimer = window.setTimeout(finish, 650);
      }
    };

    const hardTimer = window.setTimeout(finish, 2200);
    pc.addEventListener('icegatheringstatechange', onStateChange);
    pc.addEventListener('icecandidate', onCandidate);
  });
}

export function usePeerLink({
  deviceName,
  onReceiveOrder,
  onOrderAck,
  onOrderStatusUpdate,
  onReceiveMenuSync,
}: UsePeerLinkOptions) {
  const [state, setState] = useState<PeerLinkState>({
    status: 'idle',
    role: null,
    peerName: '',
    localCode: '',
    errorMessage: null,
    rttMs: null,
  });

  const pcRef = useRef<RTCPeerConnection | null>(null);
  const dcRef = useRef<RTCDataChannel | null>(null);
  const lastPongRef = useRef<number>(Date.now());
  const heartbeatRef = useRef<number | null>(null);

  const deviceNameRef = useRef(deviceName);
  const onReceiveOrderRef = useRef(onReceiveOrder);
  const onAckRef = useRef(onOrderAck);
  const onStatusRef = useRef(onOrderStatusUpdate);
  const onMenuSyncRef = useRef(onReceiveMenuSync);

  deviceNameRef.current = deviceName;
  onReceiveOrderRef.current = onReceiveOrder;
  onAckRef.current = onOrderAck;
  onStatusRef.current = onOrderStatusUpdate;
  onMenuSyncRef.current = onReceiveMenuSync;

  const stopHeartbeat = useCallback(() => {
    if (heartbeatRef.current !== null) {
      window.clearInterval(heartbeatRef.current);
      heartbeatRef.current = null;
    }
  }, []);

  const teardown = useCallback(() => {
    stopHeartbeat();
    if (dcRef.current) {
      try {
        dcRef.current.onopen = null;
        dcRef.current.onclose = null;
        dcRef.current.onerror = null;
        dcRef.current.onmessage = null;
        dcRef.current.close();
      } catch {
        // Ignore
      }
      dcRef.current = null;
    }
    if (pcRef.current) {
      try {
        pcRef.current.onconnectionstatechange = null;
        pcRef.current.ondatachannel = null;
        pcRef.current.close();
      } catch {
        // Ignore
      }
      pcRef.current = null;
    }
  }, [stopHeartbeat]);

  const sendRawPacket = useCallback((packet: WirePacket): boolean => {
    const dc = dcRef.current;
    if (!dc || dc.readyState !== 'open') return false;
    try {
      dc.send(JSON.stringify(packet));
      return true;
    } catch {
      return false;
    }
  }, []);

  const attachDataChannel = useCallback(
    (dc: RTCDataChannel) => {
      dcRef.current = dc;

      dc.onopen = () => {
        lastPongRef.current = Date.now();
        sendRawPacket({ type: 'hello', deviceName: deviceNameRef.current });
        setState((prev) => ({
          ...prev,
          status: 'connected',
          errorMessage: null,
        }));

        stopHeartbeat();
        heartbeatRef.current = window.setInterval(() => {
          if (!dcRef.current || dcRef.current.readyState !== 'open') return;
          if (Date.now() - lastPongRef.current > HEARTBEAT_TIMEOUT_MS) {
            teardown();
            setState((prev) => ({
              ...prev,
              status: 'disconnected',
              rttMs: null,
              errorMessage: 'Link lost. Tap Pair to reconnect.',
            }));
            return;
          }
          sendRawPacket({ type: 'ping', ts: Date.now() });
        }, HEARTBEAT_INTERVAL_MS);
      };

      dc.onmessage = (event) => {
        try {
          const packet = JSON.parse(String(event.data)) as WirePacket;
          lastPongRef.current = Date.now();

          if (packet.type === 'hello') {
            setState((prev) => ({
              ...prev,
              peerName: packet.deviceName || 'Paired Screen',
            }));
          } else if (packet.type === 'order') {
            onReceiveOrderRef.current(packet.payload);
            sendRawPacket({ type: 'ack', orderId: packet.payload.id });
          } else if (packet.type === 'ack') {
            onAckRef.current(packet.orderId);
          } else if (packet.type === 'order-status') {
            onStatusRef.current(packet.orderId, packet.prepStatus);
          } else if (packet.type === 'menu-sync') {
            onMenuSyncRef.current(packet.entries);
          } else if (packet.type === 'ping') {
            sendRawPacket({ type: 'pong', ts: packet.ts });
          } else if (packet.type === 'pong') {
            setState((prev) => ({ ...prev, rttMs: Math.max(1, Date.now() - packet.ts) }));
          }
        } catch {
          // Ignore malformed packet
        }
      };

      dc.onclose = () => {
        stopHeartbeat();
        setState((prev) =>
          prev.status === 'idle'
            ? prev
            : {
                ...prev,
                status: 'disconnected',
                rttMs: null,
                errorMessage: 'Peer disconnected.',
              }
        );
      };

      dc.onerror = () => {
        stopHeartbeat();
        setState((prev) => ({
          ...prev,
          status: 'error',
          rttMs: null,
          errorMessage: 'Closed Wi-Fi link interrupted.',
        }));
      };
    },
    [sendRawPacket, stopHeartbeat, teardown]
  );

  const createPeerConnection = useCallback(() => {
    teardown();
    const pc = new RTCPeerConnection({ iceServers: [] });
    pcRef.current = pc;

    pc.onconnectionstatechange = () => {
      if (pc.connectionState === 'failed') {
        stopHeartbeat();
        setState((prev) => ({
          ...prev,
          status: 'error',
          rttMs: null,
          errorMessage:
            'Could not connect on this Wi-Fi. Ensure both devices share the same network without AP isolation.',
        }));
      } else if (pc.connectionState === 'disconnected') {
        setState((prev) =>
          prev.status === 'connected'
            ? {
                ...prev,
                status: 'disconnected',
                rttMs: null,
                errorMessage: 'Peer disconnected.',
              }
            : prev
        );
      }
    };

    return pc;
  }, [stopHeartbeat, teardown]);

  const startHostPairing = useCallback(async () => {
    try {
      setState({
        status: 'gathering',
        role: 'host',
        peerName: '',
        localCode: '',
        errorMessage: null,
        rttMs: null,
      });

      const pc = createPeerConnection();
      const dc = pc.createDataChannel('paperdrop-orders', { ordered: true });
      attachDataChannel(dc);

      const offer = await pc.createOffer();
      await pc.setLocalDescription(offer);
      await waitForIceGathering(pc);

      const sdp = pc.localDescription?.sdp;
      if (!sdp) throw new Error('Could not generate pairing code.');

      setState({
        status: 'awaiting-answer',
        role: 'host',
        peerName: '',
        localCode: encodeSignal('offer', sdp),
        errorMessage: null,
        rttMs: null,
      });
    } catch (err) {
      teardown();
      setState({
        status: 'error',
        role: 'host',
        peerName: '',
        localCode: '',
        errorMessage: err instanceof Error ? err.message : 'Unable to start pairing.',
        rttMs: null,
      });
    }
  }, [attachDataChannel, createPeerConnection, teardown]);

  const joinWithOffer = useCallback(
    async (offerCode: string) => {
      try {
        const decoded = decodeSignal(offerCode);
        if (decoded.type !== 'offer') {
          throw new Error('Scan the Offer QR from the first device.');
        }

        setState({
          status: 'gathering',
          role: 'joiner',
          peerName: '',
          localCode: '',
          errorMessage: null,
          rttMs: null,
        });

        const pc = createPeerConnection();
        pc.ondatachannel = (event) => {
          attachDataChannel(event.channel);
        };

        await pc.setRemoteDescription({ type: 'offer', sdp: decoded.sdp });
        const answer = await pc.createAnswer();
        await pc.setLocalDescription(answer);
        await waitForIceGathering(pc);

        const sdp = pc.localDescription?.sdp;
        if (!sdp) throw new Error('Could not generate reply code.');

        setState({
          status: 'connecting',
          role: 'joiner',
          peerName: '',
          localCode: encodeSignal('answer', sdp),
          errorMessage: null,
          rttMs: null,
        });
      } catch (err) {
        teardown();
        setState({
          status: 'error',
          role: 'joiner',
          peerName: '',
          localCode: '',
          errorMessage: err instanceof Error ? err.message : 'Invalid pairing QR.',
          rttMs: null,
        });
      }
    },
    [attachDataChannel, createPeerConnection, teardown]
  );

  const completeHostPairing = useCallback(async (answerCode: string) => {
    const pc = pcRef.current;
    if (!pc) {
      setState((prev) => ({
        ...prev,
        status: 'error',
        errorMessage: 'Session expired. Generate a new pairing QR.',
      }));
      return;
    }

    try {
      const decoded = decodeSignal(answerCode);
      if (decoded.type !== 'answer') {
        throw new Error('Scan the Reply QR from the second device.');
      }

      setState((prev) => ({ ...prev, status: 'connecting', errorMessage: null }));
      await pc.setRemoteDescription({ type: 'answer', sdp: decoded.sdp });
    } catch (err) {
      setState((prev) => ({
        ...prev,
        status: 'error',
        errorMessage: err instanceof Error ? err.message : 'Could not apply reply code.',
      }));
    }
  }, []);

  const disconnect = useCallback(() => {
    teardown();
    setState({
      status: 'idle',
      role: null,
      peerName: '',
      localCode: '',
      errorMessage: null,
      rttMs: null,
    });
  }, [teardown]);

  const sendOrderToPeer = useCallback(
    (order: OrderTicket): boolean => sendRawPacket({ type: 'order', payload: order }),
    [sendRawPacket]
  );

  const sendOrderStatus = useCallback(
    (orderId: string, prepStatus: OrderPrepStatus): boolean =>
      sendRawPacket({ type: 'order-status', orderId, prepStatus }),
    [sendRawPacket]
  );

  const sendMenuSync = useCallback(
    (entries: MenuEntry[]): boolean => sendRawPacket({ type: 'menu-sync', entries }),
    [sendRawPacket]
  );

  useEffect(() => {
    if (state.status === 'connected') {
      sendRawPacket({ type: 'hello', deviceName });
    }
  }, [deviceName, sendRawPacket, state.status]);

  useEffect(() => () => teardown(), [teardown]);

  return {
    peer: state,
    startHostPairing,
    joinWithOffer,
    completeHostPairing,
    disconnect,
    sendOrderToPeer,
    sendOrderStatus,
    sendMenuSync,
  };
}
