import { useState } from 'react';
import type { Fase } from '../../../shared/teste.ts';
import { MissionsPanel } from '../components/missionsPanel.tsx';
import { adminTeste, getAdminKey, setAdminKey } from '../lib/api.ts';
import { useTeste } from './Telao.tsx';

/** Área do apresentador (/admin): salva a chave neste navegador e controla o teste. */
export default function Admin() {
  const [key, setKey] = useState(getAdminKey);
  const [msg, setMsg] = useState('');
  const [missoes, setMissoes] = useState(false);
  const v = useTeste();

  async function acao(a: 'fase' | 'zerar', fase?: Fase) {
    if (a === 'zerar' && !confirm('Zerar o teste? Todas as respostas são apagadas e o teste volta a ficar aberto.')) return;
    setAdminKey(key.trim());
    const r = await adminTeste(a, fase);
    setMsg(r.status === 403 ? 'Chave inválida.' : r.ok ? 'Feito.' : (r.error ?? 'Não deu certo.'));
  }

  const btn = 'rounded-xl px-4 py-3 font-semibold';
  return (
    <main className="glow-bg min-h-[100dvh] p-8">
      <div className="mx-auto max-w-xl">
        <h1 className="font-display text-3xl font-semibold">Área do apresentador</h1>
        <p className="mt-2 text-white/60">Salve a chave aqui no navegador que vai abrir o deck. O deck usa a mesma chave para fechar e revelar o teste sozinho.</p>
        <label className="mt-6 block text-sm text-white/60" htmlFor="k">
          ADMIN_KEY (no Render, em Environment)
        </label>
        <input
          id="k"
          value={key}
          onChange={(e) => setKey(e.target.value)}
          onBlur={() => (setAdminKey(key.trim()), setMsg('Chave salva.'))}
          className="mt-1 w-full rounded-xl bg-white/10 px-4 py-3 text-lg focus:outline-none focus:ring-2 focus:ring-lime"
          type="password"
          autoComplete="off"
        />
        <div className="mt-6 rounded-2xl bg-white/[0.06] p-5 ring-1 ring-white/10">
          <p className="text-white/60">
            Fase: <b className="text-white">{v.fase}</b>, {v.participantes} participantes (A {v.A.n}, B {v.B.n}), {v.A.terminaram + v.B.terminaram} responderam
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <button onClick={() => void acao('fase', 'fechado')} className={`${btn} bg-white/10`}>
              Fechar teste
            </button>
            <button onClick={() => void acao('fase', 'revelado')} className={`${btn} bg-lime text-ink-2`}>
              Revelar
            </button>
            <button onClick={() => void acao('fase', 'aberto')} className={`${btn} bg-white/10`}>
              Reabrir
            </button>
            <button onClick={() => void acao('zerar')} className={`${btn} bg-alert`}>
              Zerar tudo
            </button>
          </div>
          {msg && <p className="mt-3 text-lime">{msg}</p>}
        </div>
        <button onClick={() => setMissoes(true)} className="mt-4 rounded-xl bg-white/10 px-5 py-3 font-semibold">
          Abrir missões (nuvem e votação)
        </button>
        <ul className="mt-8 space-y-1 text-white/70">
          <li>
            <a className="underline" href="/apresentacao">/apresentacao</a>: o deck
          </li>
          <li>
            <a className="underline" href="/telao">/telao</a>: QR e resultado em tela cheia (reserva)
          </li>
          <li>
            <a className="underline" href="/">/</a>: o teste no celular · <a className="underline" href="/raiox">/raiox</a>: Raio-X livre
          </li>
        </ul>
      </div>
      {missoes && <MissionsPanel onClose={() => setMissoes(false)} />}
    </main>
  );
}
