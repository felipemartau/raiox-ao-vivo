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

// ------------------------------------------------------------------ funil

export type FunilView = {
  abriram: number;
  empresa: number;
  laudo: number;
  responderam: number;
  respostas: Record<string, number>;
  empresas: Record<string, number>;
  problemas: Record<string, number>;
};

/** Manda uma etapa do funil. Tenta de novo algumas vezes se a rede falhar; nunca lança. */
export async function sendFunil(body: Record<string, unknown>, tries = 4): Promise<boolean> {
  const payload = JSON.stringify({ token: deviceToken(), ...body });
  for (let i = 0; i < tries; i++) {
    try {
      const res = await fetch('/api/funil', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: payload, keepalive: true });
      if (res.ok) return true;
      if (res.status >= 400 && res.status < 500) return false;
    } catch {
      /* sem rede: tenta de novo */
    }
    await new Promise((r) => setTimeout(r, 800 * (i + 1)));
  }
  return false;
}

export async function adminFunil() {
  const res = await fetch(`/api/funil/limpar?k=${encodeURIComponent(getAdminKey())}`, { method: 'POST' });
  return { status: res.status, ...(await json<{ ok: boolean; error?: string }>(res)) };
}
