// Simula uma sala inteira no teste A/B: cada "celular" entra, talvez abre o e-mail
// da WPP, talvez chega ao valor (reunião marcada ou laudo) e responde as perguntas.
//   npm run bots -- --url=http://localhost:3001 --n=30
const arg = (name: string, def: string) => process.argv.find((a) => a.startsWith(`--${name}=`))?.split('=')[1] ?? def;
const url = arg('url', 'http://localhost:3001').replace(/\/$/, '');
const n = Number(arg('n', '30'));
const pick = <T>(xs: readonly T[]) => xs[Math.floor(Math.random() * xs.length)];
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

const erros: Record<string, number> = {};
async function send(body: object): Promise<{ grupo?: 'A' | 'B' }> {
  try {
    const r = await fetch(`${url}/api/teste`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    if (!r.ok) erros[r.status] = (erros[r.status] ?? 0) + 1;
    return await r.json();
  } catch {
    erros.rede = (erros.rede ?? 0) + 1;
    return {};
  }
}

async function celular(i: number) {
  const token = `bot${String(i).padStart(4, '0')}${Math.random().toString(36).slice(2, 8)}`;
  await wait(Math.random() * 3000);
  const { grupo } = await send({ token, etapa: 'entrou' });
  const b = grupo === 'B';
  await wait(2000 + Math.random() * 3000);
  const abriu = Math.random() < (b ? 0.8 : 0.6);
  let viuValor = false;
  if (abriu) {
    await send({ token, etapa: 'abriu' });
    if (Math.random() < (b ? 0.85 : 0.5)) await send({ token, etapa: 'clique' });
    await wait(b ? 30000 + Math.random() * 25000 : 40000 + Math.random() * 30000);
    viuValor = Math.random() < (b ? 0.85 : 0.35);
    if (viuValor && b) await send({ token, etapa: 'valor' });
    if (viuValor && Math.random() < (b ? 0.7 : 1)) await send({ token, etapa: 'passo' });
  }
  if (abriu) await send({ token, etapa: 'tempo', ms: Math.round((b ? 40 : 15) * 1000 * (0.5 + Math.random())) });
  if (Math.random() < 0.1) return; // largou no meio
  await wait(1000 + Math.random() * 3000);
  const gosta = viuValor && b;
  await send({
    token,
    etapa: 'respostas',
    atencao: gosta ? pick(['wpp', 'wpp', 'ceo']) : pick(['ceo', 'promo', 'wpp', 'ti']),
    primeiro: gosta ? pick(['wpp', 'ceo', 'ceo']) : pick(['ceo', 'ceo', 'ti', 'wpp']),
    tempo30: gosta ? pick(['wpp', 'wpp', 'relatorio']) : pick(['relatorio', 'curso', 'wpp', 'forum']),
    proximo: gosta ? pick(['sim', 'sim', 'talvez']) : pick(['talvez', 'nao', 'sim']),
    valor: !abriu ? 'naoabri' : gosta ? pick(['bastante', 'bastante', 'pouco']) : pick(['pouco', 'nenhum', 'nenhum']),
  });
}

const t0 = Date.now();
await Promise.all(Array.from({ length: n }, (_, i) => celular(i)));
const v = await (await fetch(`${url}/api/teste`)).json();
console.log(`${n} celulares em ${((Date.now() - t0) / 1000).toFixed(1)} s`);
console.log(JSON.stringify(v, null, 2));
console.log('erros:', Object.keys(erros).length ? erros : 'nenhum');
export {};
