import api from './api';
import { CONFIG } from '../config';
import { getAuthToken } from './storage';

export interface ChatMessageDTO {
  id: number;
  sessionId: string;
  text: string;
  senderRole: 'user' | 'admin';
  readAt: string | null;
  createdAt: string;
}

export type ChatEvent =
  | { event: 'ready'; isAdmin: boolean }
  | { event: 'message'; sessionId: string; message: ChatMessageDTO }
  | { event: 'read'; sessionId: string; by: 'user' | 'admin' }
  | { event: 'deleted'; sessionId: string; messageId: number }
  | { event: 'presence'; sessionId: string; online: boolean };

export const chatService = {
  mySession: async (): Promise<string> =>
    (await api.get('/chat/me/session')).data.sessionId,
  messages: async (sessionId: string): Promise<ChatMessageDTO[]> =>
    (await api.get(`/chat/${sessionId}/messages`, { params: { limit: 100 } }))
      .data.items,
  send: async (sessionId: string, text: string): Promise<ChatMessageDTO> =>
    (await api.post(`/chat/${sessionId}/messages`, { text })).data,
  markRead: async (sessionId: string) => api.post(`/chat/${sessionId}/read`),
};

/** Auto-reconnecting WebSocket. Returns a disposer. */
export function connectChat(
  onEvent: (e: ChatEvent) => void,
  onStatus?: (open: boolean) => void,
) {
  let ws: WebSocket | null = null;
  let stopped = false;
  let retry = 0;
  let timer: ReturnType<typeof setTimeout> | undefined;

  const open = async () => {
    const token = await getAuthToken();
    if (!token || stopped) return;
    const url =
      CONFIG.API_URL.replace(/^http/, 'ws') +
      `/chat/ws?token=${encodeURIComponent(token)}`;
    ws = new WebSocket(url);
    ws.onopen = () => {
      retry = 0;
      onStatus?.(true);
    };
    ws.onmessage = ev => {
      try {
        onEvent(JSON.parse(String(ev.data)));
      } catch {
        // ignore malformed frames
      }
    };
    ws.onclose = ev => {
      onStatus?.(false);
      if (stopped || ev.code === 4401) return;
      timer = setTimeout(open, Math.min(1000 * 2 ** retry++, 15000));
    };
    ws.onerror = () => {};
  };
  open();

  return () => {
    stopped = true;
    if (timer) clearTimeout(timer);
    ws?.close();
  };
}
