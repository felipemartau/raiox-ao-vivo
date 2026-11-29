// Teste A/B ao vivo. Cada aparelho (token do localStorage) entra em um grupo,
// alternando A e B para os grupos ficarem do mesmo tamanho. Em memória.
// O teste só aceita respostas na fase "aberto": quem responde depois de fechar
// já ouviu a apresentação e não entra na conta.
import { PERGUNTAS, type Fase, type Grupo, type GrupoView, type TesteView } from '../../shared/teste.ts';
import type { AckError } from '../../shared/types.ts';

export const MAX_PARTICIPANTES = 3000;
export const MAX_EVENTOS = 80;

type Participante = {
  grupo: Grupo;
  entrouEm: number;
  abriuEm?: number;
  valorEm?: number;
  passoEm?: number;
  respostas?: { novo: string; faz: string; passo: string };
  eventos: number;
};

const participantes = new Map<string, Participante>();
let fase: Fase = 'aberto';
let proximo: Grupo = 'A';

const err = (error: string, code?: string): AckError => ({ ok: false, error, code });
const TOKEN = /^[A-Za-z0-9_-]{8,64}$/;
const valido = (pergunta: keyof typeof PERGUNTAS, v: unknown) => typeof v === 'string' && PERGUNTAS[pergunta].opcoes.some((o) => o.id === v);

export const faseAtual = () => fase;

export function setFase(f: unknown): boolean {
  if (f !== 'aberto' && f !== 'fechado' && f !== 'revelado') return false;
  fase = f;
  return true;
}

export function grupoDe(token: unknown): Grupo | null {
  return typeof token === 'string' ? (participantes.get(token)?.grupo ?? null) : null;
}

export type Etapa = 'entrou' | 'abriu' | 'valor' | 'passo' | 'respostas';

export function registrar(token: unknown, etapa: unknown, body: Record<string, unknown> = {}, now = Date.now()): ({ ok: true; grupo: Grupo }) | AckError {
  if (typeof token !== 'string' || !TOKEN.test(token)) return err('Aparelho não identificado.', 'token');
  if (etapa !== 'entrou' && etapa !== 'abriu' && etapa !== 'valor' && etapa !== 'passo' && etapa !== 'respostas') return err('Etapa inválida.', 'etapa');

  let p = participantes.get(token);
  if (fase !== 'aberto') return err('O teste já foi encerrado.', 'fechado');
  if (!p) {
    if (participantes.size >= MAX_PARTICIPANTES) return err('Muitos aparelhos conectados.', 'cheio');
    p = { grupo: proximo, entrouEm: now, eventos: 0 };
    proximo = proximo === 'A' ? 'B' : 'A';
    participantes.set(token, p);
  }
  if (++p.eventos > MAX_EVENTOS) return err('Muitos envios deste aparelho.', 'limite');

  if (etapa === 'abriu') p.abriuEm ??= now;
  if (etapa === 'valor') {
    p.abriuEm ??= now;
    p.valorEm ??= now;
  }
  if (etapa === 'passo') {
    p.abriuEm ??= now;
    p.passoEm ??= now;
  }
  if (etapa === 'respostas') {
    const { novo, faz, passo } = body;
    if (!valido('novo', novo) || !valido('faz', faz) || !valido('passo', passo)) return err('Responda as três perguntas.', 'respostas');
    p.respostas = { novo: novo as string, faz: faz as string, passo: passo as string };
  }
  return { ok: true, grupo: p.grupo };
}

function mediana(xs: number[]): number | null {
  if (!xs.length) return null;
  const s = [...xs].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return Math.round(s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2);
}

function viewGrupo(g: Grupo): GrupoView {
  const v: GrupoView = { n: 0, abriram: 0, valor: 0, passo: 0, terminaram: 0, novo: 0, acertou: 0, agora: 0, depois: 0, ignorar: 0, segundosAteValor: null };
  const tempos: number[] = [];
  for (const p of participantes.values()) {
    if (p.grupo !== g) continue;
    v.n++;
    if (p.abriuEm) v.abriram++;
    if (p.valorEm) {
      v.valor++;
      if (p.abriuEm) tempos.push((p.valorEm - p.abriuEm) / 1000);
    }
    if (p.passoEm) v.passo++;
    if (p.respostas) {
      v.terminaram++;
      if (p.respostas.novo === 'sim') v.novo++;
      if (p.respostas.faz === PERGUNTAS.faz.certa) v.acertou++;
      if (p.respostas.passo === 'agora') v.agora++;
      if (p.respostas.passo === 'depois') v.depois++;
      if (p.respostas.passo === 'ignorar') v.ignorar++;
    }
  }
  v.segundosAteValor = mediana(tempos);
  return v;
}

export function viewTeste(): TesteView {
  return { fase, participantes: participantes.size, A: viewGrupo('A'), B: viewGrupo('B') };
}

export function zerarTeste() {
  participantes.clear();
  fase = 'aberto';
  proximo = 'A';
}
