// Teste A/B ao vivo. Cada aparelho (token do localStorage) entra em um grupo,
// alternando A e B para os grupos ficarem do mesmo tamanho. Em memória.
// O teste só aceita respostas na fase "aberto": quem responde depois de fechar
// já ouviu a apresentação e não entra na conta.
import { opcoesIds, PERGUNTAS, type Fase, type Grupo, type GrupoView, type TesteView } from '../../shared/teste.ts';
import type { AckError } from '../../shared/types.ts';

export const MAX_PARTICIPANTES = 3000;
export const MAX_EVENTOS = 80;

type Participante = {
  grupo: Grupo;
  entrouEm: number;
  abriuEm?: number;
  valorEm?: number;
  passoEm?: number;
  cliqueEm?: number;
  lendoMs: number;
  respostas?: Record<string, string>;
  eventos: number;
};

const participantes = new Map<string, Participante>();
let fase: Fase = 'aberto';
let proximo: Grupo = 'A';

const err = (error: string, code?: string): AckError => ({ ok: false, error, code });
const TOKEN = /^[A-Za-z0-9_-]{8,64}$/;

export const faseAtual = () => fase;

export function setFase(f: unknown): boolean {
  if (f !== 'aberto' && f !== 'fechado' && f !== 'revelado') return false;
  fase = f;
  return true;
}

export function grupoDe(token: unknown): Grupo | null {
  return typeof token === 'string' ? (participantes.get(token)?.grupo ?? null) : null;
}

export type Etapa = 'entrou' | 'abriu' | 'clique' | 'valor' | 'passo' | 'tempo' | 'respostas';
const ETAPAS: string[] = ['entrou', 'abriu', 'clique', 'valor', 'passo', 'tempo', 'respostas'];
/** Teto por envio de tempo: ninguém lê o mesmo trecho por mais de 5 minutos numa demonstração. */
const MAX_TEMPO_MS = 5 * 60_000;

export function registrar(token: unknown, etapa: unknown, body: Record<string, unknown> = {}, now = Date.now()): ({ ok: true; grupo: Grupo }) | AckError {
  if (typeof token !== 'string' || !TOKEN.test(token)) return err('Aparelho não identificado.', 'token');
  if (typeof etapa !== 'string' || !ETAPAS.includes(etapa)) return err('Etapa inválida.', 'etapa');

  let p = participantes.get(token);
  if (fase !== 'aberto') return err('O teste já foi encerrado.', 'fechado');
  if (!p) {
    if (participantes.size >= MAX_PARTICIPANTES) return err('Muitos aparelhos conectados.', 'cheio');
    p = { grupo: proximo, entrouEm: now, eventos: 0, lendoMs: 0 };
    proximo = proximo === 'A' ? 'B' : 'A';
    participantes.set(token, p);
  }
  if (++p.eventos > MAX_EVENTOS) return err('Muitos envios deste aparelho.', 'limite');

  if (etapa === 'abriu') p.abriuEm ??= now;
  if (etapa === 'valor') {
    p.abriuEm ??= now;
    p.cliqueEm ??= now;
    p.valorEm ??= now;
  }
  if (etapa === 'passo') {
    p.abriuEm ??= now;
    p.cliqueEm ??= now; // o próximo passo sempre passa pelo botão do e-mail
    p.passoEm ??= now;
  }
  if (etapa === 'clique') {
    p.abriuEm ??= now;
    p.cliqueEm ??= now;
  }
  if (etapa === 'tempo') {
    const ms = Number(body.ms);
    if (!Number.isFinite(ms) || ms < 0) return err('Tempo inválido.', 'tempo');
    p.lendoMs += Math.min(ms, MAX_TEMPO_MS);
  }
  if (etapa === 'respostas') {
    const r: Record<string, string> = {};
    for (const q of PERGUNTAS) {
      const v = body[q.id];
      if (typeof v !== 'string' || !opcoesIds(q).includes(v)) return err('Responda todas as perguntas.', 'respostas');
      r[q.id] = v;
    }
    p.respostas = r;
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
  const v: GrupoView = { n: 0, abriram: 0, clicaram: 0, valor: 0, passo: 0, terminaram: 0, atencao: 0, primeiro: 0, tempo30: 0, proximo: 0, viuValor: 0, segundosAteAbrir: null, segundosLendo: null, segundosAteValor: null };
  const ateAbrir: number[] = [];
  const lendo: number[] = [];
  const ateValor: number[] = [];
  for (const p of participantes.values()) {
    if (p.grupo !== g) continue;
    v.n++;
    if (p.abriuEm) {
      v.abriram++;
      ateAbrir.push((p.abriuEm - p.entrouEm) / 1000);
      lendo.push(p.lendoMs / 1000);
    }
    if (p.cliqueEm) v.clicaram++;
    if (p.valorEm) {
      v.valor++;
      if (p.abriuEm) ateValor.push((p.valorEm - p.abriuEm) / 1000);
    }
    if (p.passoEm) v.passo++;
    if (p.respostas) {
      v.terminaram++;
      const r = p.respostas;
      const no = (id: string) => PERGUNTAS.find((q) => q.id === id)!.alvo.includes(r[id]);
      if (no('atencao')) v.atencao++;
      if (no('primeiro')) v.primeiro++;
      if (no('tempo30')) v.tempo30++;
      if (no('proximo')) v.proximo++;
      if (no('valor')) v.viuValor++;
    }
  }
  v.segundosAteAbrir = mediana(ateAbrir);
  v.segundosLendo = mediana(lendo);
  v.segundosAteValor = mediana(ateValor);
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
