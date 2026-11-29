import type { AddressInfo } from 'node:net';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { buildServer } from '../src/http.ts';
import { registrar, setFase, viewTeste, zerarTeste } from '../src/teste.ts';
import { clearMission, normKey, submitText, viewOf } from '../src/missions.ts';

const ADMIN = 'chave-de-teste';
let base = '';
let close: () => Promise<void>;

beforeAll(async () => {
  const { httpServer, io } = buildServer({ deckPath: '/apresentacao', adminKey: ADMIN });
  await new Promise<void>((r) => httpServer.listen(0, r));
  base = `http://127.0.0.1:${(httpServer.address() as AddressInfo).port}`;
  close = () => new Promise((r) => io.close(() => r()));
});
afterAll(() => close());

const post = (path: string, body: unknown) =>
  fetch(base + path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });

describe('missão: normalização e agrupamento', () => {
  it('agrupa sem diferenciar maiúsculas, acentos e espaços', () => {
    expect(normKey('  Nubánk ')).toBe('nubank');
    clearMission('1');
    submitText('1', 'tokenAAAA1', 'Nubank', 0);
    submitText('1', 'tokenBBBB1', 'nubank', 0);
    submitText('1', 'tokenCCCC1', 'NUBÁNK', 0);
    submitText('1', 'tokenDDDD1', 'Apple', 0);
    const v = viewOf('1')!;
    // três grafias empatadas com 1 cada: vale a que chegou primeiro
    expect('words' in v && v.words).toEqual([
      { text: 'Nubank', count: 3 },
      { text: 'Apple', count: 1 },
    ]);
    expect(v.total).toBe(4);
  });

  it('exibe a grafia mais frequente do grupo', () => {
    clearMission('1');
    submitText('1', 'tokenAAAA2', 'nubank', 0);
    submitText('1', 'tokenBBBB2', 'Nubank', 0);
    submitText('1', 'tokenCCCC2', 'Nubank', 0);
    const v = viewOf('1')!;
    expect('words' in v && v.words[0]).toEqual({ text: 'Nubank', count: 3 });
  });
});

describe('missão: limites por token', () => {
  it('no máximo 3 respostas por token e 1 a cada 3 s', () => {
    clearMission('1');
    expect(submitText('1', 'tokenLIMIT', 'Apple', 0)).toMatchObject({ ok: true, remaining: 2 });
    expect(submitText('1', 'tokenLIMIT', 'Disney', 1000)).toMatchObject({ ok: false, code: 'rate' });
    expect(submitText('1', 'tokenLIMIT', 'Disney', 3000)).toMatchObject({ ok: true, remaining: 1 });
    expect(submitText('1', 'tokenLIMIT', 'Nike', 6000)).toMatchObject({ ok: true, remaining: 0 });
    expect(submitText('1', 'tokenLIMIT', 'Lego', 9000)).toMatchObject({ ok: false, code: 'limit' });
  });

  it('valida tamanho, token e palavrão', () => {
    expect(submitText('1', 'tokenVALID', 'A', 0)).toMatchObject({ ok: false, code: 'short' });
    expect(submitText('1', 'tokenVALID', 'x'.repeat(25), 0)).toMatchObject({ ok: false, code: 'long' });
    expect(submitText('1', 'curto', 'Apple', 0)).toMatchObject({ ok: false, code: 'token' });
    expect(submitText('1', 'tokenVALID', 'porra', 0)).toMatchObject({ ok: false, code: 'profane' });
  });
});

describe('rotas HTTP', () => {
  it('GET /api/missao/1 devolve { question, total, words } com CORS e sem cache', async () => {
    clearMission('1');
    const sent = await post('/api/missao/1', { token: 'tokenHTTP01', text: 'Lego' });
    expect(sent.status).toBe(200);
    const r = await fetch(base + '/api/missao/1');
    expect(r.status).toBe(200);
    expect(r.headers.get('access-control-allow-origin')).toBe('*');
    expect(r.headers.get('cache-control')).toBe('no-store');
    const body = await r.json();
    expect(Object.keys(body).sort()).toEqual(['question', 'total', 'words']);
    expect(body).toEqual({ question: 'Em uma palavra: o que mais trava a decisão de verba hoje?', total: 1, words: [{ text: 'Lego', count: 1 }] });
  });

  it('missão de votação conta votos por item e permite trocar o voto', async () => {
    clearMission('2');
    await post('/api/missao/2', { token: 'tokenVOTE01', item: 0, option: 0 });
    await new Promise((r) => setTimeout(r, 350));
    await post('/api/missao/2', { token: 'tokenVOTE01', item: 0, option: 2 });
    const body = await (await fetch(base + '/api/missao/2?token=tokenVOTE01')).json();
    expect(body.kind).toBe('votacao');
    expect(body.total).toBe(1);
    expect(body.items[0].options.map((o: { count: number }) => o.count)).toEqual([0, 0, 1]);
    expect(body.mine.votes).toEqual([2]);
  });

  it('zerar e ocultar exigem a chave do professor', async () => {
    clearMission('1');
    await post('/api/missao/1', { token: 'tokenHIDE01', text: 'Palavra feia' });
    expect((await post('/api/missao/1/ocultar?k=errada', { text: 'palavra feia' })).status).toBe(403);
    expect((await post(`/api/missao/1/ocultar?k=${ADMIN}`, { text: 'PALAVRA FEIA' })).status).toBe(200);
    expect((await (await fetch(base + '/api/missao/1')).json()).words).toEqual([]);
    expect((await post(`/api/missao/1/limpar?k=${ADMIN}`, {})).status).toBe(200);
    expect((await fetch(base + '/api/missao/99')).status).toBe(404);
  });

  it('DECK_PATH devolve o HTML do deck com 200, sem CSP e com no-cache', async () => {
    const r = await fetch(base + '/apresentacao', { headers: { 'Accept-Encoding': 'gzip' } });
    expect(r.status).toBe(200);
    expect(r.headers.get('content-type')).toContain('text/html');
    expect(r.headers.get('content-security-policy')).toBeNull();
    expect(r.headers.get('cache-control')).toBe('no-cache');
    expect(r.headers.get('content-encoding')).toMatch(/gzip|br/);
    const html = await r.text();
    expect(html).toContain('<section class="slide');
  });

  it('sem a chave, ninguém fecha nem zera o teste', async () => {
    const admin = await (await fetch(base + '/api/admin?k=errada')).json();
    expect(admin).toEqual({ required: true, valid: false });
    expect((await post('/api/teste/fase?k=errada', { fase: 'fechado' })).status).toBe(403);
    expect((await post('/api/teste/zerar?k=errada', {})).status).toBe(403);
    expect((await post(`/api/teste/zerar?k=${ADMIN}`, {})).status).toBe(200);
  });

  it('POST /api/teste registra as etapas, e fechar o teste bloqueia novas respostas', async () => {
    zerarTeste();
    const r1 = await (await post('/api/teste', { token: 'tokenHTTPA1', etapa: 'entrou' })).json();
    const r2 = await (await post('/api/teste', { token: 'tokenHTTPB1', etapa: 'entrou' })).json();
    expect([r1.grupo, r2.grupo]).toEqual(['A', 'B']);
    await post('/api/teste', { token: 'tokenHTTPB1', etapa: 'abriu' });
    await post('/api/teste', { token: 'tokenHTTPB1', etapa: 'valor' });
    await post('/api/teste', { token: 'tokenHTTPB1', etapa: 'clique' });
    await post('/api/teste', { token: 'tokenHTTPB1', etapa: 'passo' });
    await post('/api/teste', { token: 'tokenHTTPB1', etapa: 'tempo', ms: 42_000 });
    expect((await post('/api/teste', { token: 'tokenHTTPB1', etapa: 'respostas', ...{ atencao: 'wpp', primeiro: 'ceo', tempo30: 'wpp', proximo: 'sim', valor: 'bastante' } })).status).toBe(200);
    expect((await post('/api/teste', { token: 'tokenHTTPA1', etapa: 'respostas', atencao: 'wpp' })).status).toBe(400);
    expect((await post(`/api/teste/fase?k=${ADMIN}`, { fase: 'fechado' })).status).toBe(200);
    expect((await post('/api/teste', { token: 'tokenHTTPA1', etapa: 'abriu' })).status).toBe(409);
    const eu = await (await fetch(base + '/api/teste/eu?token=tokenHTTPA1')).json();
    expect(eu).toEqual({ fase: 'fechado', grupo: 'A' });
    const v = await (await fetch(base + '/api/teste')).json();
    expect(v.participantes).toBe(2);
    expect(v.B).toMatchObject({ n: 1, abriram: 1, clicaram: 1, valor: 1, passo: 1, terminaram: 1, atencao: 1, primeiro: 0, tempo30: 1, proximo: 1, viuValor: 1, segundosLendo: 42 });
    expect(v.A).toMatchObject({ n: 1, abriram: 0, valor: 0, terminaram: 0 });
  });

  it('GET /qr.svg devolve o QR do endereço do servidor', async () => {
    const r = await fetch(base + '/qr.svg');
    expect(r.headers.get('content-type')).toContain('image/svg+xml');
    expect(await r.text()).toContain('<svg');
  });
});

describe('teste A/B: regras', () => {
  it('alterna A e B, e o mesmo aparelho fica sempre no mesmo grupo', () => {
    zerarTeste();
    const gs = ['t0000001', 't0000002', 't0000003', 't0000004'].map((t) => registrar(t, 'entrou'));
    expect(gs.map((g) => g.ok && g.grupo)).toEqual(['A', 'B', 'A', 'B']);
    expect(registrar('t0000001', 'abriu')).toMatchObject({ ok: true, grupo: 'A' });
    expect(viewTeste()).toMatchObject({ participantes: 4, A: { n: 2 }, B: { n: 2 } });
  });

  it('mede o tempo do e-mail aberto até o valor (mediana, em segundos)', () => {
    zerarTeste();
    registrar('tokenTEMPO1', 'entrou', {}, 0);
    registrar('tokenTEMPO2', 'entrou', {}, 0); // B
    registrar('tokenTEMPO2', 'abriu', {}, 10_000);
    registrar('tokenTEMPO2', 'valor', {}, 58_000);
    expect(viewTeste().B.segundosAteValor).toBe(48);
    expect(viewTeste().A.segundosAteValor).toBeNull();
  });

  it('só aceita respostas válidas e só na fase aberta', () => {
    zerarTeste();
    expect(registrar('x', 'entrou')).toMatchObject({ ok: false, code: 'token' });
    expect(registrar('tokenRESP01', 'voar')).toMatchObject({ ok: false, code: 'etapa' });
    expect(registrar('tokenRESP01', 'respostas', { atencao: 'wpp', primeiro: 'wpp', tempo30: 'wpp', proximo: 'sim', valor: 'talvez' })).toMatchObject({ ok: false, code: 'respostas' });
    setFase('revelado');
    expect(registrar('tokenRESP02', 'entrou')).toMatchObject({ ok: false, code: 'fechado' });
    zerarTeste();
  });
});
