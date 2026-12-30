import {
  ArrowRight,
  BookOpen,
  Calendar,
  ClipboardCheck,
  Eye,
  FileText,
  Image as ImageIcon,
  Instagram,
  Layers,
  Palette,
  RefreshCw,
  Send,
  Sparkles,
} from 'lucide-react';
import type { DashboardMetrics } from '../../types/admin';

export type AdminTabId =
  | 'dashboard'
  | 'editions'
  | 'pages'
  | 'articles'
  | 'media'
  | 'cover-studio'
  | 'preview'
  | 'publishing'
  | 'ai-studio'
  | 'visual-studio'
  | 'calendar'
  | 'audit';

interface AdminDashboardProps {
  metrics: DashboardMetrics | null;
  loading: boolean;
  onRefresh: () => void;
  onNavigate: (tab: AdminTabId) => void;
}

export function AdminDashboard({
  metrics,
  loading,
  onRefresh,
  onNavigate,
}: AdminDashboardProps) {
  const safe = metrics ?? {
    totalEditions: 0,
    publishedEditions: 0,
    inProductionEditions: 0,
    totalArticles: 0,
    inReviewArticles: 0,
    upcomingPublications: 0,
  };

  const kpis = [
    { label: 'Total de edições', value: safe.totalEditions },
    { label: 'Publicadas', value: safe.publishedEditions },
    { label: 'Em produção', value: safe.inProductionEditions },
    { label: 'Total de matérias', value: safe.totalArticles },
    { label: 'Em revisão', value: safe.inReviewArticles },
    { label: 'Próximas publicações', value: safe.upcomingPublications },
  ];

  const shortcuts: Array<{
    tab: AdminTabId;
    title: string;
    subtitle: string;
    icon: typeof BookOpen;
  }> = [
    {
      tab: 'editions',
      title: 'Editions',
      subtitle: 'Criar, organizar, aprovar e associar matérias às edições.',
      icon: BookOpen,
    },
    {
      tab: 'pages',
      title: 'Page Manager',
      subtitle: 'Gerenciar os 9 tipos de página e reordenar por arrastar ou botões.',
      icon: Layers,
    },
    {
      tab: 'articles',
      title: 'Articles',
      subtitle: 'Escrever reportagens com texto original imutável e revisões.',
      icon: FileText,
    },
    {
      tab: 'media',
      title: 'Media Library',
      subtitle: 'Catalogar fotografias autorizadas e proteger imagens em uso.',
      icon: ImageIcon,
    },
    {
      tab: 'cover-studio',
      title: 'Cover Studio',
      subtitle: 'Compor e aprovar capas 3:4 ao vivo com tipografia editorial.',
      icon: Palette,
    },
    {
      tab: 'preview',
      title: 'Preview Edition',
      subtitle: 'Folhear edições não publicadas em modo de Prévia Privada.',
      icon: Eye,
    },
    {
      tab: 'publishing',
      title: 'Publishing Center',
      subtitle: 'Checklist pré-publicação, histórico imutável e link para Instagram.',
      icon: Send,
    },
    {
      tab: 'ai-studio',
      title: 'AI Editorial Studio',
      subtitle: 'Source Material imutável, Headline Studio PT/EN e revisão gratuita.',
      icon: Sparkles,
    },
    {
      tab: 'visual-studio',
      title: 'Visual Studio & Instagram',
      subtitle: 'Editor em camadas, aviso RPG obrigatório e exportação PNG/JPG 1080px.',
      icon: Instagram,
    },
    {
      tab: 'calendar',
      title: 'Editorial Calendar',
      subtitle: 'Mensal/Semanal/Lista, pautas, cronograma 8 etapas e lembretes.',
      icon: Calendar,
    },
    {
      tab: 'audit',
      title: 'Audit & Launch Checklist',
      subtitle: 'Diagnóstico real do ambiente e checklist humano de 16 itens.',
      icon: ClipboardCheck,
    },
  ];

  return (
    <div className="space-y-8">
      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-[#0B0B0B]/12">
        <div className="space-y-1">
          <p className="text-[11px] uppercase tracking-[0.18em] text-[#967B4F]">
            Painel Editorial Privado
          </p>
          <h1 className="font-serif text-3xl sm:text-4xl font-medium text-[#0B0B0B]">
            MONARCH Editorial Control
          </h1>
          <p className="text-sm text-[#66645E]">
            Contadores consultados em tempo real do Firestore. Exibe 0 quando o
            banco estiver vazio.
          </p>
        </div>

        <button
          type="button"
          onClick={onRefresh}
          disabled={loading}
          className="inline-flex items-center justify-center gap-2 min-h-[42px] px-4 border border-[#0B0B0B]/25 text-xs uppercase tracking-[0.12em] text-[#0B0B0B] hover:border-[#0B0B0B] transition-colors cursor-pointer whitespace-nowrap self-start sm:self-auto"
        >
          <RefreshCw
            className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`}
            strokeWidth={1.5}
          />
          Atualizar
        </button>
      </header>

      {/* Real Firestore KPIs */}
      <section aria-label="Contadores do Firestore">
        <div className="grid grid-cols-2 md:grid-cols-3 gap-4 sm:gap-5">
          {kpis.map((item) => (
            <div
              key={item.label}
              className="bg-[#FFFFFF] border border-[#0B0B0B]/12 p-5 sm:p-6 space-y-1.5"
            >
              <p className="text-[11px] uppercase tracking-[0.12em] text-[#66645E]">
                {item.label}
              </p>
              <p className="font-serif text-4xl sm:text-5xl font-medium text-[#0B0B0B] tabular-nums leading-none">
                {loading ? '—' : item.value}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Quick Shortcuts */}
      <section className="space-y-4">
        <h2 className="font-serif text-2xl sm:text-3xl font-medium text-[#0B0B0B]">
          Atalhos Rápidos
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {shortcuts.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.tab}
                type="button"
                onClick={() => onNavigate(item.tab)}
                className="group text-left bg-[#FFFFFF] border border-[#0B0B0B]/12 hover:border-[#0B0B0B] p-5 flex flex-col justify-between gap-4 transition-colors cursor-pointer min-h-[130px]"
              >
                <div className="flex items-start justify-between gap-3">
                  <Icon
                    className="w-5 h-5 text-[#967B4F] shrink-0"
                    strokeWidth={1.5}
                  />
                  <ArrowRight
                    className="w-4 h-4 text-[#66645E] group-hover:text-[#0B0B0B] group-hover:translate-x-0.5 transition-all"
                    strokeWidth={1.5}
                  />
                </div>
                <div className="space-y-1">
                  <p className="font-serif text-xl font-medium text-[#0B0B0B]">
                    {item.title}
                  </p>
                  <p className="text-xs leading-relaxed text-[#66645E]">
                    {item.subtitle}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
}
