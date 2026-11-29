// Simula uma sala inteira passando pelo Raio-X: cada "celular" abre a página,
// escolhe empresa e problema, recebe o laudo e responde, com atrasos aleatórios.
//   npm run bots -- --url=http://localhost:3001 --n=30
import { empresaIds, problemaIds, respostaIds } from '../../shared/raiox.ts';

const arg = (name: string, def: string) => process.argv.find((a) => a.startsWith(`--${name}=`))?.split('=')[1] ?? def;
const url = arg('url', 'http://localhost:3001').replace(/\/$/, '');
const n = Number(arg('n', '30'));
const pick = <T>(xs: readonly T[]) => xs[Math.floor(Math.random() * xs.length)];
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

const erros: Record<string, number> = {};
async function send(body: object) {
  try {
    const r = await fetch(`${url}/api/funil`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    if (!r.ok) erros[r.status] = (erros[r.status] ?? 0) + 1;
  } catch {
    erros.rede = (erros.rede ?? 0) + 1;
  }
}

async function celular(i: number) {
  const token = `bot${String(i).padStart(4, '0')}${Math.random().toString(36).slice(2, 8)}`;
  await wait(Math.random() * 4000);
  await send({ token, etapa: 'aberto' });
  if (Math.random() < 0.08) return; // abriu e desistiu
  await wait(1500 + Math.random() * 4000);
  const empresa = pick(empresaIds);
  await send({ token, etapa: 'empresa', empresa });
  if (Math.random() < 0.05) return;
  await wait(1500 + Math.random() * 3000 + 3500);
  await send({ token, etapa: 'laudo', empresa, problema: pick(problemaIds) });
  if (Math.random() < 0.15) return; // viu o laudo e não respondeu
  await wait(4000 + Math.random() * 8000);
  await send({ token, etapa: 'resposta', resposta: pick(respostaIds) });
}

const t0 = Date.now();
await Promise.all(Array.from({ length: n }, (_, i) => celular(i)));
const v = await (await fetch(`${url}/api/funil`)).json();
console.log(`${n} celulares em ${((Date.now() - t0) / 1000).toFixed(1)} s`);
console.log(JSON.stringify(v, null, 2));
console.log('erros:', Object.keys(erros).length ? erros : 'nenhum');
