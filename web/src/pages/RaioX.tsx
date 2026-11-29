import { useEffect, useRef, useState } from 'react';
import { EMPRESAS, LAUDOS, PROBLEMAS, RESPOSTAS, type Empresa, type Problema, type RespostaId } from '../../../shared/raiox.ts';
import { sendFunil } from '../lib/api.ts';

type Passo = 'empresa' | 'problema' | 'scan' | 'laudo' | 'fim';

/** Celular de quem assiste: escolhe a empresa, o problema e recebe o laudo. Rota "/". */
export default function RaioX() {
  const [passo, setPasso] = useState<Passo>('empresa');
  const [empresa, setEmpresa] = useState<Empresa | null>(null);
  const [problema, setProblema] = useState<Problema | null>(null);
  const [resposta, setResposta] = useState<RespostaId | null>(null);
  const topo = useRef<HTMLDivElement>(null);

  useEffect(() => {
    void sendFunil({ etapa: 'aberto' });
  }, []);

  useEffect(() => {
    topo.current?.scrollIntoView({ block: 'start' });
    window.scrollTo({ top: 0 });
  }, [passo]);

  function escolherEmpresa(e: Empresa) {
    navigator.vibrate?.(12);
    setEmpresa(e);
    setPasso('problema');
    void sendFunil({ etapa: 'empresa', empresa: e.id });
  }

  function escolherProblema(p: Problema) {
    navigator.vibrate?.(12);
    setProblema(p);
    setPasso('scan');
  }

  function laudoPronto() {
    setPasso('laudo');
    if (empresa && problema) void sendFunil({ etapa: 'laudo', empresa: empresa.id, problema: problema.id });
  }

  function responder(r: RespostaId) {
    navigator.vibrate?.(20);
    setResposta(r);
    setPasso('fim');
    void sendFunil({ etapa: 'resposta', resposta: r });
  }

  function recomecar() {
    setEmpresa(null);
    setProblema(null);
    setResposta(null);
    setPasso('empresa');
  }

  const etapaN = passo === 'empresa' ? 1 : passo === 'problema' ? 2 : 3;

  return (
    <main className="glow-bg min-h-[100dvh] px-5 pb-10 pt-5">
      <div ref={topo} />
      <header className="flex items-center justify-between">
        <span className="font-display text-lg font-semibold tracking-tight">
          Raio-X <span className="text-lime">Data Sync</span>
        </span>
        {passo !== 'fim' && (
          <span className="flex gap-1.5" aria-label={`Etapa ${etapaN} de 3`}>
            {[1, 2, 3].map((n) => (
              <i key={n} className={`block h-1.5 w-7 rounded-full transition-colors ${n <= etapaN ? 'bg-lime' : 'bg-white/15'}`} />
            ))}
          </span>
        )}
      </header>

      {passo === 'empresa' && <EscolhaEmpresa onPick={escolherEmpresa} />}
      {passo === 'problema' && empresa && <EscolhaProblema empresa={empresa} onPick={escolherProblema} onBack={() => setPasso('empresa')} />}
      {passo === 'scan' && empresa && <Varredura empresa={empresa} onDone={laudoPronto} />}
      {passo === 'laudo' && empresa && problema && <LaudoView empresa={empresa} problema={problema} onAnswer={responder} />}
      {passo === 'fim' && empresa && <Fim empresa={empresa} resposta={resposta} onAgain={recomecar} />}

      <p className="mt-10 text-center text-xs leading-relaxed text-white/35">Empresas e números fictícios, criados para esta demonstração.</p>
    </main>
  );
}

function EscolhaEmpresa({ onPick }: { onPick: (e: Empresa) => void }) {
  return (
    <section className="animate-rise mt-8">
      <h1 className="font-display text-[2rem] font-semibold leading-[1.1]">Escolha uma empresa para o Raio-X</h1>
      <p className="mt-3 text-base leading-relaxed text-muted">Em menos de um minuto você recebe o laudo que o cliente recebe antes de assinar o Data Sync.</p>
      <div className="mt-6 grid gap-3">
        {EMPRESAS.map((e) => (
          <button key={e.id} onClick={() => onPick(e)} className="rounded-3xl bg-white/[0.06] p-5 text-left ring-1 ring-white/10 transition active:scale-[0.98] active:bg-white/10">
            <span className="flex items-baseline justify-between gap-3">
              <span className="font-display text-2xl font-semibold">{e.nome}</span>
              <span className="text-sm text-cyan">{e.verba}</span>
            </span>
            <span className="mt-1 block text-[15px] text-white/75">
              {e.tipo}, {e.resumo}
            </span>
            <span className="mt-3 flex h-2 overflow-hidden rounded-full bg-white/10" aria-hidden>
              <i className="block bg-lime" style={{ width: `${e.loja}%` }} />
            </span>
            <span className="mt-1.5 block text-xs text-white/50">{e.loja}% da venda acontece na loja física</span>
          </button>
        ))}
      </div>
    </section>
  );
}

function EscolhaProblema({ empresa, onPick, onBack }: { empresa: Empresa; onPick: (p: Problema) => void; onBack: () => void }) {
  return (
    <section className="animate-rise mt-8">
      <button onClick={onBack} className="text-sm text-white/55">
        Trocar empresa
      </button>
      <h1 className="mt-3 font-display text-[2rem] font-semibold leading-[1.1]">Qual é o problema da {empresa.nome}?</h1>
      <div className="mt-6 grid gap-3">
        {PROBLEMAS.map((p) => (
          <button key={p.id} onClick={() => onPick(p)} className="rounded-3xl bg-white/[0.06] p-5 text-left ring-1 ring-white/10 transition active:scale-[0.98] active:bg-white/10">
            <span className="block font-display text-xl font-semibold leading-snug">{p.titulo}</span>
            <span className="mt-1.5 block text-[15px] leading-snug text-white/65">{p.detalhe}</span>
          </button>
        ))}
      </div>
    </section>
  );
}

function Varredura({ empresa, onDone }: { empresa: Empresa; onDone: () => void }) {
  const [n, setN] = useState(0);
  const done = useRef(onDone);
  done.current = onDone;
  useEffect(() => {
    const total = empresa.fontes.length;
    const id = setInterval(() => setN((x) => x + 1), 560);
    const t = setTimeout(() => done.current(), 560 * total + 700);
    return () => {
      clearInterval(id);
      clearTimeout(t);
    };
  }, [empresa]);

  return (
    <section className="animate-rise mt-8">
      <h1 className="font-display text-[2rem] font-semibold leading-[1.1]">Cruzando as fontes da {empresa.nome}</h1>
      <p className="mt-3 text-muted">Mídia de um lado, venda do outro, no mesmo painel.</p>
      <div className="relative mt-6 overflow-hidden rounded-3xl bg-white/[0.06] p-5 ring-1 ring-white/10">
        <i className="animate-scan pointer-events-none absolute inset-x-0 top-0 block h-10 bg-gradient-to-b from-transparent via-lime/25 to-transparent" />
        <ul className="relative grid gap-3">
          {empresa.fontes.map((f, i) => (
            <li key={f} className="flex items-center justify-between text-lg">
              <span className={i < n ? 'text-white' : 'text-white/35'}>{f}</span>
              <span className={`grid h-7 w-7 place-items-center rounded-full text-sm font-bold transition ${i < n ? 'bg-lime text-ink-2' : 'bg-white/10 text-transparent'}`}>✓</span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

function useCount(target: number, ms = 1100) {
  const [v, setV] = useState(0);
  useEffect(() => {
    let raf = 0;
    const t0 = performance.now();
    const tick = (t: number) => {
      const k = Math.min(1, (t - t0) / ms);
      setV(Math.round(target * (1 - Math.pow(1 - k, 3))));
      if (k < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, ms]);
  return v;
}

function Nota({ valor }: { valor: number }) {
  const v = useCount(valor);
  const r = 52;
  const c = 2 * Math.PI * r;
  return (
    <div className="relative h-[132px] w-[132px] flex-none">
      <svg viewBox="0 0 120 120" className="h-full w-full -rotate-90">
        <circle cx="60" cy="60" r={r} stroke="rgb(255 255 255 / 0.12)" strokeWidth="10" fill="none" />
        <circle cx="60" cy="60" r={r} stroke="#B1FD43" strokeWidth="10" strokeLinecap="round" fill="none" strokeDasharray={c} strokeDashoffset={c * (1 - v / 100)} />
      </svg>
      <span className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="font-display text-4xl font-semibold tnum leading-none">{v}</span>
        <span className="text-xs text-white/55">de 100</span>
      </span>
    </div>
  );
}

function LaudoView({ empresa, problema, onAnswer }: { empresa: Empresa; problema: Problema; onAnswer: (r: RespostaId) => void }) {
  const l = LAUDOS[empresa.id][problema.id];
  return (
    <section className="mt-8">
      <p className="animate-rise text-sm text-cyan">Laudo do Raio-X</p>
      <h1 className="animate-rise font-display text-[2rem] font-semibold leading-[1.1]">{empresa.nome}</h1>
      <p className="animate-rise mt-1 text-[15px] text-white/60">{problema.titulo}</p>

      <div className="animate-rise mt-6 flex items-center gap-5 rounded-3xl bg-white/[0.06] p-5 ring-1 ring-white/10" style={{ animationDelay: '80ms' }}>
        <Nota valor={l.nota} />
        <div>
          <p className="text-sm text-white/55">Quanto da verba hoje está ligado à venda</p>
          <p className="mt-1.5 text-lg font-medium leading-snug">{l.diagnostico}</p>
        </div>
      </div>

      <h2 className="mt-7 font-display text-xl font-semibold">O que o Raio-X encontrou</h2>
      <div className="mt-3 grid gap-3">
        {l.achados.map((a, i) => (
          <div key={i} className="animate-rise rounded-3xl bg-white/[0.06] p-5 ring-1 ring-white/10" style={{ animationDelay: `${180 + i * 110}ms` }}>
            <span className="block whitespace-nowrap font-display text-[2rem] font-semibold leading-none text-lime">{a.valor}</span>
            <span className="mt-2 block text-base leading-snug text-white/85">{a.texto}</span>
          </div>
        ))}
      </div>

      <div className="animate-rise mt-4 rounded-3xl bg-lime p-5 text-ink-2" style={{ animationDelay: '560ms' }}>
        <p className="text-sm font-semibold opacity-70">O que fazer no próximo mês</p>
        <p className="mt-1.5 font-display text-xl font-semibold leading-snug">{l.acao}</p>
        <p className="mt-2 text-[15px] font-medium">{l.impacto}</p>
      </div>

      <p className="mt-4 text-sm leading-relaxed text-white/50">
        Fontes cruzadas: {empresa.fontes.join(', ')}. Com o Data Sync, essa leitura chega toda semana, no mesmo painel.
      </p>

      <div className="animate-rise mt-8 rounded-3xl bg-ink-2 p-5 ring-1 ring-lime/50" style={{ animationDelay: '700ms' }}>
        <p className="font-display text-[1.45rem] font-semibold leading-snug">Com esse laudo, você levaria o Data Sync para a {empresa.nome}?</p>
        <div className="mt-4 grid gap-2.5">
          {RESPOSTAS.map((r, i) => (
            <button
              key={r.id}
              onClick={() => onAnswer(r.id)}
              className={`rounded-2xl px-4 py-4 text-left font-display text-lg font-semibold transition active:scale-[0.98] ${i === 0 ? 'bg-lime text-ink-2' : 'bg-white/10 text-white'}`}
            >
              {r.texto}
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}

function Fim({ empresa, resposta, onAgain }: { empresa: Empresa; resposta: RespostaId | null; onAgain: () => void }) {
  const titulo = resposta === 'sim' ? 'Anotado. Olhe para o telão.' : resposta === 'talvez' ? 'Faz sentido. Olhe para o telão.' : 'Tudo bem. Olhe para o telão.';
  return (
    <section className="animate-rise mt-10">
      <div className="grid h-16 w-16 place-items-center rounded-full bg-lime font-display text-3xl font-bold text-ink-2">✓</div>
      <h1 className="mt-6 font-display text-[2.1rem] font-semibold leading-[1.1]">{titulo}</h1>
      <p className="mt-4 text-lg leading-relaxed text-white/80">
        Você acabou de fazer o caminho do cliente. O Raio-X chamou a sua atenção sem nenhuma conversa comercial, e o laudo da {empresa.nome} mostrou o valor do Data Sync antes do
        contrato.
      </p>
      <p className="mt-3 text-lg leading-relaxed text-white/80">A sua resposta já está no funil ao vivo da apresentação.</p>
      <button onClick={onAgain} className="mt-8 w-full rounded-2xl bg-white/10 py-4 font-display text-lg font-semibold active:scale-[0.98]">
        Fazer o Raio-X de outra empresa
      </button>
    </section>
  );
}
