import { useEffect, useRef, useState } from 'react';
import { EMPRESAS, type Problema } from '../../../shared/raiox.ts';
import { caixa, DIAS_ATE_REUNIAO, EMAIL_A, PERGUNTAS, PERSONA, TELAS_LEITURA, type Email, type Grupo } from '../../../shared/teste.ts';
import { fetchEu, local, sendTeste } from '../lib/api.ts';
import { EscolhaProblema, LaudoView, Varredura } from './RaioX.tsx';

type Tela =
  | 'carregando'
  | 'persona'
  | 'caixa'
  | 'email'
  | 'agenda'
  | 'form'
  | 'agendado'
  | 'problema'
  | 'scan'
  | 'laudo'
  | 'pedido'
  | 'perguntas'
  | 'espera'
  | 'encerrado'
  | 'revelado'
  | 'bonus'
  | 'rx-problema'
  | 'rx-scan'
  | 'rx-laudo';

const FARMALUME = EMPRESAS.find((e) => e.id === 'farmalume')!;

/** Teste A/B ao vivo no celular (rota "/"). */
export default function Teste() {
  const [tela, setTela] = useState<Tela>('carregando');
  const [grupo, setGrupo] = useState<Grupo | null>(null);
  const [aberto, setAberto] = useState<Email | null>(null);
  const [lidos, setLidos] = useState<Set<string>>(() => new Set(JSON.parse(local.get('lidos') || '[]')));
  const [problema, setProblema] = useState<Problema | null>(null);
  const [slot, setSlot] = useState<{ dia: Date; hora: string } | null>(null);
  const [erro, setErro] = useState('');
  const [popup, setPopup] = useState(false);
  const [rxOrigem, setRxOrigem] = useState<'bonus' | 'revelado'>('revelado');
  const [feito, setFeito] = useState(() => local.get('feito'));
  const telaRef = useRef(tela);
  telaRef.current = tela;

  // Retoma de onde parou se a página recarregar.
  useEffect(() => {
    void fetchEu().then((eu) => {
      const g = eu?.grupo ?? null;
      setGrupo(g);
      if (eu?.fase === 'revelado') return setTela('revelado');
      if (eu?.fase === 'fechado') return setTela(local.get('terminou') ? 'espera' : 'encerrado');
      if (!g) return setTela('persona');
      setTela(local.get('terminou') ? 'espera' : 'caixa');
    });
  }, []);

  // Acompanha a fase do teste: fechar encerra quem não terminou, revelar troca todos os celulares juntos.
  useEffect(() => {
    const id = setInterval(async () => {
      const eu = await fetchEu();
      if (!eu) return;
      const t = telaRef.current;
      if (eu.fase === 'revelado' && !t.startsWith('rx-') && t !== 'revelado') {
        navigator.vibrate?.([30, 60, 30]);
        setTela('revelado');
      } else if (eu.fase === 'fechado' && !['espera', 'encerrado', 'carregando'].includes(t)) {
        setTela(local.get('terminou') ? 'espera' : 'encerrado');
      } else if (eu.fase === 'aberto' && (t === 'revelado' || t === 'encerrado') && !local.get('terminou')) {
        setTela(eu.grupo ? 'caixa' : 'persona');
      }
    }, 2500);
    return () => clearInterval(id);
  }, []);

  // Tempo lendo o conteúdo da WPP: e-mail da WPP, laudo e confirmações (agenda e formulário não contam).
  const chaveLeitura = tela === 'email' ? (aberto?.wpp ? 'email-wpp' : '') : tela;
  useEffect(() => {
    if (!TELAS_LEITURA.includes(chaveLeitura)) return;
    const t0 = Date.now();
    const enviar = () => {
      const ms = Date.now() - t0;
      if (ms > 400) void sendTeste({ etapa: 'tempo', ms });
    };
    return enviar;
  }, [chaveLeitura]);

  useEffect(() => {
    window.scrollTo({ top: 0 });
    setPopup(false);
    if (tela !== 'agendado' && tela !== 'pedido') return;
    const t = setTimeout(() => setPopup(true), 1100);
    return () => clearTimeout(t);
  }, [tela]);

  async function entrar() {
    setErro('');
    const r = await sendTeste({ etapa: 'entrou' });
    if (r.code === 'fechado') return setTela('encerrado');
    if (!r.ok || !r.grupo) return setErro('Sem conexão. Tente de novo.');
    setGrupo(r.grupo);
    setTela('caixa');
  }

  function abrir(e: Email) {
    setAberto(e);
    setTela('email');
    if (!lidos.has(e.id)) {
      const s = new Set(lidos).add(e.id);
      setLidos(s);
      local.set('lidos', JSON.stringify([...s]));
    }
    if (e.wpp) void sendTeste({ etapa: 'abriu' });
  }

  const voltarCaixa = () => setTela('caixa');
  const valor = () => void sendTeste({ etapa: 'valor' });
  const passo = (texto: string) => {
    void sendTeste({ etapa: 'passo' });
    setFeito(texto);
    local.set('feito', texto);
  };
  const fim = (node: React.ReactNode) => (
    <>
      {node}
      {popup && <FimSheet onFinish={() => setTela('perguntas')} onBack={voltarCaixa} />}
    </>
  );

  if (tela === 'carregando') return <main className="glow-bg min-h-[100dvh]" />;
  if (tela === 'persona') return <Persona onStart={() => void entrar()} erro={erro} />;
  if (tela === 'caixa' && grupo) return <Caixa emails={caixa(grupo)} lidos={lidos} onOpen={abrir} onDone={() => setTela('perguntas')} />;
  if (tela === 'email' && aberto && grupo)
    return (
      <EmailView
        email={aberto}
        onBack={voltarCaixa}
        feito={aberto.wpp ? feito : null}
        acao={aberto.wpp ? (grupo === 'A' ? { texto: 'Escolher um horário', ir: () => (void sendTeste({ etapa: 'clique' }), setTela('agenda')) } : { texto: 'Ver o diagnóstico da Farmalume', ir: () => (void sendTeste({ etapa: 'clique' }), setTela('problema')) }) : undefined}
      />
    );
  if (tela === 'agenda') return <Agenda onBack={() => setTela('email')} onPick={(s) => (setSlot(s), setTela('form'))} />;
  if (tela === 'form' && slot) return <Formulario slot={slot} onBack={() => setTela('agenda')} onConfirm={() => (passo(`Reunião marcada para ${fmtDia(slot.dia)}, ${slot.hora}.`), setTela('agendado'))} />;
  if (tela === 'agendado' && slot) return fim(<Agendado slot={slot} onBack={voltarCaixa} />);

  if (tela === 'problema' || tela === 'rx-problema')
    return (
      <Marca>
        <EscolhaProblema empresa={FARMALUME} onPick={(p) => (setProblema(p), setTela(tela === 'problema' ? 'scan' : 'rx-scan'))} onBack={tela === 'problema' ? () => setTela('email') : () => setTela(rxOrigem)} />
      </Marca>
    );
  if (tela === 'scan' || tela === 'rx-scan')
    return (
      <Marca>
        <Varredura
          empresa={FARMALUME}
          onDone={() => {
            if (tela === 'scan') valor();
            setTela(tela === 'scan' ? 'laudo' : 'rx-laudo');
          }}
        />
      </Marca>
    );
  if ((tela === 'laudo' || tela === 'rx-laudo') && problema)
    return fim(
      <Marca>
        <LaudoView
          empresa={FARMALUME}
          problema={problema}
          rodape={
            tela === 'laudo' ? (
              <div className="animate-rise mt-8 rounded-3xl bg-ink-2 p-5 ring-1 ring-lime/50" style={{ animationDelay: '700ms' }}>
                <p className="font-display text-[1.45rem] font-semibold leading-snug">Este laudo usou dados públicos e estimativas. Com os números reais da Farmalume, ele fica completo.</p>
                <p className="mt-2 text-[15px] leading-snug text-white/70">Você conecta mídia e vendas por um link seguro e recebe o laudo completo em 5 dias úteis, sem custo.</p>
                <button onClick={() => (passo('Você pediu o laudo completo. Ele chega em até 5 dias úteis.'), setTela('pedido'))} className="mt-4 w-full rounded-2xl bg-lime py-4 font-display text-lg font-semibold text-ink-2 active:scale-[0.98]">
                  Quero o laudo com os nossos dados
                </button>
                <button onClick={() => setPopup(true)} className="mt-2 w-full rounded-2xl py-3 text-[15px] text-white/60">
                  Agora não
                </button>
              </div>
            ) : (
              rxOrigem === 'bonus' ? (
                <button onClick={() => setTela('espera')} className="mt-8 w-full rounded-2xl bg-lime py-4 font-display text-lg font-semibold text-ink-2 active:scale-[0.98]">
                  Terminar
                </button>
              ) : (
                <a href="/raiox" className="mt-8 block w-full rounded-2xl bg-lime py-4 text-center font-display text-lg font-semibold text-ink-2 active:scale-[0.98]">
                  Fazer o Raio-X de outra empresa
                </a>
              )
            )
          }
        />
      </Marca>
    );

  if (tela === 'pedido')
    return fim(
      <Marca>
        <section className="animate-rise mt-10">
          <div className="grid h-16 w-16 place-items-center rounded-full bg-lime font-display text-3xl font-bold text-ink-2">✓</div>
          <h1 className="mt-6 font-display text-[2rem] font-semibold leading-[1.1]">Pedido feito.</h1>
          <p className="mt-4 text-lg leading-relaxed text-white/80">A Mariana manda hoje o link seguro para conectar a mídia e a venda das lojas. O laudo completo da Farmalume chega em até 5 dias úteis.</p>
          <button onClick={voltarCaixa} className="mt-8 w-full rounded-2xl bg-white/10 py-4 font-display text-lg font-semibold active:scale-[0.98]">
            Voltar para a caixa de entrada
          </button>
        </section>
      </Marca>
    );
  if (tela === 'perguntas' && grupo) return <Perguntas grupo={grupo} onBack={voltarCaixa} onDone={() => (local.set('terminou', '1'), setTela(grupo === 'A' ? 'bonus' : 'espera'))} />;
  if (tela === 'espera') return <Espera titulo="Obrigado." />;
  if (tela === 'encerrado') return <Espera titulo="O tempo acabou." />;
  if (tela === 'bonus') return <Bonus onVer={() => (setRxOrigem('bonus'), setTela('rx-problema'))} onFim={() => setTela('espera')} />;
  if (tela === 'revelado') return <Revelacao grupo={grupo} onRaioX={() => (setRxOrigem('revelado'), setTela('rx-problema'))} />;
  return <Persona onStart={() => void entrar()} erro={erro} />;
}

// ------------------------------------------------------------------ telas

function Marca({ children }: { children: React.ReactNode }) {
  return (
    <main className="glow-bg min-h-[100dvh] px-5 pb-10 pt-5">
      <header className="font-display text-lg font-semibold tracking-tight">
        Raio-X <span className="text-lime">Data Sync</span>
      </header>
      {children}
    </main>
  );
}

function Persona({ onStart, erro }: { onStart: () => void; erro: string }) {
  return (
    <main className="glow-bg flex min-h-[100dvh] flex-col px-6 pb-10 pt-12">
      <p className="text-cyan">Segunda-feira, 9h</p>
      <h1 className="mt-2 font-display text-[2.3rem] font-semibold leading-[1.08]">
        Você é {PERSONA.cargo.toLowerCase()} da {PERSONA.empresa}.
      </h1>
      <ul className="mt-6 space-y-2.5 text-lg text-white/85">
        {PERSONA.linhas.map((l) => (
          <li key={l} className="flex gap-3">
            <i className="mt-[0.6em] block h-1.5 w-1.5 flex-none rounded-full bg-lime" />
            {l}
          </li>
        ))}
      </ul>
      <p className="mt-7 rounded-2xl bg-white/[0.07] p-4 text-lg font-medium leading-snug ring-1 ring-lime/40">{PERSONA.aviso}</p>
      <p className="mt-6 text-lg leading-relaxed text-white/75">
        Você acabou de chegar no escritório. Faça o que faria de verdade: abra o que importa, ignore o que não importa, e pode largar no meio se perder o interesse.
      </p>
      <div className="flex-1" />
      {erro && <p className="mb-3 rounded-xl bg-alert/15 px-4 py-3 text-alert">{erro}</p>}
      <button onClick={onStart} className="mt-8 rounded-2xl bg-lime py-5 font-display text-xl font-semibold text-ink-2 active:scale-[0.98]">
        Abrir meus e-mails
      </button>
    </main>
  );
}

const iniciais = (de: string) =>
  de
    .split(',')[0]
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0])
    .join('')
    .toUpperCase();

const CORES = ['#5B6CFF', '#E0663D', '#2E9E6B', '#B04FD6', '#D9A21B', '#3B8EDB', '#C2416A', '#6B7280'];

function Avatar({ de, i }: { de: string; i: number }) {
  return (
    <span className="grid h-10 w-10 flex-none place-items-center rounded-full text-sm font-semibold text-white" style={{ background: CORES[i % CORES.length] }}>
      {iniciais(de)}
    </span>
  );
}

function Caixa({ emails, lidos, onOpen, onDone }: { emails: Email[]; lidos: Set<string>; onOpen: (e: Email) => void; onDone: () => void }) {
  const naoLidos = 47 - lidos.size;
  return (
    <main className="sys min-h-[100dvh] bg-[#F6F7F9] pb-28 text-[#1F2328]">
      <header className="sticky top-0 z-10 border-b border-black/5 bg-white/95 px-5 pb-3 pt-4 backdrop-blur">
        <p className="text-sm text-[#6B7280]">farmalume.com.br</p>
        <div className="flex items-baseline justify-between">
          <h1 className="text-[1.65rem] font-semibold">Caixa de entrada</h1>
          <span className="text-sm text-[#6B7280]">{naoLidos} não lidos</span>
        </div>
      </header>
      <ul>
        {emails.map((e, i) => {
          const lido = lidos.has(e.id);
          return (
            <li key={e.id}>
              <button onClick={() => onOpen(e)} className="flex w-full gap-3 border-b border-black/5 bg-white px-5 py-3.5 text-left active:bg-[#EEF0F3]">
                <Avatar de={e.de} i={i} />
                <span className="min-w-0 flex-1">
                  <span className="flex items-baseline justify-between gap-2">
                    <span className={`truncate text-[15px] ${lido ? 'text-[#4B5563]' : 'font-semibold'}`}>{e.de}</span>
                    <span className={`flex-none text-xs ${lido ? 'text-[#9CA3AF]' : 'font-semibold text-[#2F5BEA]'}`}>{e.hora}</span>
                  </span>
                  <span className={`block truncate text-[15px] ${lido ? 'text-[#4B5563]' : 'font-semibold'}`}>{e.assunto}</span>
                  <span className="block truncate text-sm text-[#6B7280]">{e.previa}</span>
                </span>
              </button>
            </li>
          );
        })}
      </ul>
      <p className="px-5 py-4 text-center text-sm text-[#9CA3AF]">E mais 39 e-mails mais antigos</p>
      <div className="fixed inset-x-0 bottom-0 border-t border-black/5 bg-white/95 px-5 pb-[max(1rem,env(safe-area-inset-bottom))] pt-3 backdrop-blur">
        <button onClick={onDone} className="w-full rounded-2xl bg-[#1F2328] py-4 text-lg font-semibold text-white active:scale-[0.98]">
          Terminei minha manhã
        </button>
      </div>
    </main>
  );
}

function EmailView({ email, onBack, acao, feito }: { email: Email; onBack: () => void; acao?: { texto: string; ir: () => void }; feito?: string | null }) {
  return (
    <main className="sys min-h-[100dvh] bg-white pb-10 text-[#1F2328]">
      <header className="sticky top-0 border-b border-black/5 bg-white/95 px-5 py-3 backdrop-blur">
        <button onClick={onBack} className="text-[15px] font-medium text-[#2F5BEA]">
          Caixa de entrada
        </button>
      </header>
      <div className="px-5 pt-5">
        <h1 className="text-[1.5rem] font-semibold leading-snug">{email.assunto}</h1>
        <div className="mt-4 flex items-center gap-3">
          <Avatar de={email.de} i={email.wpp ? 2 : 0} />
          <div className="min-w-0">
            <p className="truncate font-semibold">{email.de}</p>
            <p className="text-sm text-[#6B7280]">para você, {email.hora}</p>
          </div>
        </div>
        <div className="mt-6 space-y-4 text-[17px] leading-relaxed text-[#374151]">
          {email.corpo.map((p, i) => (
            <p key={i}>{p}</p>
          ))}
        </div>
        {acao && feito && <p className="mt-8 rounded-xl bg-[#ECFDF3] px-4 py-4 text-[16px] font-medium text-[#166534]">{feito}</p>}
        {acao && !feito && (
          <button onClick={acao.ir} className="mt-8 w-full rounded-xl bg-[#000050] py-4 text-lg font-semibold text-white active:scale-[0.98]">
            {acao.texto}
          </button>
        )}
      </div>
    </main>
  );
}

const DIAS = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];
const MESES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
const fmtDia = (d: Date) => `${DIAS[d.getDay()]}, ${d.getDate()} de ${MESES[d.getMonth()]}`;

function proximosDias(): { dia: Date; horas: string[] }[] {
  const hoje = new Date();
  const out: { dia: Date; horas: string[] }[] = [];
  for (let i = 1; out.length < 10; i++) {
    const d = new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate() + i);
    if (d.getDay() === 0 || d.getDay() === 6) continue;
    out.push({ dia: d, horas: i < DIAS_ATE_REUNIAO ? [] : i === DIAS_ATE_REUNIAO ? ['10:00', '16:30'] : ['9:30', '14:00'] });
  }
  return out;
}

function Agenda({ onBack, onPick }: { onBack: () => void; onPick: (s: { dia: Date; hora: string }) => void }) {
  const dias = proximosDias();
  return (
    <main className="sys min-h-[100dvh] bg-[#F3F4F6] pb-10 text-[#1F2328]">
      <header className="border-b border-black/5 bg-white px-5 py-3">
        <button onClick={onBack} className="text-[15px] font-medium text-[#2F5BEA]">
          Voltar
        </button>
      </header>
      <div className="px-5 pt-5">
        <p className="text-sm text-[#6B7280]">Mariana Costa, WPP Media</p>
        <h1 className="mt-1 text-[1.5rem] font-semibold">Apresentação do Data Sync</h1>
        <p className="mt-1 text-[#6B7280]">30 minutos, por videochamada</p>
        <p className="mt-6 font-semibold">Escolha um dia e horário</p>
        <div className="mt-3 space-y-2">
          {dias.map(({ dia, horas }) => (
            <div key={dia.toISOString()} className={`rounded-xl bg-white px-4 py-3 ${horas.length ? '' : 'opacity-50'}`}>
              <div className="flex items-center justify-between">
                <span className="font-medium">{fmtDia(dia)}</span>
                {!horas.length && <span className="text-sm text-[#9CA3AF]">Sem horários</span>}
              </div>
              {horas.length > 0 && (
                <div className="mt-2 flex gap-2">
                  {horas.map((h) => (
                    <button key={h} onClick={() => onPick({ dia, hora: h })} className="rounded-lg border border-[#2F5BEA] px-4 py-2 font-medium text-[#2F5BEA] active:bg-[#2F5BEA] active:text-white">
                      {h}
                    </button>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </main>
  );
}

const CAMPOS = [
  { id: 'nome', label: 'Nome completo', type: 'text' },
  { id: 'cargo', label: 'Cargo', type: 'text' },
  { id: 'email', label: 'E-mail corporativo', type: 'email' },
  { id: 'tel', label: 'Telefone', type: 'tel' },
  { id: 'lojas', label: 'Número de lojas', type: 'number' },
];

function Formulario({ slot, onBack, onConfirm }: { slot: { dia: Date; hora: string }; onBack: () => void; onConfirm: () => void }) {
  const [v, setV] = useState<Record<string, string>>({});
  const [verba, setVerba] = useState('');
  const [tentou, setTentou] = useState(false);
  const faltando = CAMPOS.some((c) => (v[c.id] ?? '').trim().length < 2 && !(c.id === 'lojas' && (v[c.id] ?? '').trim())) || !verba;

  function enviar(e: React.FormEvent) {
    e.preventDefault();
    setTentou(true);
    if (!faltando) onConfirm();
  }

  return (
    <main className="sys min-h-[100dvh] bg-[#F3F4F6] pb-10 text-[#1F2328]">
      <header className="border-b border-black/5 bg-white px-5 py-3">
        <button onClick={onBack} className="text-[15px] font-medium text-[#2F5BEA]">
          Voltar
        </button>
      </header>
      <form onSubmit={enviar} className="px-5 pt-5">
        <h1 className="text-[1.4rem] font-semibold">Confirme seus dados</h1>
        <p className="mt-1 text-[#6B7280]">
          {fmtDia(slot.dia)}, {slot.hora}
        </p>
        <div className="mt-5 space-y-3">
          {CAMPOS.map((c) => (
            <label key={c.id} className="block">
              <span className="text-sm font-medium text-[#374151]">{c.label} *</span>
              <input
                type={c.type}
                value={v[c.id] ?? ''}
                onChange={(e) => setV({ ...v, [c.id]: e.target.value })}
                className={`mt-1 w-full rounded-lg border bg-white px-3 py-3 text-base focus:outline-none focus:ring-2 focus:ring-[#2F5BEA] ${tentou && (v[c.id] ?? '').trim().length < 1 ? 'border-[#DC2626]' : 'border-[#D1D5DB]'}`}
              />
            </label>
          ))}
          <label className="block">
            <span className="text-sm font-medium text-[#374151]">Verba anual de mídia *</span>
            <select value={verba} onChange={(e) => setVerba(e.target.value)} className={`mt-1 w-full rounded-lg border bg-white px-3 py-3 text-base ${tentou && !verba ? 'border-[#DC2626]' : 'border-[#D1D5DB]'}`}>
              <option value="">Selecione</option>
              <option>Até R$ 5 milhões</option>
              <option>De R$ 5 a 20 milhões</option>
              <option>De R$ 20 a 50 milhões</option>
              <option>Acima de R$ 50 milhões</option>
            </select>
          </label>
        </div>
        {tentou && faltando && <p className="mt-3 text-sm text-[#DC2626]">Preencha todos os campos obrigatórios.</p>}
        <button className="mt-6 w-full rounded-xl bg-[#2F5BEA] py-4 text-lg font-semibold text-white active:scale-[0.98]">Confirmar reunião</button>
        <p className="mt-4 text-center text-xs text-[#9CA3AF]">Demonstração: nada do que você digitar aqui é enviado ou salvo.</p>
      </form>
    </main>
  );
}

function Agendado({ slot, onBack }: { slot: { dia: Date; hora: string }; onBack: () => void }) {
  return (
    <main className="sys min-h-[100dvh] bg-[#F3F4F6] px-5 pt-12 text-[#1F2328]">
      <div className="rounded-2xl bg-white p-6">
        <p className="text-sm text-[#16A34A]">Reunião confirmada</p>
        <h1 className="mt-1 text-[1.5rem] font-semibold">Apresentação do Data Sync</h1>
        <p className="mt-2 text-lg">
          {fmtDia(slot.dia)}, {slot.hora}
        </p>
        <p className="mt-1 text-[#6B7280]">O convite foi enviado para o seu e-mail.</p>
      </div>
      <button onClick={onBack} className="mt-6 w-full rounded-xl bg-[#1F2328] py-4 text-lg font-semibold text-white active:scale-[0.98]">
        Voltar para a caixa de entrada
      </button>
    </main>
  );
}

function FimSheet({ onFinish, onBack }: { onFinish: () => void; onBack: () => void }) {
  return (
    <div className="sys fixed inset-0 z-50 flex items-end bg-black/45" onClick={onBack}>
      <div className="animate-rise w-full rounded-t-3xl bg-white px-5 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-6 text-[#1F2328]" onClick={(e) => e.stopPropagation()}>
        <i className="mx-auto mb-5 block h-1.5 w-10 rounded-full bg-[#D1D5DB]" />
        <p className="text-[1.35rem] font-semibold leading-snug">Mais alguma coisa nesta manhã?</p>
        <p className="mt-1.5 text-[16px] text-[#6B7280]">Você pode voltar para os e-mails ou encerrar a sua manhã.</p>
        <button onClick={onFinish} className="mt-5 w-full rounded-xl bg-[#1F2328] py-4 text-lg font-semibold text-white active:scale-[0.98]">
          Terminar minha manhã
        </button>
        <button onClick={onBack} className="mt-2 w-full rounded-xl border border-[#D1D5DB] py-4 text-lg font-semibold active:scale-[0.98]">
          Voltar para a caixa de entrada
        </button>
      </div>
    </div>
  );
}

function Perguntas({ grupo, onBack, onDone }: { grupo: Grupo; onBack: () => void; onDone: () => void }) {
  const [r, setR] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [erro, setErro] = useState('');
  const completo = PERGUNTAS.every((q) => r[q.id]);
  const emails = caixa(grupo).map((e) => ({ id: e.id, texto: e.assunto, de: e.de }));

  async function enviar() {
    if (!completo || busy) return;
    setBusy(true);
    setErro('');
    const res = await sendTeste({ etapa: 'respostas', ...r });
    setBusy(false);
    if (res.ok || res.code === 'fechado') return onDone();
    setErro(res.error ?? 'Não deu para enviar. Tente de novo.');
  }

  return (
    <main className="sys min-h-[100dvh] bg-[#F6F7F9] px-5 pb-10 pt-5 text-[#1F2328]">
      <button onClick={onBack} className="text-[15px] font-medium text-[#2F5BEA]">
        Voltar para a caixa de entrada
      </button>
      <h1 className="mt-4 text-[1.6rem] font-semibold leading-snug">Antes de ir, cinco perguntas rápidas</h1>
      <p className="mt-1 text-[15px] text-[#6B7280]">Responda como a pessoa da Farmalume. É anônimo e não existe resposta certa.</p>
      {PERGUNTAS.map((q, i) => (
        <section key={q.id} className="mt-7">
          <p className="text-lg font-semibold leading-snug">
            {i + 1}. {q.texto}
          </p>
          <div className="mt-3 grid gap-2">
            {(q.opcoes === 'emails' ? emails : q.opcoes.map((o) => ({ ...o, de: '' }))).map((o) => (
              <button
                key={o.id}
                onClick={() => setR({ ...r, [q.id]: o.id })}
                className={`rounded-xl border px-4 py-3 text-left text-[16px] leading-snug transition ${r[q.id] === o.id ? 'border-[#000050] bg-[#000050] text-white' : 'border-[#D1D5DB] bg-white'}`}
              >
                {o.de && <span className={`block text-[13px] ${r[q.id] === o.id ? 'text-white/70' : 'text-[#6B7280]'}`}>{o.de}</span>}
                <span className="font-medium">{o.texto}</span>
              </button>
            ))}
          </div>
        </section>
      ))}
      {erro && <p className="mt-4 text-[#DC2626]">{erro}</p>}
      <button onClick={() => void enviar()} disabled={!completo || busy} className="mt-8 w-full rounded-xl bg-[#1F2328] py-4 text-lg font-semibold text-white disabled:opacity-35">
        {busy ? 'Enviando' : 'Enviar respostas'}
      </button>
    </main>
  );
}

function Espera({ titulo }: { titulo: string }) {
  return (
    <main className="glow-bg flex min-h-[100dvh] flex-col justify-center px-7">
      <h1 className="font-display text-[2.4rem] font-semibold leading-[1.08]">{titulo}</h1>
      <p className="mt-4 text-xl leading-relaxed text-white/80">Segredo: não conte para ninguém o que apareceu no seu celular. Pode guardar o celular.</p>
    </main>
  );
}

function Bonus({ onVer, onFim }: { onVer: () => void; onFim: () => void }) {
  return (
    <main className="glow-bg flex min-h-[100dvh] flex-col justify-center px-7">
      <h1 className="font-display text-[2.3rem] font-semibold leading-[1.08]">Obrigado. Antes de guardar o celular:</h1>
      <p className="mt-4 text-xl leading-relaxed text-white/80">quer ver como seria um diagnóstico da Farmalume, cruzando a mídia com a venda das lojas?</p>
      <button onClick={onVer} className="mt-8 w-full rounded-2xl bg-lime py-5 font-display text-xl font-semibold text-ink-2 active:scale-[0.98]">
        Ver o diagnóstico
      </button>
      <button onClick={onFim} className="mt-2 w-full rounded-2xl py-4 text-lg text-white/60">
        Não, terminar
      </button>
      <p className="mt-6 text-white/55">Segredo: não conte para ninguém o que apareceu no seu celular.</p>
    </main>
  );
}

function Revelacao({ grupo, onRaioX }: { grupo: Grupo | null; onRaioX: () => void }) {
  return (
    <main className="glow-bg min-h-[100dvh] px-6 pb-10 pt-10">
      <p className="text-cyan">Revelação</p>
      <h1 className="mt-2 font-display text-[2.2rem] font-semibold leading-[1.08]">Metade da sala recebeu outro <span className="whitespace-nowrap">e-mail</span>.</h1>
      {grupo === 'A' && (
        <>
          <p className="mt-5 text-lg leading-relaxed text-white/85">
            Você recebeu o convite para uma reunião. A outra metade recebeu o Raio-X: um laudo da Farmalume em menos de um minuto, antes de qualquer conversa.
          </p>
          <button onClick={onRaioX} className="mt-8 w-full rounded-2xl bg-lime py-5 font-display text-xl font-semibold text-ink-2 active:scale-[0.98]">
            Ver o Raio-X da Farmalume
          </button>
        </>
      )}
      {grupo === 'B' && (
        <>
          <p className="mt-5 text-lg leading-relaxed text-white/85">Você recebeu o Raio-X. A outra metade recebeu este e-mail, que levava para um formulário e uma reunião daqui a {DIAS_ATE_REUNIAO} dias:</p>
          <div className="mt-5 rounded-2xl bg-white p-4 text-[#1F2328]">
            <p className="text-sm text-[#6B7280]">{EMAIL_A.de}</p>
            <p className="mt-0.5 font-semibold">{EMAIL_A.assunto}</p>
            <p className="mt-1 text-sm text-[#4B5563]">{EMAIL_A.previa}</p>
          </div>
          <a href="/raiox" className="mt-8 block w-full rounded-2xl bg-lime py-5 text-center font-display text-xl font-semibold text-ink-2 active:scale-[0.98]">
            Fazer o Raio-X de outra empresa
          </a>
        </>
      )}
      {!grupo && (
        <>
          <p className="mt-5 text-lg leading-relaxed text-white/85">Metade recebeu um convite para reunião e a outra metade recebeu o Raio-X. Veja como é o laudo:</p>
          <button onClick={onRaioX} className="mt-8 w-full rounded-2xl bg-lime py-5 font-display text-xl font-semibold text-ink-2 active:scale-[0.98]">
            Ver o Raio-X da Farmalume
          </button>
        </>
      )}
      <p className="mt-6 text-white/55">O resultado está no telão.</p>
    </main>
  );
}

