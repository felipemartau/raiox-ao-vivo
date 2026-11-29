// Chamadas HTTP: funil do Raio-X, modo Missão e área do apresentador.

export type CloudView = { question: string; total: number; words: { text: string; count: number }[] };
export type VoteView = { kind: 'votacao'; question: string; total: number; items: { text: string; options: { label: string; count: number }[] }[] };
export type MissionView = CloudView | VoteView;
export type Mine = { remaining?: number; votes?: (number | null)[] };

export const isVote = (v: MissionView): v is VoteView => 'items' in v;

function store(key: string, value?: string | null): string {
  try {
    if (value === null) localStorage.removeItem(key);
    else if (value !== undefined) localStorage.setItem(key, value);
    return localStorage.getItem(key) ?? '';
  } catch {
    return value ?? '';
  }
}

export const getAdminKey = () => store('raiox:adminKey');
export const setAdminKey = (k: string) => store('raiox:adminKey', k || null);

/** Um token por aparelho, guardado no localStorage (sem login). */
export function deviceToken(): string {
  let t = store('raiox:token');
  if (!/^[A-Za-z0-9_-]{8,64}$/.test(t)) {
    const bytes = crypto.getRandomValues(new Uint8Array(16));
    t = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
    store('raiox:token', t);
  }
  return t;
}

async function json<T>(res: Response): Promise<T & { ok?: boolean; error?: string }> {
  try {
    return await res.json();
  } catch {
    return { ok: false, error: 'Resposta inválida do servidor.' } as T & { ok: boolean; error: string };
  }
}

export async function fetchMission(id: string, token?: string) {
  const res = await fetch(`/api/missao/${encodeURIComponent(id)}${token ? `?token=${token}` : ''}`, { cache: 'no-store' });
  if (!res.ok) return null;
  return json<MissionView & { mine?: Mine }>(res);
}

export async function sendMission(id: string, body: Record<string, unknown>) {
  try {
    const res = await fetch(`/api/missao/${encodeURIComponent(id)}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    return json<{ ok: boolean; error?: string; remaining?: number; votes?: (number | null)[] }>(res);
  } catch {
    return { ok: false, error: 'Sem conexão. Tente de novo.' };
  }
}

export async function adminMission(id: string, action: 'limpar' | 'ocultar', text?: string) {
  const res = await fetch(`/api/missao/${encodeURIComponent(id)}/${action}?k=${encodeURIComponent(getAdminKey())}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ text }),
  });
  return { status: res.status, ...(await json<{ ok: boolean; error?: string }>(res)) };
}

export async function adminStatus(key = getAdminKey()): Promise<{ required: boolean; valid: boolean }> {
  try {
    return await (await fetch(`/api/admin?k=${encodeURIComponent(key)}`)).json();
  } catch {
    return { required: false, valid: true };
  }
}

export async function listMissions(): Promise<{ id: string; kind: 'nuvem' | 'votacao'; question: string }[]> {
  try {
    return (await (await fetch('/api/missoes')).json()).missions;
  } catch {
    return [];
  }
}

// ------------------------------------------------------------------ teste

import type { Fase, Grupo, TesteView } from '../../../shared/teste.ts';
export type { TesteView };

/** Manda uma etapa do teste. Tenta de novo se a rede falhar; nunca lança. */
export async function sendTeste(body: Record<string, unknown>, tries = 4): Promise<{ ok: boolean; grupo?: Grupo; code?: string; error?: string }> {
  const payload = JSON.stringify({ token: deviceToken(), ...body });
  for (let i = 0; i < tries; i++) {
    try {
      const res = await fetch('/api/teste', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: payload, keepalive: true });
      const j = await json<{ ok: boolean; grupo?: Grupo; code?: string }>(res);
      if (res.ok || (res.status >= 400 && res.status < 500)) return j;
    } catch {
      /* sem rede: tenta de novo */
    }
    await new Promise((r) => setTimeout(r, 700 * (i + 1)));
  }
  return { ok: false, error: 'Sem conexão.', code: 'rede' };
}

export async function fetchEu(): Promise<{ fase: Fase; grupo: Grupo | null } | null> {
  try {
    const r = await fetch(`/api/teste/eu?token=${deviceToken()}`, { cache: 'no-store' });
    return r.ok ? await r.json() : null;
  } catch {
    return null;
  }
}

export async function adminTeste(action: 'fase' | 'zerar', fase?: Fase) {
  const res = await fetch(`/api/teste/${action}?k=${encodeURIComponent(getAdminKey())}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ fase }),
  });
  return { status: res.status, ...(await json<{ ok: boolean; error?: string }>(res)) };
}

/** Pequeno estado local do aparelho, para sobreviver a um recarregar da página. */
export const local = {
  get: (k: string) => store(`raiox:${k}`),
  set: (k: string, v: string | null) => store(`raiox:${k}`, v),
};
