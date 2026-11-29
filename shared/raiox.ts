// Conteúdo do Raio-X ao vivo: quatro empresas fictícias, três problemas e um
// laudo pronto para cada combinação. Tudo aqui é público (vai para o celular).
// Os números são inventados para a demonstração e o app avisa isso na tela.

export type Empresa = {
  id: string;
  nome: string;
  tipo: string;
  resumo: string;
  verba: string;
  canais: { nome: string; pct: number }[];
  loja: number; // % da venda que acontece na loja física
  fontes: string[];
};

export type Problema = { id: string; titulo: string; detalhe: string };

export type Laudo = {
  nota: number; // 0 a 100: quanto da verba dá para ligar à venda hoje
  diagnostico: string;
  achados: { valor: string; texto: string }[];
  acao: string;
  impacto: string;
};

export const EMPRESAS: Empresa[] = [
  {
    id: 'farmalume',
    nome: 'Farmalume',
    tipo: 'Rede de farmácias',
    resumo: '380 lojas no Sudeste',
    verba: 'R$ 2,4 mi por mês',
    canais: [
      { nome: 'TV regional', pct: 35 },
      { nome: 'Meta', pct: 25 },
      { nome: 'Google', pct: 20 },
      { nome: 'Rádio e OOH', pct: 20 },
    ],
    loja: 83,
    fontes: ['Meta Ads', 'Google Ads', 'Plano de TV', 'Vendas por loja', 'App e e-commerce'],
  },
  {
    id: 'vellora',
    nome: 'Vellora',
    tipo: 'Marca de dermocosméticos',
    resumo: 'à venda em 6 mil farmácias',
    verba: 'R$ 1,6 mi por mês',
    canais: [
      { nome: 'Retail media', pct: 30 },
      { nome: 'Influenciadores', pct: 30 },
      { nome: 'Meta', pct: 25 },
      { nome: 'Google', pct: 15 },
    ],
    loja: 78,
    fontes: ['Retail media das redes', 'Meta Ads', 'Google Ads', 'Sell-out das redes', 'Painel de influenciadores'],
  },
  {
    id: 'calvenz',
    nome: 'Calvenz',
    tipo: 'Antigripal sem receita',
    resumo: 'vendas concentradas no inverno',
    verba: 'R$ 3,1 mi por mês',
    canais: [
      { nome: 'TV aberta', pct: 45 },
      { nome: 'Retail media', pct: 20 },
      { nome: 'Google', pct: 20 },
      { nome: 'Meta', pct: 15 },
    ],
    loja: 88,
    fontes: ['Plano de TV', 'Retail media das redes', 'Google Ads', 'Meta Ads', 'Sell-out das redes'],
  },
  {
    id: 'nutrivia',
    nome: 'Nutrivia',
    tipo: 'Vitaminas e suplementos',
    resumo: 'vende em farmácias e no próprio site',
    verba: 'R$ 900 mil por mês',
    canais: [
      { nome: 'Meta', pct: 40 },
      { nome: 'Google', pct: 25 },
      { nome: 'Retail media', pct: 20 },
      { nome: 'Influenciadores', pct: 15 },
    ],
    loja: 61,
    fontes: ['Meta Ads', 'Google Ads', 'Retail media das redes', 'Sell-out das redes', 'Loja virtual própria'],
  },
];

export const PROBLEMAS: Problema[] = [
  { id: 'balcao', titulo: 'Não sei qual mídia vende no balcão', detalhe: 'A maior parte da venda é na loja, e o relatório de mídia só mostra clique.' },
  { id: 'retail', titulo: 'O retail media cresce, mas não sei se traz venda nova', detalhe: 'A rede mostra vendas atribuídas, mas parte delas aconteceria de qualquer jeito.' },
  { id: 'verba', titulo: 'A verba é dividida pelo histórico', detalhe: 'Cada canal recebe o que recebeu no ano passado, sem comparar o retorno.' },
];

export const RESPOSTAS = [
  { id: 'sim', texto: 'Sim, quero conversar' },
  { id: 'talvez', texto: 'Talvez, quero ver com os nossos dados' },
  { id: 'nao', texto: 'Agora não' },
] as const;

export type RespostaId = (typeof RESPOSTAS)[number]['id'];

export const LAUDOS: Record<string, Record<string, Laudo>> = {
  farmalume: {
    balcao: {
      nota: 34,
      diagnostico: 'Só um terço da verba tem algum dado ligado à venda nas lojas.',
      achados: [
        { valor: '55%', texto: 'da verba (TV, rádio e OOH) não tem nenhum dado cruzado com a venda por loja.' },
        { valor: '+11%', texto: 'de venda nas lojas das cidades com TV regional, contra as cidades sem TV no mesmo mês.' },
        { valor: '9 em 10', texto: 'cliques do Google terminam em compra na loja, que o relatório de mídia não enxerga.' },
      ],
      acao: 'Tirar R$ 180 mil de OOH e levar para a TV regional nas 40 cidades que mais respondem.',
      impacto: 'Estimativa de +4% de venda nessas lojas no mês seguinte.',
    },
    retail: {
      nota: 41,
      diagnostico: 'A rede vende retail media, mas não usa o mesmo método para medir a própria mídia.',
      achados: [
        { valor: '62%', texto: 'das compras dos clientes impactados pelo app viriam de quem já comprava toda semana.' },
        { valor: '+7%', texto: 'foi o crescimento real das lojas com campanha, contra +3% das lojas parecidas sem campanha.' },
        { valor: '3 dias', texto: 'é o tempo médio entre ver o anúncio no app e comprar no balcão.' },
      ],
      acao: 'Separar 20 lojas como grupo de controle em toda campanha e mostrar o ganho real aos anunciantes.',
      impacto: 'Prova de resultado que pode justificar um preço maior no espaço de mídia da rede.',
    },
    verba: {
      nota: 29,
      diagnostico: 'A divisão da verba é a mesma de 2025, e a venda mudou de região.',
      achados: [
        { valor: '35%', texto: 'da verba vai para a TV regional, que explica cerca de 48% da venda incremental.' },
        { valor: '20%', texto: 'da verba vai para rádio e OOH, que explicam menos de 6% da venda incremental.' },
        { valor: '14', texto: 'lojas novas no interior de SP ainda não recebem nenhuma mídia local.' },
      ],
      acao: 'Mover R$ 240 mil de rádio e OOH para a TV regional e para a mídia local das 14 lojas novas.',
      impacto: 'Estimativa de +3,5% de venda total com a mesma verba.',
    },
  },
  vellora: {
    balcao: {
      nota: 38,
      diagnostico: 'A Vellora mede curtida e clique, mas 78% da venda acontece no balcão das redes.',
      achados: [
        { valor: '30%', texto: 'da verba está em influenciadores, sem nenhum dado de venda ligado a cada post.' },
        { valor: '+18%', texto: 'de venda no sell-out nas regiões onde as duas maiores criadoras publicaram.' },
        { valor: '4 de 10', texto: 'criadoras contratadas não movem a venda das lojas das regiões onde têm mais público.' },
      ],
      acao: 'Renovar só com as 6 criadoras que movem o sell-out e levar a verba das outras para o retail media.',
      impacto: 'Estimativa de +6% de sell-out no próximo trimestre.',
    },
    retail: {
      nota: 44,
      diagnostico: 'O retail media parece ótimo no relatório das redes, mas só parte da venda é nova.',
      achados: [
        { valor: 'R$ 9', texto: 'de venda atribuída para cada R$ 1, segundo o relatório das redes.' },
        { valor: 'R$ 3,40', texto: 'de venda nova para cada R$ 1, comparando com lojas sem campanha.' },
        { valor: '2 de 5', texto: 'redes entregam quase toda a venda nova; nas outras três a campanha só antecipa a compra.' },
      ],
      acao: 'Concentrar o retail media nas duas redes que trazem venda nova e renegociar as outras três.',
      impacto: 'Estimativa de R$ 210 mil a menos de verba no trimestre, com a mesma venda.',
    },
    verba: {
      nota: 31,
      diagnostico: 'A verba é dividida em partes quase iguais, e o retorno de cada canal é muito diferente.',
      achados: [
        { valor: '25%', texto: 'da verba vai para a Meta, que explica 11% da venda incremental.' },
        { valor: '30%', texto: 'da verba vai para o retail media, que explica 46% da venda incremental.' },
        { valor: 'abril', texto: 'é o mês de pico, mas a verba é igual nos 12 meses do ano.' },
      ],
      acao: 'Mover R$ 160 mil da Meta para o retail media e reforçar a verba entre março e maio.',
      impacto: 'Estimativa de +8% de sell-out com a mesma verba anual.',
    },
  },
  calvenz: {
    balcao: {
      nota: 27,
      diagnostico: 'Quase metade da verba está na TV aberta, que não tem nenhum dado ligado à venda.',
      achados: [
        { valor: '88%', texto: 'da venda acontece no balcão, e nenhum relatório de mídia chega até ela.' },
        { valor: '+22%', texto: 'de venda nas semanas em que o frio chega e a TV está no ar ao mesmo tempo.' },
        { valor: '2 semanas', texto: 'de TV no ar em junho, depois que o pico de gripe já tinha passado em 5 estados.' },
      ],
      acao: 'Ligar a TV pela temperatura e pelos casos de gripe de cada região, e não por um calendário fixo.',
      impacto: 'Estimativa de R$ 400 mil de TV a menos na temporada, com a mesma venda.',
    },
    retail: {
      nota: 36,
      diagnostico: 'O retail media antecipa a compra de quem ia comprar de qualquer forma.',
      achados: [
        { valor: '70%', texto: 'das vendas atribuídas ao retail media são de clientes que já compravam Calvenz.' },
        { valor: '+2%', texto: 'de venda nova nas lojas com campanha durante o pico, contra +9% antes do pico.' },
        { valor: '5', texto: 'semanas antes do frio é quando o retail media mais traz cliente novo.' },
      ],
      acao: 'Trazer 60% da verba de retail media para as 5 semanas antes do inverno.',
      impacto: 'Estimativa de +5% de clientes novos na temporada.',
    },
    verba: {
      nota: 33,
      diagnostico: 'A verba segue o calendário do ano passado, e a gripe chegou mais cedo em 2026.',
      achados: [
        { valor: '45%', texto: 'da verba está em TV aberta nacional, mas a gripe chega em semanas diferentes em cada região.' },
        { valor: '3 estados', texto: 'do Sul respondem por 31% da venda e recebem 12% da verba.' },
        { valor: '20%', texto: 'da verba vai para o Google, que explica 26% da venda incremental.' },
      ],
      acao: 'Trocar R$ 500 mil de TV nacional por TV regional no Sul e mais Google nas semanas de pico.',
      impacto: 'Estimativa de +6% de venda na temporada com a mesma verba.',
    },
  },
  nutrivia: {
    balcao: {
      nota: 46,
      diagnostico: 'A Nutrivia mede bem o próprio site, mas 61% da venda está nas farmácias.',
      achados: [
        { valor: '40%', texto: 'da verba está na Meta, medida só pelas vendas do site.' },
        { valor: '+13%', texto: 'de venda nas farmácias das cidades com mais anúncios da Meta, que o relatório não mostra.' },
        { valor: '1 em 3', texto: 'clientes vê o anúncio, pesquisa o preço no site e compra na farmácia.' },
      ],
      acao: 'Medir a Meta pela venda total (site e farmácia) e manter a verba que hoje seria cortada.',
      impacto: 'Evita um corte que derrubaria cerca de 5% da venda nas farmácias.',
    },
    retail: {
      nota: 49,
      diagnostico: 'O retail media funciona bem em vitaminas infantis e mal no resto da linha.',
      achados: [
        { valor: 'R$ 4,10', texto: 'de venda nova para cada R$ 1 em vitaminas infantis.' },
        { valor: 'R$ 1,20', texto: 'de venda nova para cada R$ 1 em colágeno, que leva metade da verba de retail media.' },
        { valor: '60%', texto: 'das compras de colágeno atribuídas viriam de clientes que já compram no site.' },
      ],
      acao: 'Levar a verba de retail media do colágeno para as vitaminas infantis.',
      impacto: 'Estimativa de +9% de venda nas farmácias com a mesma verba.',
    },
    verba: {
      nota: 42,
      diagnostico: 'A divisão da verba favorece o site, que é a menor parte da venda.',
      achados: [
        { valor: '65%', texto: 'da verba (Meta e Google) é otimizada para venda no site, que é 39% do faturamento.' },
        { valor: '20%', texto: 'da verba vai para o retail media, que explica 37% da venda incremental.' },
        { valor: '15%', texto: 'da verba vai para influenciadores, sem nenhuma medição de venda.' },
      ],
      acao: 'Mover R$ 90 mil da Meta para o retail media e testar dois criadores com cupom por farmácia.',
      impacto: 'Estimativa de +7% de venda total com a mesma verba.',
    },
  },
};

export const empresaIds = EMPRESAS.map((e) => e.id);
export const problemaIds = PROBLEMAS.map((p) => p.id);
export const respostaIds: string[] = RESPOSTAS.map((r) => r.id);
