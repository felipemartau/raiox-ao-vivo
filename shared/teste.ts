// Teste A/B ao vivo: a caixa de entrada, os dois e-mails da WPP e as perguntas finais.
// Público (vai para o celular). Pessoas, empresas e números são fictícios.

export type Grupo = 'A' | 'B';
export type Fase = 'aberto' | 'fechado' | 'revelado';

export type Email = {
  id: string;
  de: string;
  assunto: string;
  previa: string;
  hora: string;
  corpo: string[];
  wpp?: boolean;
};

export const PERSONA = {
  cargo: 'Diretor(a) de marketing',
  empresa: 'Farmalume',
  linhas: ['Rede de 380 farmácias no Sudeste', 'R$ 2,4 milhões por mês em mídia', 'Meta do ano: vender mais nas lojas sem aumentar a verba'],
  aviso: 'Você nunca trabalhou com a WPP Media e não sabe o que é o Data Sync. Responda como essa pessoa responderia.',
};

const outros: Email[] = [
  {
    id: 'ceo',
    de: 'Ana Ribeiro, CEO',
    assunto: 'Resultado de outubro até as 11h',
    previa: 'Preciso dos números de mídia de outubro antes do conselho.',
    hora: '8:52',
    corpo: ['Bom dia.', 'Preciso dos números de mídia de outubro antes da reunião do conselho, às 11h. Inclua quanto cada canal trouxe de venda.', 'Ana'],
  },
  {
    id: 'ti',
    de: 'Suporte de TI',
    assunto: 'Sua senha expira em 3 dias',
    previa: 'Troque a sua senha para não perder o acesso aos sistemas.',
    hora: '8:40',
    corpo: ['Sua senha de rede expira em 3 dias. Troque pelo portal interno para não perder o acesso aos sistemas.'],
  },
  {
    id: 'promo',
    de: 'Liderança Pro',
    assunto: '70% de desconto no curso de liderança',
    previa: 'Só hoje: o curso que vai mudar a sua carreira.',
    hora: '8:31',
    corpo: ['Só hoje: 70% de desconto no curso que já formou 12 mil líderes. Garanta a sua vaga.'],
  },
  {
    id: 'grafica',
    de: 'Gráfica Ponto',
    assunto: 'Orçamento dos materiais de gôndola',
    previa: 'Segue o orçamento revisado para as 380 lojas.',
    hora: 'Ontem',
    corpo: ['Olá, segue o orçamento revisado dos materiais de gôndola para as 380 lojas. Prazo de entrega de 15 dias após a aprovação.'],
  },
  {
    id: 'rh',
    de: 'Recursos Humanos',
    assunto: 'Lembrete: avaliação de desempenho',
    previa: 'O prazo para avaliar o seu time termina na sexta.',
    hora: 'Ontem',
    corpo: ['O prazo para preencher a avaliação de desempenho do seu time termina na sexta-feira.'],
  },
  {
    id: 'forum',
    de: 'Fórum Varejo Farma',
    assunto: 'Convite: Fórum Varejo Farma 2027',
    previa: 'Garanta a sua inscrição com valor promocional.',
    hora: 'Sex',
    corpo: ['O Fórum Varejo Farma 2027 acontece em março, em São Paulo. Inscrições com valor promocional até o fim do mês.'],
  },
  {
    id: 'banco',
    de: 'Banco Atlas Empresas',
    assunto: 'Seu extrato mensal está disponível',
    previa: 'Acesse o internet banking para ver o extrato.',
    hora: 'Sex',
    corpo: ['O extrato mensal da conta empresarial está disponível no internet banking.'],
  },
];

export const EMAIL_A: Email = {
  id: 'wpp',
  wpp: true,
  de: 'Mariana Costa, WPP Media',
  assunto: 'Data Sync: podemos marcar 30 minutos?',
  previa: 'Gostaria de apresentar a nossa plataforma de dados para a Farmalume.',
  hora: '8:47',
  corpo: [
    'Olá, tudo bem?',
    'Sou consultora da WPP Media e gostaria de apresentar o Data Sync, a nossa plataforma que integra mais de 60 fontes de dados de marketing.',
    'Podemos marcar 30 minutos para eu mostrar como ele pode ajudar a Farmalume?',
    'Abraço, Mariana',
  ],
};

export const EMAIL_B: Email = {
  id: 'wpp',
  wpp: true,
  de: 'Mariana Costa, WPP Media',
  assunto: 'Encontramos R$ 180 mil por mês na mídia da Farmalume',
  previa: 'Cruzamos a sua mídia com a venda das 380 lojas. Veja onde está esse dinheiro.',
  hora: '8:47',
  corpo: [
    'Olá, tudo bem?',
    'Cruzamos o plano de mídia da Farmalume com a venda das 380 lojas e encontramos um padrão que nenhum relatório de mídia mostra: cerca de R$ 180 mil por mês estão em canais que não movem a venda no balcão.',
    'Separei o diagnóstico para você. Escolha o problema que mais pesa hoje e veja onde está esse dinheiro em menos de 1 minuto.',
    'Abraço, Mariana',
  ],
};

/** Caixa de entrada na ordem em que aparece: o e-mail da WPP fica no meio, sem destaque. */
export function caixa(grupo: Grupo): Email[] {
  const wpp = grupo === 'A' ? EMAIL_A : EMAIL_B;
  return [outros[0], outros[1], wpp, outros[2], outros[3], outros[4], outros[5], outros[6]];
}

/** Agendamento do grupo A: o primeiro horário livre é daqui a 9 dias. */
export const DIAS_ATE_REUNIAO = 9;

export const PERGUNTAS = {
  novo: {
    texto: 'O e-mail da WPP Media te mostrou algo novo sobre a Farmalume?',
    opcoes: [
      { id: 'sim', texto: 'Sim' },
      { id: 'nao', texto: 'Não' },
      { id: 'naoabri', texto: 'Não abri esse e-mail' },
    ],
  },
  faz: {
    texto: 'Só pelo que você viu nos e-mails, o que o Data Sync faz?',
    opcoes: [
      { id: 'cruza', texto: 'Cruza mídia e vendas para mostrar o que a mídia vende' },
      { id: 'compra', texto: 'Compra espaço de mídia nas redes de farmácia' },
      { id: 'cria', texto: 'Cria campanhas e anúncios para a marca' },
      { id: 'naosei', texto: 'Não sei dizer' },
    ],
    certa: 'cruza',
  },
  passo: {
    texto: 'Qual seria o seu próximo passo com a WPP Media?',
    opcoes: [
      { id: 'agora', texto: 'Falar com eles esta semana' },
      { id: 'depois', texto: 'Ver depois' },
      { id: 'ignorar', texto: 'Ignorar' },
    ],
  },
} as const;

export type Respostas = { novo: string; faz: string; passo: string };

export type GrupoView = {
  n: number;
  abriram: number; // abriram o e-mail da WPP
  valor: number; // B: viram o laudo (A só vê valor na reunião)
  passo: number; // deram o próximo passo: A marcou a reunião, B pediu o laudo com os próprios dados
  terminaram: number; // responderam as perguntas
  novo: number; // "mostrou algo novo" = sim
  acertou: number; // acertaram o que o Data Sync faz
  agora: number; // falar esta semana
  depois: number;
  ignorar: number;
  segundosAteValor: number | null; // mediana, do e-mail aberto até o valor
};

export type TesteView = { fase: Fase; participantes: number; A: GrupoView; B: GrupoView };
