// Funil ao vivo do Raio-X: quem abriu, escolheu a empresa, viu o laudo e respondeu.
// Em memória, um registro por aparelho (token do localStorage). Quem expõe as rotas é http.ts.
import { empresaIds, problemaIds, respostaIds } from '../../shared/raiox.ts';
import type { AckError } from '../../shared/types.ts';

export const ETAPAS = ['aberto', 'empresa', 'laudo', 'resposta'] as const;
export type Etapa = (typeof ETAPAS)[number];

/** Limite de aparelhos guardados, para ninguém encher a memória do servidor. */
export const MAX_SESSOES = 3000;
/** Eventos por aparelho: o fluxo inteiro usa uns 6; sobra para quem refaz o laudo. */
export const MAX_EVENTOS = 60;

type Sessao = {
  etapas: Set<Etapa>;
  empresa?: string;
  problema?: string;
  resposta?: string;
  eventos: number;
};

export type FunilView = {
  abriram: number;
  empresa: number;
  laudo: number;
  responderam: number;
  respostas: Record<string, number>;
  empresas: Record<string, number>;
  problemas: Record<string, number>;
};

const sessoes = new Map<string, Sessao>();

const err = (error: string, code?: string): AckError => ({ ok: false, error, code });
const TOKEN = /^[A-Za-z0-9_-]{8,64}$/;

export function registrar(token: unknown, etapa: unknown, dados: { empresa?: unknown; problema?: unknown; resposta?: unknown } = {}): { ok: true } | AckError {
  if (typeof token !== 'string' || !TOKEN.test(token)) return err('Aparelho não identificado.', 'token');
  if (typeof etapa !== 'string' || !(ETAPAS as readonly string[]).includes(etapa)) return err('Etapa inválida.', 'etapa');
  const e = etapa as Etapa;

  let s = sessoes.get(token);
  if (!s) {
    if (sessoes.size >= MAX_SESSOES) return err('Muitos aparelhos conectados.', 'cheio');
    s = { etapas: new Set(), eventos: 0 };
    sessoes.set(token, s);
  }
  if (++s.eventos > MAX_EVENTOS) return err('Calma aí: muitos envios deste aparelho.', 'limite');

  if (e === 'empresa' || e === 'laudo') {
    const { empresa } = dados;
    if (typeof empresa !== 'string' || !empresaIds.includes(empresa)) return err('Empresa inválida.', 'empresa');
    s.empresa = empresa;
  }
  if (e === 'laudo') {
    const { problema } = dados;
    if (typeof problema !== 'string' || !problemaIds.includes(problema)) return err('Problema inválido.', 'problema');
    s.problema = problema;
  }
  if (e === 'resposta') {
    const { resposta } = dados;
    if (typeof resposta !== 'string' || !respostaIds.includes(resposta)) return err('Resposta inválida.', 'resposta');
    if (!s.etapas.has('laudo')) return err('Veja o laudo antes de responder.', 'ordem');
    s.resposta = resposta; // pode trocar de ideia: vale a última
  }

  // Cada etapa implica as anteriores (quem viu o laudo também abriu e escolheu a empresa).
  for (const x of ETAPAS) {
    s.etapas.add(x);
    if (x === e) break;
  }
  return { ok: true };
}

export function viewFunil(): FunilView {
  const v: FunilView = {
    abriram: 0,
    empresa: 0,
    laudo: 0,
    responderam: 0,
    respostas: Object.fromEntries(respostaIds.map((id) => [id, 0])),
    empresas: Object.fromEntries(empresaIds.map((id) => [id, 0])),
    problemas: Object.fromEntries(problemaIds.map((id) => [id, 0])),
  };
  for (const s of sessoes.values()) {
    if (s.etapas.has('aberto')) v.abriram++;
    if (s.etapas.has('empresa')) v.empresa++;
    if (s.etapas.has('laudo')) v.laudo++;
    if (s.resposta) {
      v.responderam++;
      v.respostas[s.resposta]++;
    }
    if (s.empresa) v.empresas[s.empresa]++;
    if (s.problema && s.etapas.has('laudo')) v.problemas[s.problema]++;
  }
  return v;
}

export function limparFunil() {
  sessoes.clear();
}
