import { useState } from 'react';
import { MissionsPanel } from '../components/missionsPanel.tsx';
import { adminFunil, getAdminKey, setAdminKey } from '../lib/api.ts';
import { useFunil } from './Telao.tsx';

/** Área do apresentador (/admin): zera o funil e as missões antes de apresentar. */
export default function Admin() {
  const [key, setKey] = useState(getAdminKey);
  const [msg, setMsg] = useState('');
  const [missoes, setMissoes] = useState(false);
  const f = useFunil();

  async function zerar() {
    if (!confirm('Zerar o funil? Os números voltam para zero.')) return;
    setAdminKey(key.trim());
    const r = await adminFunil();
    setMsg(r.status === 403 ? 'Chave inválida.' : r.ok ? 'Funil zerado.' : (r.error ?? 'Não deu para zerar.'));
  }

  return (
    <main className="glow-bg min-h-[100dvh] p-8">
      <div className="mx-auto max-w-xl">
        <h1 className="font-display text-3xl font-semibold">Área do apresentador</h1>
        <label className="mt-6 block text-sm text-white/60" htmlFor="k">
          ADMIN_KEY (está no Render, em Environment)
        </label>
        <input
          id="k"
          value={key}
          onChange={(e) => setKey(e.target.value)}
          onBlur={() => setAdminKey(key.trim())}
          className="mt-1 w-full rounded-xl bg-white/10 px-4 py-3 text-lg focus:outline-none focus:ring-2 focus:ring-lime"
          type="password"
          autoComplete="off"
        />
        <div className="mt-6 rounded-2xl bg-white/[0.06] p-5 ring-1 ring-white/10">
          <p className="text-white/60">Funil agora</p>
          <p className="mt-1 text-lg tnum">
            {f.abriram} abriram, {f.empresa} escolheram empresa, {f.laudo} viram o laudo, {f.responderam} responderam ({f.respostas.sim ?? 0} sim)
          </p>
          <button onClick={() => void zerar()} className="mt-4 rounded-xl bg-alert px-5 py-3 font-semibold">
            Zerar funil
          </button>
          {msg && <span className="ml-4 text-lime">{msg}</span>}
        </div>
        <button onClick={() => setMissoes(true)} className="mt-4 rounded-xl bg-white/10 px-5 py-3 font-semibold">
          Abrir missões (nuvem e votação)
        </button>
        <ul className="mt-8 space-y-1 text-white/70">
          <li>
            <a className="underline" href="/telao">/telao</a>: funil em tela cheia
          </li>
          <li>
            <a className="underline" href="/m/1/tela">/m/1/tela</a> e <a className="underline" href="/m/2/tela">/m/2/tela</a>: missões em tela cheia
          </li>
          <li>
            <a className="underline" href="/">/</a>: o Raio-X no celular
          </li>
        </ul>
      </div>
      {missoes && <MissionsPanel onClose={() => setMissoes(false)} />}
    </main>
  );
}
