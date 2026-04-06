import {
  REALTIME_ROUTES,
  parseRealtimeMessage,
  type RealtimeMessage,
} from '@bubies/shared';

export type RealtimeConnectionStatus = 'connecting' | 'open' | 'reconnecting';

export type StarcrewRealtimeOptions = {
  /** Max messages to retain in rolling buffer (default 48). */
  maxMessages?: number;
  /** Max backoff between reconnects in ms (default 30000). */
  maxBackoffMs?: number;
};

/**
 * Subscribe to STARCREW SSE (`GET /realtime/stream`). Returns an unsubscribe
 * function. Safe to call only from browser contexts (client components / effects).
 */
export function subscribeStarcrewRealtime(
  apiBase: string,
  onMessage: (msg: RealtimeMessage) => void,
  onStatus?: (s: RealtimeConnectionStatus) => void,
  options?: StarcrewRealtimeOptions,
): () => void {
  const maxBackoff = options?.maxBackoffMs ?? 30_000;
  let attempt = 0;
  let stopped = false;
  let es: EventSource | null = null;
  let reconnectTimer: ReturnType<typeof setTimeout> | null = null;

  const url = `${apiBase.replace(/\/$/, '')}${REALTIME_ROUTES.stream}`;

  const clearTimer = () => {
    if (reconnectTimer) {
      clearTimeout(reconnectTimer);
      reconnectTimer = null;
    }
  };

  const connect = () => {
    if (stopped) return;
    clearTimer();
    es?.close();
    onStatus?.(attempt === 0 ? 'connecting' : 'reconnecting');
    es = new EventSource(url);

    es.onopen = () => {
      attempt = 0;
      onStatus?.('open');
    };

    es.onmessage = (ev) => {
      try {
        const data = JSON.parse(ev.data) as unknown;
        const msg = parseRealtimeMessage(data);
        if (msg) onMessage(msg);
      } catch {
        /* ignore malformed chunks */
      }
    };

    es.onerror = () => {
      es?.close();
      es = null;
      if (stopped) return;
      onStatus?.('reconnecting');
      attempt += 1;
      const delay = Math.min(maxBackoff, 800 * Math.pow(1.55, attempt - 1));
      reconnectTimer = setTimeout(connect, delay);
    };
  };

  connect();

  return () => {
    stopped = true;
    clearTimer();
    es?.close();
    es = null;
  };
}
