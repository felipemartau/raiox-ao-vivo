import { motion } from 'motion/react';
import { QRCodeSVG } from 'qrcode.react';
import { useEffect, useState } from 'react';
import { EMPRESAS, RESPOSTAS } from '../../../shared/raiox.ts';
import type { FunilView } from '../lib/api.ts';
import { emitAck, onEveryConnect, socket, useConnected } from '../lib/socket.ts';

const VAZIO: FunilView = { abriram: 0, empresa: 0, laudo: 0, responderam: 0, respostas: {}, empresas: {}, problemas: {} };

export function useFunil(): FunilView {
  const [v, setV] = useState<FunilView>(VAZIO);
  useEffect(() => {
    const on = (view: FunilView) => setV(view);
    socket.on('funil:state', on);
    const off = onEveryConnect(async () => {
      const r = await emitAck<{ view: FunilView }>('funil:watch', {});
      if (r.ok) setV(r.view);
    });
    return () => {
      socket.off('funil:state', on);
      off();
    };
  }, []);
  return v;
}

/** Telão do funil ao vivo (/telao). O deck tem o seu próprio slide; esta tela é a reserva. */
export default function Telao() {
  const f = useFunil();
  const connected = useConnected();
  const url = window.location.origin;
  const sim = f.respostas.sim ?? 0;
  const etapas = [
    { nome: 'Abriram o Raio-X', n: f.abriram, etapa: 'Aquisição' },
    { nome: 'Escolheram uma empresa', n: f.empresa, etapa: 'Aquisição' },
    { nome: 'Receberam o laudo', n: f.laudo, etapa: 'Ativação, o AHA' },
    { nome: 'Querem conversar', n: sim, etapa: 'Intenção de compra' },
  ];
  const base = Math.max(1, f.abriram);
  const topEmpresas = EMPRESAS.map((e) => ({ nome: e.nome, n: f.empresas[e.id] ?? 0 })).sort((a, b) => b.n - a.n);

  return (
    <main className="glow-bg flex h-full gap-[3vw] p-[3.2vw]">
      <section className="flex min-w-0 flex-1 flex-col">
        <p className="text-[1.25vw] text-cyan">Ao vivo {!connected && <span className="ml-3 text-alert">reconectando</span>}</p>
        <h1 className="font-display text-[3.6vw] font-semibold leading-tight">O funil desta sala</h1>
        <div className="mt-[2.4vw] flex flex-1 flex-col justify-center gap-[1.6vw]">
          {etapas.map((e, i) => {
            const pct = Math.round((e.n / base) * 100);
            return (
              <div key={e.nome}>
                <div className="flex items-baseline justify-between text-[1.5vw]">
                  <span className="font-medium">{e.nome}</span>
                  <span className="text-white/50">{e.etapa}</span>
                </div>
                <div className="mt-[0.5vw] flex items-center gap-[1.2vw]">
                  <span className="h-[3.4vw] flex-1 overflow-hidden rounded-[1vw] bg-white/[0.07]">
                    <motion.i
                      className={`block h-full rounded-[1vw] ${i === etapas.length - 1 ? 'bg-lime' : 'bg-[#3D3DE0]'}`}
                      initial={{ width: 0 }}
                      animate={{ width: `${f.abriram ? Math.max(pct, e.n ? 4 : 0) : 0}%` }}
                      transition={{ type: 'spring', stiffness: 120, damping: 22 }}
                    />
                  </span>
                  <span className="w-[6vw] text-right font-display text-[3vw] font-semibold tnum leading-none">{e.n}</span>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <aside className="flex w-[27vw] flex-none flex-col gap-[1.6vw]">
        <div className="flex items-center gap-[1.2vw] rounded-[1.6vw] bg-white/[0.06] p-[1.4vw] ring-1 ring-white/10">
          <div className="rounded-[0.8vw] bg-white p-[0.6vw]">
            <QRCodeSVG value={url} size={Math.round(window.innerWidth * 0.085)} marginSize={0} />
          </div>
          <div className="min-w-0">
            <p className="text-[1.2vw] text-white/60">Aponte a câmera</p>
            <p className="break-all font-display text-[1.35vw] font-semibold">{url.replace(/^https?:\/\//, '')}</p>
          </div>
        </div>
        <div className="rounded-[1.6vw] bg-white/[0.06] p-[1.4vw] ring-1 ring-white/10">
          <p className="text-[1.2vw] text-white/60">Levariam o Data Sync?</p>
          <div className="mt-[0.8vw] grid gap-[0.6vw]">
            {RESPOSTAS.map((r) => (
              <div key={r.id} className="flex items-baseline justify-between text-[1.3vw]">
                <span>{r.texto}</span>
                <span className="font-display text-[1.9vw] font-semibold tnum">{f.respostas[r.id] ?? 0}</span>
              </div>
            ))}
          </div>
        </div>
        <div className="rounded-[1.6vw] bg-white/[0.06] p-[1.4vw] ring-1 ring-white/10">
          <p className="text-[1.2vw] text-white/60">Empresas escolhidas</p>
          <div className="mt-[0.8vw] grid gap-[0.5vw]">
            {topEmpresas.map((e) => (
              <div key={e.nome} className="flex items-baseline justify-between text-[1.3vw]">
                <span>{e.nome}</span>
                <span className="font-display text-[1.6vw] font-semibold tnum">{e.n}</span>
              </div>
            ))}
          </div>
        </div>
      </aside>
    </main>
  );
}
