import { useEffect, useState } from 'react';
import { io, type Socket } from 'socket.io-client';
import type { Ack } from '../../../shared/types.ts';

export const socket: Socket = io({
  transports: ['websocket', 'polling'],
  reconnectionDelay: 500,
  reconnectionDelayMax: 3000,
});

/** Emite com ack e timeout, devolvendo sempre um Ack (nunca lança). */
export function emitAck<T = object>(event: string, payload: unknown, timeoutMs = 6000): Promise<Ack<T>> {
  return new Promise((resolve) => {
    socket.timeout(timeoutMs).emit(event, payload, (err: unknown, res: Ack<T>) => {
      if (err) resolve({ ok: false, error: 'Sem resposta do servidor. Verifique a conexão.', code: 'timeout' });
      else resolve(res);
    });
  });
}

export function useConnected(): boolean {
  const [connected, setConnected] = useState(socket.connected);
  useEffect(() => {
    const on = () => setConnected(true);
    const off = () => setConnected(false);
    socket.on('connect', on);
    socket.on('disconnect', off);
    return () => {
      socket.off('connect', on);
      socket.off('disconnect', off);
    };
  }, []);
  return connected;
}

/** Roda `fn` agora (se conectado) e a cada reconexão. */
export function onEveryConnect(fn: () => void): () => void {
  if (socket.connected) fn();
  socket.on('connect', fn);
  return () => {
    socket.off('connect', fn);
  };
}

