import { createWebSocket } from './api';

const RECONNECT_DELAY_MS = 3000;

export interface LiveSocketHandlers {
  /** Called with true when the socket opens and false when it closes. */
  onConnectedChange: (connected: boolean) => void;
  /** Called with each parsed frame. Malformed frames are ignored. */
  onMessage: (message: any) => void;
  /** Called after the socket opens, e.g. to subscribe to a stream. */
  onOpen?: (socket: WebSocket) => void;
}

/**
 * Opens the backend WebSocket and keeps it open: after every close it reconnects
 * after a short delay. Returns a function that stops reconnecting and closes it.
 */
export function openLiveSocket(handlers: LiveSocketHandlers): () => void {
  let active = true;
  let socket: WebSocket | null = null;
  let reconnect: ReturnType<typeof setTimeout> | undefined;

  const connect = () => {
    if (!active) return;
    socket = createWebSocket();
    socket.onopen = () => {
      if (!active) return;
      handlers.onConnectedChange(true);
      if (socket) handlers.onOpen?.(socket);
    };
    socket.onmessage = (event) => {
      try {
        handlers.onMessage(JSON.parse(event.data));
      } catch {
        // Ignore malformed telemetry without tearing down the stream.
      }
    };
    socket.onclose = () => {
      if (!active) return;
      handlers.onConnectedChange(false);
      reconnect = setTimeout(connect, RECONNECT_DELAY_MS);
    };
    socket.onerror = () => socket?.close();
  };
  connect();

  return () => {
    active = false;
    if (reconnect) clearTimeout(reconnect);
    socket?.close();
  };
}
