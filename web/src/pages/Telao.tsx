import { motion } from 'motion/react';
import { useEffect, useState } from 'react';
import { DIAS_ATE_REUNIAO, type GrupoView, type TesteView } from '../../../shared/teste.ts';
import { emitAck, onEveryConnect, socket, useConnected } from '../lib/socket.ts';

const G0: GrupoView = { n: 0, abriram: 0, clicaram: 0, valor: 0, passo: 0, terminaram: 0, atencao: 0, primeiro: 0, tempo30: 0, proximo: 0, viuValor: 0, segundosAteAbrir: null, segundosLendo: null, segundosAteValor: null };
const VAZIO: TesteView = { fase: 'aberto', participantes: 0, A: G0, B: G0 };

export function useTeste(): TesteView {
  const [v, setV] = useState<TesteView>(VAZIO);
  useEffect(() => {
    const on = (view: TesteView) => setV(view);
    socket.on('teste:state', on);
    const off = onEveryConnect(async () => {
      const r = await emitAck<{ view: TesteView }>('teste:watch', {});
      if (r.ok) setV(r.view);
    });
    return () => {
      socket.off('teste:state', on);
      off();
    };
  }, []);
  return v;
}

const pct = (n: number, d: number) => (d ? Math.round((n / d) * 100) : 0);

export function metricas(v: TesteView) {
  const m = (nome: string, k: keyof GrupoView) => ({ nome, a: pct(v.A[k] as number, v.A.n), b: pct(v.B[k] as number, v.B.n) });
  return [
    m('Abriram o e-mail da WPP', 'abriram'),
    m('Clicaram no botão do e-mail', 'clicaram'),
    m('Deram o próximo passo', 'passo'),
    m('A WPP foi o e-mail que mais chamou atenção', 'atencao'),
    m('Responderiam a WPP primeiro', 'primeiro'),
    m('Dariam os 30 minutos livres à WPP', 'tempo30'),
    m('Abririam o próximo e-mail da WPP na hora', 'proximo'),
    m('Viram algum valor no e-mail', 'viuValor'),
  ];
}

export const tempoB = (v: TesteView) => (v.B.segundosAteValor == null ? 'sem dado' : `${v.B.segundosAteValor} s`);
export const tempoA = `${DIAS_ATE_REUNIAO} dias`;

/** Telão de reserva do teste (/telao). O deck tem os seus próprios slides. */
export default function Telao() {
  const v = useTeste();
  const connected = useConnected();
  const url = window.location.origin;

  if (v.fase !== 'revelado')
    return (
      <main className="glow-bg flex h-full items-center gap-[5vw] p-[5vw]">
        <div className="rounded-[2vw] bg-white p-[1.4vw]">
          <img src="/qr.svg" alt="" style={{ width: '24vw', height: '24vw' }} />
        </div>
        <div>
          <p className="text-[1.6vw] text-cyan">{v.fase === 'aberto' ? 'Aponte a câmera' : 'Encerrado'}</p>
          <p className="font-display text-[2vw] font-semibold">{url.replace(/^https?:\/\//, '')}</p>
          <p className="mt-[3vw] font-display text-[9vw] font-semibold leading-none tnum">{v.participantes}</p>
          <p className="text-[2vw] text-white/70">decisores participando {!connected && <span className="text-alert">(reconectando)</span>}</p>
        </div>
      </main>
    );

  return (
    <main className="glow-bg flex h-full flex-col p-[3.2vw]">
      <h1 className="font-display text-[3.4vw] font-semibold leading-tight">Metade da sala recebeu outro e-mail</h1>
      <div className="mt-[1vw] flex gap-[2vw] text-[1.4vw]">
        <span>
          <i className="mr-2 inline-block h-[1vw] w-[1vw] rounded-full bg-[#6E7099]" />A, convite para reunião ({v.A.n})
        </span>
        <span>
          <i className="mr-2 inline-block h-[1vw] w-[1vw] rounded-full bg-lime" />B, Raio-X ({v.B.n})
        </span>
      </div>
      <div className="mt-[1.4vw] flex flex-1 flex-col justify-center gap-[0.9vw]">
        {metricas(v).map((m) => (
          <div key={m.nome} className="grid grid-cols-[30%_1fr] items-center gap-[2vw]">
            <span className="text-[1.25vw] leading-tight">{m.nome}</span>
            <div className="grid gap-[0.5vw]">
              {(['a', 'b'] as const).map((k) => (
                <div key={k} className="flex items-center gap-[1vw]">
                  <span className="h-[1.1vw] flex-1 overflow-hidden rounded-full bg-white/[0.07]">
                    <motion.i className={`block h-full rounded-full ${k === 'a' ? 'bg-[#6E7099]' : 'bg-lime'}`} initial={{ width: 0 }} animate={{ width: `${m[k]}%` }} transition={{ type: 'spring', stiffness: 90, damping: 20 }} />
                  </span>
                  <span className="w-[5vw] text-right font-display text-[1.3vw] font-semibold tnum">{m[k]}%</span>
                </div>
              ))}
            </div>
          </div>
        ))}
        <div className="grid grid-cols-[30%_1fr] items-center gap-[2vw]">
          <span className="text-[1.5vw] leading-tight">Tempo até ver valor</span>
          <span className="font-display text-[2.4vw] font-semibold">
            <span className="text-white/60">{tempoA}</span> <span className="mx-[1vw] text-white/40">contra</span> <span className="text-lime">{tempoB(v)}</span>
          </span>
        </div>
      </div>
    </main>
  );
}
