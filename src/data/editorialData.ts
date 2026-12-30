import type {
  Article,
  MagazineIssue,
  NavItem,
  SectionCategory,
} from '../types/editorial';
import coverHeroImg from '../assets/images/monarch_cover_hero_1797725232174.jpg';
import maisonCoutureImg from '../assets/images/editorial_maison_couture_1797725231214.jpg';
import galaSocietyImg from '../assets/images/editorial_gala_society_1797725230786.jpg';
import architectureLuxuryImg from '../assets/images/editorial_architecture_luxury_1797725230887.jpg';
import watchBusinessImg from '../assets/images/editorial_watch_business_1797725232105.jpg';
import cultureGalleryImg from '../assets/images/editorial_culture_gallery_1797725231995.jpg';

export { BRAND_SIGNATURE, MANDATORY_DISCLAIMER } from '../types/editorial';

// Exact generated editorial photography assets (bundled with Vite base path)
export const EDITORIAL_IMAGES = {
  coverHero: coverHeroImg,
  maisonCouture: maisonCoutureImg,
  galaSociety: galaSocietyImg,
  architectureLuxury: architectureLuxuryImg,
  watchBusiness: watchBusinessImg,
  cultureGallery: cultureGalleryImg,
} as const;

export const MAIN_NAV_ITEMS: NavItem[] = [
  { label: 'INÍCIO', path: '/' },
  { label: 'MODA', path: '/section/fashion', category: 'fashion' },
  { label: 'LUXO', path: '/section/luxury', category: 'luxury' },
  { label: 'NEGÓCIOS', path: '/section/business', category: 'business' },
  { label: 'SOCIEDADE', path: '/section/society', category: 'society' },
  { label: 'ESTILO DE VIDA', path: '/section/lifestyle', category: 'lifestyle' },
  { label: 'CULTURA', path: '/section/culture', category: 'culture' },
  { label: 'EVENTOS', path: '/section/events', category: 'events' },
  { label: 'PESSOAS', path: '/section/people', category: 'people' },
  { label: 'ACERVO', path: '/archive' },
];

export const SECTION_METADATA: Record<
  SectionCategory,
  { title: string; subtitle: string; description: string }
> = {
  fashion: {
    title: 'Moda',
    subtitle: 'Alta-Costura, Alfaiataria & Ateliês',
    description:
      'Cobertura fictícia das casas históricas, silhuetas de inverno e o novo vocabulário da elegância discreta no universo Aurelia.',
  },
  luxury: {
    title: 'Luxo',
    subtitle: 'Arquitetura Privada, Alta Relojoaria & Objetos Raros',
    description:
      'Residências monumentais, patrimônio material e ofícios de exceção imaginados para a narrativa editorial MONARCH.',
  },
  business: {
    title: 'Negócios',
    subtitle: 'Capital Silencioso, Fundações & Sucessão',
    description:
      'Análises fictícias de holdings familiares, mecânica de mercado e estratégias de longevidade corporativa.',
  },
  society: {
    title: 'Sociedade',
    subtitle: 'Salões, Protocolo & Crônica Social',
    description:
      'Os bastidores imaginários das temporadas de gala, alianças culturais e linhagens contemporâneas.',
  },
  lifestyle: {
    title: 'Estilo de Vida',
    subtitle: 'Refúgios, Mesas & Rituais de Tempo',
    description:
      'O ritmo sereno de propriedades costeiras, bibliotecas particulares e hospitalidade sob medida.',
  },
  culture: {
    title: 'Cultura',
    subtitle: 'Arte Contemporânea, Escultura & Ensaios',
    description:
      'Fundações privadas, coleções em destaque e conversas sobre preservação estética e memória.',
  },
  events: {
    title: 'Eventos',
    subtitle: 'Temporada, Vernissages & Galas Beneficentes',
    description:
      'O calendário fictício dos encontros mais aguardados do outono e inverno em Aurelia e Nova Valen.',
  },
  people: {
    title: 'Pessoas',
    subtitle: 'Retratos, Vozes & Diretores Criativos',
    description:
      'Perfis e entrevistas exclusivas com personagens originais do universo de RPG MONARCH.',
  },
};

export const ARTICLES: Article[] = [
  {
    slug: 'silencio-estrutural-casa-valmont',
    title: 'O Silêncio Estrutural da Casa Valmont',
    subtitle:
      'Como o ateliê fictício de Aurelia abandonou o excesso ornamental para redefinir a alfaiataria de inverno com lã marfim e corte arquitetônico.',
    category: 'fashion',
    categoryLabel: 'Moda',
    author: 'Camille Laurent',
    date: '14 de Dezembro de 2026',
    readTime: '6 min de leitura',
    image: EDITORIAL_IMAGES.coverHero,
    imageAlt:
      'Retrato editorial de mulher em casaco escultural de lã marfim junto a colunas neoclássicas',
    imageCaption:
      'Fig. 01 — Estudo de inverno em lã dupla marfim e broche em latão envelhecido. Arquivo fictício MONARCH.',
    featured: true,
    isSpecialFeature: true,
    excerpt:
      'Sem logotipos ostensivos nem bordados de efeito imediato, a temporada inaugural da Casa Valmont aposta na precisão da sombra e no caimento absoluto.',
    paragraphs: [
      'A verdadeira mudança de estação raramente anuncia sua chegada com ruído. Nos salões superiores da Rua Saint-Honoré — endereço fictício que concentra os principais ateliês de Aurelia —, a apresentação fechada da Casa Valmont começou antes mesmo da abertura das cortinas: apenas doze cadeiras de madeira escura, nenhuma música de fundo e o cheiro leve de lã úmida recém-passada.',
      'A coleção parte de uma pergunta simples e exigente: o que resta de uma peça de alta-costura quando se remove tudo aquilo que busca apenas atenção imediata? Sob a direção criativa de Helena Valmont, personagem central desta edição demonstrativa, o casaco deixa de ser abrigo para tornar-se arquitetura móvel.',
      'Ombros esculpidos com entretela artesanal sustentam silhuetas em tom marfim e obsidiana. Pequenos pontos de ouro envelhecido aparecem apenas onde o olhar demora a chegar — no fecho interno de um punho, no broche fosco sobre a lapela, na costura dupla que acompanha o movimento do andar.',
      'Para os colecionadores e personagens do universo de RPG que frequentam as crônicas de MONARCH, o gesto sinaliza um deslocamento mais amplo: a autoridade contemporânea não se mede pela exuberância do gesto, mas pelo domínio do tempo necessário para fabricar algo irrepetível.',
    ],
    pullQuote: {
      text: '“Quando uma roupa precisa gritar para ser percebida, ela já perdeu a conversa antes mesmo de entrar no salão.”',
      attribution: 'Helena Valmont, em conversa fictícia para a Edição 001',
    },
    credits: [
      { role: 'Texto', name: 'Camille Laurent' },
      { role: 'Fotografia Editorial', name: 'Arquivo Visual MONARCH' },
      { role: 'Direção de Arte', name: 'Rafael Mendes' },
      { role: 'Universo', name: 'Aurelia · Conteúdo Fictício de RPG' },
    ],
    issueSlug: 'edition-001',
  },
  {
    slug: 'bastidores-do-atelie-de-alta-costura',
    title: 'Quarenta Horas em Seda Crua: Dentro do Ateliê',
    subtitle:
      'Um registro fotográfico dos cortes, provas em moulage e gestos herdados que sustentam cada vestido de gala antes da noite de estreia.',
    category: 'fashion',
    categoryLabel: 'Moda',
    author: 'Beatriz Nogueira',
    date: '11 de Dezembro de 2026',
    readTime: '5 min de leitura',
    image: EDITORIAL_IMAGES.maisonCouture,
    imageAlt:
      'Vestido de seda crua drapeado em manequim de linho dentro de ateliê de pedra iluminado por janelas altas',
    imageCaption:
      'Fig. 02 — Etapa intermediária de moulage sobre manequim de linho natural na oficina principal.',
    excerpt:
      'Entre tesouras de latão e retalhos de seda sem tingimento, o tempo obedece às leis da costura manual e da luz natural da tarde.',
    paragraphs: [
      'Às quatro da tarde, quando a luz oblíqua atravessa as janelas arqueadas do quarto andar, o ateliê entra em seu momento mais honesto. Nenhum esboço no papel consegue prever o peso real de quatro metros de seda crua quando o tecido encontra o ar.',
      'As modelistas trabalham diretamente sobre o manequim em linho natural, prendendo alfinetes com cadência quase musical. Cada prega é desfeita e refeita até que a linha pareça nascer espontaneamente do corpo.',
      'Numa cultura digital acelerada, preservar um processo que recusa atalhos tornou-se o maior gesto de luxo imaginável — e o eixo simbólico que atravessa toda a narrativa editorial de MONARCH.',
    ],
    credits: [
      { role: 'Reportagem', name: 'Beatriz Nogueira' },
      { role: 'Pesquisa de Indumentária', name: 'Clara Monteiro' },
      { role: 'Fotografia', name: 'Acervo Demonstrativo MONARCH' },
    ],
    issueSlug: 'edition-001',
  },
  {
    slug: 'o-novo-codigo-da-alta-sociedade',
    title: 'O Novo Código da Alta Sociedade de Aurelia',
    subtitle:
      'Protocolo, discrição e filantropia discreta: como a temporada de galas abandonou a exibição excessiva em favor de alianças culturais duradouras.',
    category: 'society',
    categoryLabel: 'Sociedade',
    author: 'Henrique Alencar',
    date: '09 de Dezembro de 2026',
    readTime: '6 min de leitura',
    image: EDITORIAL_IMAGES.galaSociety,
    imageAlt:
      'Gala black-tie em salão neoclássico iluminado por candelabros e lustres de cristal',
    imageCaption:
      'Fig. 03 — Salão dos Arcos durante a noite de abertura do calendário beneficente fictício.',
    isSpecialFeature: true,
    excerpt:
      'Os convites continuam raros, mas os critérios mudaram: hoje o prestígio se conquista nos conselhos de fundações e em conversas que não chegam aos murmúrios públicos.',
    paragraphs: [
      'A lista da abertura do inverno no Salão dos Arcos costumava ser disputada com a urgência de uma negociação diplomática. Neste ano, contudo, a surpresa não estava em quem atravessou o tapete de pedra escura, mas na atmosfera serena da noite.',
      'Poucas mesas, iluminação quase exclusiva de candelabros e um programa musical breve permitiram que os convidados retomassem uma arte quase esquecida: conversar sem pressa. Empresários, patronos de museus e herdeiros fictícios do universo Aurelia dividiam espaço em igual sobriedade.',
      'Nos bastidores, comenta-se que as famílias tradicionais estão reescrevendo seus estatutos de representação. Em vez de patrocinar eventos efêmeros, preferem financiar bolsas de restauro, bibliotecas independentes e arquivos históricos.',
    ],
    pullQuote: {
      text: '“O verdadeiro acesso nunca dependeu de estar visível, mas de permanecer relevante quando as luzes se apagam.”',
      attribution: 'Crônica Social — Edição 001',
    },
    credits: [
      { role: 'Crônica', name: 'Henrique Alencar' },
      { role: 'Edição de Texto', name: 'Sofia Andrade' },
    ],
    issueSlug: 'edition-001',
  },
  {
    slug: 'arquitetura-da-luz-villa-travertino',
    title: 'Arquitetura da Luz: A Residência do Espelho D’Água',
    subtitle:
      'Travertino bruto, bronze patinado e uma biblioteca de pé-direito duplo compõem o refúgio fictício mais comentado da temporada.',
    category: 'luxury',
    categoryLabel: 'Luxo',
    author: 'Eduardo Vasconcelos',
    date: '06 de Dezembro de 2026',
    readTime: '7 min de leitura',
    image: EDITORIAL_IMAGES.architectureLuxury,
    imageAlt:
      'Residência minimalista em travertino e bronze ao entardecer refletida em espelho d’água cercado por ciprestes',
    imageCaption:
      'Fig. 04 — Fachada leste da residência fictícia Villa Solis ao crepúsculo.',
    isSpecialFeature: true,
    excerpt:
      'Projetada para dialogar com o silêncio do entardecer, a casa substitui o excesso de metros quadrados por proporção precisa e horizontes desimpedidos.',
    paragraphs: [
      'Vista da margem sul, a Villa Solis parece flutuar sobre uma lâmina negra de água parada. Construída com blocos de travertino natural e um volume suspenso em bronze escurecido, a propriedade foi concebida no universo de MONARCH como um santuário para leitura e diplomacia privada.',
      'No interior, não há paredes que disputem protagonismo com as estantes. A biblioteca de pé-direito duplo abriga mais de seis mil volumes fictícios de arquitetura, história da arte e crônicas marítimas, iluminados por uma luz âmbar cuidadosamente calibrada para o fim da tarde.',
      'Os ciprestes enfileirados funcionam como metrônomo visual: conduzem o olhar até o horizonte e lembram que o maior luxo espacial continua sendo a ausência de interrupção.',
    ],
    credits: [
      { role: 'Arquitetura & Texto', name: 'Eduardo Vasconcelos' },
      { role: 'Curadoria Espacial', name: 'Mariana Costa' },
    ],
    issueSlug: 'edition-001',
  },
  {
    slug: 'a-economia-da-paciencia-relojoaria',
    title: 'A Economia da Paciência: Fundações e Tempo Longo',
    subtitle:
      'Por que os escritórios familiares fictícios da nova geração estão trocando liquidez imediata por ativos artesanais, arte e alta relojoaria independente.',
    category: 'business',
    categoryLabel: 'Negócios',
    author: 'Lucas Ferraz',
    date: '03 de Dezembro de 2026',
    readTime: '5 min de leitura',
    image: EDITORIAL_IMAGES.watchBusiness,
    imageAlt:
      'Relógio clássico dourado de pulseira preta ao lado de caneta-tinteiro e livro de linho sobre mármore travertino',
    imageCaption:
      'Fig. 05 — Objetos de estudo editorial: relógio mecânico ultrafino, caneta-tinteiro e livro-razão em linho.',
    excerpt:
      'Em um cenário de ciclos voláteis, medir sucesso em décadas — e não em trimestres — virou a principal assinatura estratégica das grandes casas.',
    paragraphs: [
      'Sobre a mesa de travertino do conselho fictício da Holding Nordstern, o relatório anual ainda é encadernado em linho cru. Não se trata de nostalgia decorativa, mas de um lembrete físico: decisões tomadas para atravessar gerações exigem leitura vagarosa.',
      'As alocações contemporâneas privilegiam ofícios escassos — da relojoaria mecânica sem produção em série às editoras de arte e propriedades históricas restauradas.',
      'A tese compartilhada por diretores e conselheiros nesta reportagem é direta: o valor mais difícil de copiar no século XXI continua sendo a reputação construída com consistência.',
    ],
    credits: [
      { role: 'Análise Editorial', name: 'Lucas Ferraz' },
      { role: 'Pesquisa', name: 'Gabriel Peixoto' },
    ],
    issueSlug: 'edition-001',
  },
  {
    slug: 'mecenato-silencioso-fundacao-bellmont',
    title: 'Mecenato Silencioso na Fundação Bellmont',
    subtitle:
      'A nova sala de esculturas em alabastro reafirma o papel das coleções privadas na preservação do silêncio e da contemplação urbana.',
    category: 'culture',
    categoryLabel: 'Cultura',
    author: 'Clara Monteiro',
    date: '01 de Dezembro de 2026',
    readTime: '6 min de leitura',
    image: EDITORIAL_IMAGES.cultureGallery,
    imageAlt:
      'Escultura monumental em alabastro iluminada por feixe diagonal de luz solar em galeria minimalista',
    imageCaption:
      'Fig. 06 — Ala norte da Fundação Bellmont durante o período de abertura privada.',
    excerpt:
      'Em vez de galerias superlotadas, o pavilhão propõe encontros de trinta minutos com uma única obra sob luz zenital natural.',
    paragraphs: [
      'Na ala norte da Fundação Bellmont, a arquitetura trabalha a serviço de uma única peça por sala. Esculpida em alabastro translúcido, a obra central altera sua densidade conforme o avanço do sol sobre o pátio interno.',
      'Os visitantes entram em pequenos grupos e em silêncio absoluto. Sem telas interativas nem placas excessivas, a experiência devolve ao olhar a responsabilidade de interpretar forma, sombra e matéria.',
      'Para o panorama cultural fictício desta edição, a fundação estabelece um novo padrão para o colecionismo responsável: abrir espaço para que a beleza exista sem pressa.',
    ],
    credits: [
      { role: 'Ensaio', name: 'Clara Monteiro' },
      { role: 'Curadoria Fictícia', name: 'Fundação Bellmont' },
    ],
    issueSlug: 'edition-001',
  },
  {
    slug: 'o-ritual-da-hospitalidade-silenciosa',
    title: 'O Ritual da Hospitalidade Silenciosa',
    subtitle:
      'De bibliotecas particulares a refeições sem cardápio fixo: como o luxo residencial redefiniu o conceito de bem receber.',
    category: 'lifestyle',
    categoryLabel: 'Estilo de Vida',
    author: 'Sofia Andrade',
    date: '28 de Novembro de 2026',
    readTime: '4 min de leitura',
    image: EDITORIAL_IMAGES.architectureLuxury,
    imageAlt: 'Interior iluminado de biblioteca e sala de estar minimalista',
    imageCaption:
      'Fig. 07 — Sala de leitura aberta para o espelho d’água ao entardecer.',
    excerpt:
      'Receber bem hoje significa antecipar o silêncio desejado pelo hóspede e preservar o tempo livre como o ativo mais valioso da casa.',
    paragraphs: [
      'O melhor anfitrião raramente é o que mais aparece na sala. Nas propriedades descritas no dossiê de lifestyle de MONARCH, a hospitalidade se revela em detalhes discretos: a temperatura da sala de leitura, a escolha exata de uma edição esgotada sobre a mesa de cabeceira e a ausência de horários rígidos.',
      'O novo luxo doméstico afasta-se do excesso cenográfico para abraçar materiais que envelhecem com dignidade — pedra, linho lavado, madeira maciça e luz natural.',
    ],
    credits: [
      { role: 'Texto', name: 'Sofia Andrade' },
      { role: 'Edição', name: 'Rafael Mendes' },
    ],
    issueSlug: 'edition-001',
  },
  {
    slug: 'calendario-de-galas-e-vernissages',
    title: 'Temporada de Outono-Inverno: Os Encontros Essenciais',
    subtitle:
      'Três noites de abertura, um jantar em prol do arquivo de restauro e o vernissage que inaugura o ciclo cultural de Aurelia.',
    category: 'events',
    categoryLabel: 'Eventos',
    author: 'Henrique Alencar',
    date: '25 de Novembro de 2026',
    readTime: '4 min de leitura',
    image: EDITORIAL_IMAGES.galaSociety,
    imageAlt: 'Ambiente noturno de gala em salão clássico iluminado',
    imageCaption:
      'Fig. 08 — Registro de preparação do salão principal para a gala de encerramento do ano.',
    excerpt:
      'Um roteiro fictício dos convites mais disputados da temporada, reunindo música de câmara, artes visuais e mesas restritas.',
    paragraphs: [
      'O calendário social deste encerramento de ano privilegia encontros intimistas em espaços históricos. Do concerto de abertura sob luz de velas à prévia reservada da Fundação Bellmont, a agenda prioriza qualidade de conversa e rigor curatorial.',
      'Todas as datas, instituições e anfitriões pertencem ao universo narrativo fictício de MONARCH Digital Magazine.',
    ],
    credits: [
      { role: 'Curadoria de Agenda', name: 'Henrique Alencar' },
      { role: 'Produção Editorial', name: 'Equipe MONARCH' },
    ],
    issueSlug: 'edition-001',
  },
  {
    slug: 'entrevista-elena-moreau-maison-lepoque',
    title: 'Elena Moreau: “Elegância É Saber O Que Retirar”',
    subtitle:
      'À frente da fictícia Maison L’Époque, a diretora criativa fala sobre disciplina, memória familiar e o futuro da alta-costura independente.',
    category: 'people',
    categoryLabel: 'Pessoas',
    author: 'Camille Laurent',
    date: '22 de Novembro de 2026',
    readTime: '6 min de leitura',
    image: EDITORIAL_IMAGES.coverHero,
    imageAlt: 'Retrato editorial sereno em salão neoclássico com luz natural',
    imageCaption:
      'Fig. 09 — Retrato de capa para a entrevista central da Edição 001.',
    excerpt:
      'Em uma tarde chuvosa de outono, a diretora criativa recebeu nossa equipe para refletir sobre sobriedade, formação de jovens artesãos e permanência.',
    paragraphs: [
      'Elena Moreau não carrega pressa nas respostas. Sentada próxima à janela principal do salão de provas, observa primeiro o caimento da luz sobre a mesa de trabalho antes de escolher cada frase.',
      'Formada em arquitetura antes de assumir a direção artística da casa fictícia Maison L’Époque, defende que vestir-se é uma extensão direta da maneira como alguém habita o espaço.',
      '“Se uma criação só funciona sob o clarão de uma fotografia rápida, ela pertence ao entretenimento passageiro, não à moda”, conclui com calma.',
    ],
    pullQuote: {
      text: '“Não desenhamos para a próxima semana. Desenhamos para o dia em que alguém abrir um guarda-roupa daqui a vinte anos.”',
      attribution: 'Elena Moreau · Personagem fictícia de RPG',
    },
    credits: [
      { role: 'Entrevista', name: 'Camille Laurent' },
      { role: 'Fotografia', name: 'Arquivo Demonstrativo MONARCH' },
    ],
    issueSlug: 'edition-001',
  },
];

const EDITION_001_TOC = [
  {
    pageNumber: 2,
    section: 'Apresentação',
    title: 'Carta ao Leitor & Universo RPG',
    subtitle: 'Boas-vindas à primeira edição demonstrativa',
  },
  {
    pageNumber: 4,
    section: 'Editorial',
    title: 'A Nova Cartografia da Elegância',
    subtitle: 'Por que o silêncio tornou-se a assinatura do luxo',
  },
  {
    pageNumber: 5,
    section: 'Fashion',
    title: 'Casa Valmont: O Silêncio Têxtil',
    subtitle: 'Lã marfim, moulage e corte arquitetônico',
  },
  {
    pageNumber: 6,
    section: 'People',
    title: 'Entrevista: Elena Moreau',
    subtitle: 'Disciplina, tempo e permanência na Maison L’Époque',
  },
  {
    pageNumber: 7,
    section: 'Editorial Visual',
    title: 'Arquitetura da Luz',
    subtitle: 'Estudo fotográfico na Villa Solis',
  },
  {
    pageNumber: 8,
    section: 'Society & Business',
    title: 'O Novo Código da Alta Sociedade',
    subtitle: 'Gala dos Arcos e a economia da paciência',
  },
  {
    pageNumber: 9,
    section: 'Culture',
    title: 'Mecenato na Fundação Bellmont',
    subtitle: 'Alabastro, sombra e contemplação privada',
  },
  {
    pageNumber: 10,
    section: 'Contracapa',
    title: 'Colofão & Aviso Editorial',
    subtitle: 'Créditos e nota obrigatória da publicação fictícia',
  },
];

export const MAGAZINE_ISSUES: MagazineIssue[] = [
  {
    slug: 'edition-001',
    number: 'EDIÇÃO 001',
    title: 'The Quiet Architecture of Power',
    subtitle: 'A edição inaugural demonstrativa — moda, sociedade, negócios e cultura.',
    season: 'Dezembro · Inverno',
    year: 2026,
    published: true,
    isCurrent: true,
    coverImage: EDITORIAL_IMAGES.coverHero,
    coverAlt:
      'Capa da Edição 001 de MONARCH Digital Magazine com retrato em lã marfim junto a colunas clássicas',
    coverTheme: 'photo',
    description:
      'Publicação demonstrativa fictícia concebida para o universo de RPG MONARCH. Dez páginas editoriais interativas com navegação por toque, teclado e índice clicável.',
    editorNote:
      'Esta primeira edição digital inaugura o universo fictício de MONARCH — uma revista concebida como cenário narrativo, estético e social para projetos de entretenimento e RPG. Todos os nomes, casas, fundações e acontecimentos aqui publicados são integralmente ficcionais.',
    pageCount: 10,
    instagramCaption:
      'MONARCH — EDIÇÃO 001: "The Quiet Architecture of Power".\nModa, luxo, negócios, sociedade e cultura em uma experiência interativa de folhear.\n\nREVISTA DIGITAL FICTÍCIA — PROJETO DE ENTRETENIMENTO E RPG.\n#MonarchMagazine #EditorialRPG #ModaELuxo',
    toc: EDITION_001_TOC,
    pages: [
      {
        pageNumber: 1,
        type: 'cover',
        kicker: 'Edição Demonstrativa · Universo RPG',
        title: 'MONARCH',
        subtitle: 'The Quiet Architecture of Power',
        byline: 'Edição 001 · Dezembro 2026',
        image: EDITORIAL_IMAGES.coverHero,
        imageAlt: 'Capa editorial MONARCH Edição 001',
      },
      {
        pageNumber: 2,
        type: 'letter',
        kicker: 'Apresentação',
        title: 'Carta ao Leitor',
        subtitle: 'Um novo olhar sobre o poder silencioso',
        byline: 'Direção Editorial · Universo Fictício',
        body: [
          'Bem-vindo à primeira edição demonstrativa da MONARCH Digital Magazine. Construída especialmente para leitura fluida em smartphones e telas amplas, esta publicação nasce como um palco editorial para histórias de moda, diplomacia social, arquitetura e negócios.',
          'Em cada página, a sobriedade é a nossa principal ferramenta narrativa. Menos ruído, mais textura, tipografia clássica e imagens pensadas para sustentar o imaginário de um universo de entretenimento e RPG.',
          'Explore o índice clicável na página ao lado para saltar diretamente até a matéria desejada, ou folheie livremente no seu próprio ritmo.',
        ],
        quote:
          '“O verdadeiro luxo editorial é oferecer tempo e silêncio em meio ao excesso de informação.”',
        quoteAuthor: 'Nota da Redação Fictícia',
      },
      {
        pageNumber: 3,
        type: 'toc',
        kicker: 'Edição 001 · Sumário',
        title: 'Índice Interativo',
        subtitle: 'Toque em qualquer capítulo para ir direto à página',
        tocItems: EDITION_001_TOC,
      },
      {
        pageNumber: 4,
        type: 'editorial',
        kicker: 'Editorial de Abertura',
        title: 'A Nova Cartografia da Elegância',
        subtitle: 'Por que a contenção se tornou a assinatura do prestígio contemporâneo',
        byline: 'Por Camille Laurent',
        image: EDITORIAL_IMAGES.watchBusiness,
        imageAlt: 'Relógio dourado e livro de linho sobre mármore',
        imageCaption: 'Tempo longo, materiais nobres e escrita calma.',
        body: [
          'Há momentos em que uma época decide falar em voz mais baixa. Nos salões, ateliês e escritórios retratados nesta edição fictícia, a opulência ruidosa dá lugar à geometria limpa, aos materiais táteis e à longevidade.',
          'De Aurelia a Nova Valen, o código é inequívoco: o que permanece não precisa se explicar. Esta edição reúne retratos, estudos visuais e crônicas sobre essa transformação silenciosa.',
        ],
      },
      {
        pageNumber: 5,
        type: 'report',
        kicker: 'Fashion · Reportagem',
        title: 'Casa Valmont e o Retorno do Silêncio Têxtil',
        subtitle: 'Quarenta horas em seda crua e alfaiataria estrutural',
        byline: 'Por Beatriz Nogueira',
        image: EDITORIAL_IMAGES.maisonCouture,
        imageAlt: 'Ateliê de alta-costura com vestido drapeado em manequim',
        imageCaption: 'Moulage manual sobre linho natural na oficina principal.',
        body: [
          'Sem adornos supérfluos nem logotipos evidentes, a temporada inaugural da Casa Valmont recupera a disciplina do corte artesanal. Cada costura carrega o peso da luz natural que atravessa o ateliê.',
          'Entre tesouras de latão e amostras de lã marfim, o resultado é um guarda-roupa pensado para durar décadas — e não apenas um ciclo passageiro.',
        ],
        highlights: [
          { label: 'Ofício', value: 'Moulage & Alta-Costura' },
          { label: 'Paleta', value: 'Marfim, Areia & Obsidiana' },
          { label: 'Tempo', value: '40h por peça piloto' },
        ],
      },
      {
        pageNumber: 6,
        type: 'interview',
        kicker: 'People · Entrevista Exclusiva',
        title: 'Elena Moreau',
        subtitle: 'Conversa fictícia com a diretora criativa da Maison L’Époque',
        byline: 'Entrevista por Camille Laurent',
        interviewQA: [
          {
            question: 'O que define uma silhueta verdadeiramente memorável?',
            answer:
              'A proporção. Quando a estrutura funciona sem depender de brilho ou excesso, a memória do olhar permanece por muito mais tempo.',
          },
          {
            question: 'Qual o maior desafio de preservar um ateliê independente?',
            answer:
              'Proteger o ritmo de trabalho. Apressar uma prova é sempre o caminho mais curto para perder a identidade da peça.',
          },
          {
            question: 'O que podemos esperar da próxima temporada em Aurelia?',
            answer:
              'Linhas mais silenciosas, tecidos naturais e uma conversa mais estreita entre alfaiataria clássica e arquitetura contemporânea.',
          },
        ],
        quote: '“Elegância é saber exatamente o que retirar.”',
        quoteAuthor: 'Elena Moreau',
      },
      {
        pageNumber: 7,
        type: 'visual',
        kicker: 'Editorial Visual',
        title: 'Arquitetura da Luz',
        subtitle: 'Villa Solis · Estudo de travertino, água e horizonte',
        image: EDITORIAL_IMAGES.architectureLuxury,
        imageAlt: 'Villa minimalista em travertino e bronze ao entardecer',
        imageCaption:
          'Fig. 04 — Fachada leste refletida no espelho d’água ao crepúsculo. Cenário fictício.',
        body: [
          'Projetada para dialogar com a calma do fim de tarde, a biblioteca de pé-direito duplo une pedra natural, bronze patinado e luz âmbar controlada.',
        ],
      },
      {
        pageNumber: 8,
        type: 'special',
        kicker: 'Página Especial · Society & Business',
        title: 'O Novo Código da Alta Sociedade',
        subtitle: 'Protocolo discreto, galas restritas e filantropia de longo prazo',
        byline: 'Por Henrique Alencar & Lucas Ferraz',
        image: EDITORIAL_IMAGES.galaSociety,
        imageAlt: 'Gala noturna em salão clássico iluminado por velas',
        imageCaption: 'Abertura fictícia da temporada no Salão dos Arcos.',
        body: [
          'Nas noites de gala e nas mesas dos conselhos familiares, a ostentação cede lugar às alianças culturais permanentes. Fundações independentes, restauro e arquivos históricos tornam-se o verdadeiro idioma da influência.',
        ],
        highlights: [
          { label: 'Foco', value: 'Mecenato & Sucessão' },
          { label: 'Cenário', value: 'Salão dos Arcos, Aurelia' },
          { label: 'Caráter', value: 'Narrativa Fictícia de RPG' },
        ],
      },
      {
        pageNumber: 9,
        type: 'report',
        kicker: 'Culture · Reportagem',
        title: 'Mecenato Silencioso na Fundação Bellmont',
        subtitle: 'A escultura em alabastro e a devolução do silêncio ao espaço urbano',
        byline: 'Por Clara Monteiro',
        image: EDITORIAL_IMAGES.cultureGallery,
        imageAlt: 'Escultura de alabastro iluminada em galeria minimalista',
        imageCaption: 'Ala norte da Fundação Bellmont durante visitação reservada.',
        body: [
          'Uma única obra por sala, luz zenital natural e pequenos grupos em silêncio absoluto. A Fundação Bellmont inaugura um modo mais sereno de conviver com a arte contemporânea dentro do universo MONARCH.',
          'Ao eliminar telas e ruído visual, a curadoria convida o leitor a redescobrir a contemplação como forma de lucidez.',
        ],
      },
      {
        pageNumber: 10,
        type: 'backcover',
        kicker: 'Colofão · Edição 001',
        title: 'MONARCH',
        subtitle: 'THE WORLD, REDEFINED.',
        colophon: [
          { role: 'Natureza', name: 'Publicação Digital Demonstrativa (RPG)' },
          { role: 'Direção Editorial', name: 'Núcleo Criativo MONARCH' },
          { role: 'Edição & Arte', name: 'Rafael Mendes' },
          { role: 'Textos Fictícios', name: 'Redação MONARCH' },
          { role: 'Ano', name: '2026 · Edição 001' },
        ],
      },
    ],
  },
  {
    slug: 'edition-002',
    number: 'EDIÇÃO 002',
    title: 'Winter Diplomacy & Patronage',
    subtitle: 'Edição futura em preparação editorial — acesso público ainda não liberado.',
    season: 'Março · Outono',
    year: 2027,
    published: false,
    coverTheme: 'obsidian',
    description:
      'Número em produção reservada. Demonstração do bloqueio de acesso para edições ainda não publicadas.',
    editorNote: 'Em preparação.',
    pageCount: 12,
    instagramCaption: '',
    toc: [],
    pages: [],
  },
  {
    slug: 'edition-000-prologue',
    number: 'PRÓLOGO · 000',
    title: 'Foundations of Aurelia',
    subtitle: 'Caderno tipográfico histórico do universo fictício — registro de arquivo.',
    season: 'Outubro · Arquivo',
    year: 2025,
    published: false,
    coverTheme: 'sand',
    description:
      'Edição de arquivo conceitual preservada como registro histórico de demonstração no catálogo MONARCH ARCHIVE.',
    editorNote: 'Caderno inaugural de arquivo.',
    pageCount: 8,
    instagramCaption: '',
    toc: [],
    pages: [],
  },
  {
    slug: 'edition-000-monograph',
    number: 'MONOGRAFIA · 2024',
    title: 'Stone, Linen & Quiet Form',
    subtitle: 'Edição especial conceitual de arquitetura e objetos atemporais.',
    season: 'Novembro · Arquivo',
    year: 2024,
    published: false,
    coverTheme: 'ivory',
    description:
      'Monografia fictícia catalogada no acervo MONARCH ARCHIVE. Disponível como referência histórica do universo RPG.',
    editorNote: 'Monografia conceitual de acervo.',
    pageCount: 8,
    instagramCaption: '',
    toc: [],
    pages: [],
  },
];

export const CURRENT_ISSUE =
  MAGAZINE_ISSUES.find((issue) => issue.isCurrent && issue.published) ??
  MAGAZINE_ISSUES[0];

export function getArticlesByCategory(category: SectionCategory): Article[] {
  return ARTICLES.filter((article) => article.category === category);
}

export function getArticleBySlug(slug: string): Article | undefined {
  return ARTICLES.find((article) => article.slug === slug);
}

export function getRelatedArticles(article: Article, limit = 3): Article[] {
  const sameCategory = ARTICLES.filter(
    (item) => item.category === article.category && item.slug !== article.slug
  );
  const others = ARTICLES.filter(
    (item) => item.category !== article.category && item.slug !== article.slug
  );
  return [...sameCategory, ...others].slice(0, limit);
}

export function getIssueBySlug(slug: string): MagazineIssue | undefined {
  return MAGAZINE_ISSUES.find((issue) => issue.slug === slug);
}
