import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, Lock, Search, X } from 'lucide-react';
import { MANDATORY_DISCLAIMER } from '../data/editorialData';
import { useEditorialContent } from '../context/EditorialContentContext';
import type { MagazineIssue } from '../types/editorial';
import { EditorialImage } from '../components/EditorialImage';

function ArchiveCover({ issue }: { issue: MagazineIssue }) {
  if (issue.coverImage && issue.coverTheme === 'photo') {
    return (
      <div className="relative aspect-[3/4] w-full bg-[#0B0B0B] overflow-hidden shadow-md">
        <EditorialImage
          src={issue.coverImage}
          alt={issue.coverAlt ?? issue.title}
          className="w-full h-full"
          imgClassName="object-top transition-transform duration-500 ease-out group-hover:scale-[1.03]"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-[#0B0B0B]/55 via-transparent to-[#0B0B0B]/80 flex flex-col justify-between p-5 text-[#F7F5F0]">
          <div className="text-center">
            <span className="block text-[10px] tracking-[0.2em] uppercase text-[#F7F5F0]/80">
              {issue.number}
            </span>
            <span className="font-serif text-3xl tracking-[0.2em] block pl-[0.2em] mt-1">
              MONARCH
            </span>
          </div>
          <div className="border-t border-[#F7F5F0]/30 pt-2.5">
            <p className="font-serif text-lg italic leading-tight">
              {issue.title}
            </p>
            <p className="text-[10px] tracking-[0.14em] uppercase text-[#F7F5F0]/80 mt-1">
              {issue.year} · Publicada
            </p>
          </div>
        </div>
      </div>
    );
  }

  const themeClasses: Record<string, string> = {
    obsidian: 'bg-[#0B0B0B] text-[#F7F5F0] border-[#967B4F]/40',
    sand: 'bg-[#EFECE5] text-[#0B0B0B] border-[#0B0B0B]/15',
    ivory: 'bg-[#FFFFFF] text-[#0B0B0B] border-[#0B0B0B]/15',
  };

  const themeStyle = themeClasses[issue.coverTheme ?? 'sand'];

  return (
    <div
      className={`relative aspect-[3/4] w-full border p-5 flex flex-col justify-between transition-colors shadow-sm ${themeStyle}`}
    >
      <div className="text-center space-y-1.5 pt-2">
        <span className="block text-[10px] tracking-[0.22em] uppercase opacity-70 tabular-nums">
          {issue.number}
        </span>
        <span className="font-serif text-3xl tracking-[0.2em] block pl-[0.2em]">
          MONARCH
        </span>
        <div className="w-10 h-px bg-[#967B4F] mx-auto mt-3" aria-hidden="true" />
      </div>

      <div className="text-center px-2 space-y-2">
        <p className="font-serif text-2xl italic leading-tight">{issue.title}</p>
        <p className="text-[11px] opacity-65 leading-relaxed">{issue.season}</p>
      </div>

      <div className="border-t border-current/15 pt-3 flex items-center justify-between text-[10px] tracking-[0.14em] uppercase opacity-75">
        <span className="tabular-nums">{issue.year}</span>
        <span>{issue.published ? 'Disponível' : 'Restrita'}</span>
      </div>
    </div>
  );
}

export function ArchivePage() {
  const { issues: MAGAZINE_ISSUES } = useEditorialContent();
  const [selectedYear, setSelectedYear] = useState<string>('all');
  const [query, setQuery] = useState('');

  const years = useMemo(() => {
    const unique = Array.from(new Set(MAGAZINE_ISSUES.map((i) => i.year))).sort(
      (a, b) => b - a
    );
    return unique;
  }, [MAGAZINE_ISSUES]);

  const filteredIssues = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    return MAGAZINE_ISSUES.filter((issue) => {
      const matchesYear =
        selectedYear === 'all' || String(issue.year) === selectedYear;
      if (!matchesYear) return false;
      if (!normalized) return true;
      return (
        issue.title.toLowerCase().includes(normalized) ||
        issue.number.toLowerCase().includes(normalized) ||
        issue.subtitle.toLowerCase().includes(normalized) ||
        issue.season.toLowerCase().includes(normalized) ||
        String(issue.year).includes(normalized)
      );
    });
  }, [query, selectedYear, MAGAZINE_ISSUES]);

  return (
    <div className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-10 py-10 lg:py-16 space-y-12">
      {/* Header */}
      <header className="max-w-3xl space-y-4">
        <p className="text-xs uppercase tracking-[0.18em] text-[#967B4F]">
          Acervo Histórico Fictício
        </p>
        <h1 className="font-serif text-4xl sm:text-5xl lg:text-6xl font-medium leading-[1.06] text-[#0B0B0B]">
          MONARCH Archive
        </h1>
        <p className="text-base leading-[1.7] text-[#66645E]">
          Explore a coleção de edições publicadas e cadernos conceituais do
          universo de RPG MONARCH. Edições ainda não liberadas permanecem
          protegidas.
        </p>
      </header>

      {/* Filter & Search Bar */}
      <section
        aria-label="Filtros do arquivo"
        className="flex flex-col md:flex-row md:items-center justify-between gap-5 py-5 border-y border-[#0B0B0B]/12"
      >
        {/* Year segmented filter controls */}
        <div
          className="flex flex-wrap items-center gap-1.5"
          role="group"
          aria-label="Filtrar por ano"
        >
          <button
            type="button"
            onClick={() => setSelectedYear('all')}
            aria-pressed={selectedYear === 'all'}
            className={`min-h-[40px] px-4 text-xs tracking-[0.12em] uppercase transition-colors cursor-pointer whitespace-nowrap ${
              selectedYear === 'all'
                ? 'bg-[#0B0B0B] text-[#F7F5F0]'
                : 'text-[#66645E] hover:text-[#0B0B0B] hover:bg-[#EFECE5]'
            }`}
          >
            Todos
          </button>
          {years.map((year) => {
            const active = selectedYear === String(year);
            return (
              <button
                key={year}
                type="button"
                onClick={() => setSelectedYear(String(year))}
                aria-pressed={active}
                className={`min-h-[40px] px-4 text-xs tracking-[0.12em] tabular-nums transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-[#0B0B0B] text-[#F7F5F0]'
                    : 'text-[#66645E] hover:text-[#0B0B0B] hover:bg-[#EFECE5]'
                }`}
              >
                {year}
              </button>
            );
          })}
        </div>

        {/* Search input */}
        <div className="relative w-full md:w-80">
          <Search
            className="w-4 h-4 text-[#66645E] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
            strokeWidth={1.5}
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscar por título, edição ou ano..."
            aria-label="Buscar edições no arquivo"
            className="w-full min-h-[42px] pl-10 pr-9 bg-[#FFFFFF] border border-[#0B0B0B]/15 text-sm text-[#0B0B0B] placeholder:text-[#66645E]/70 focus:border-[#967B4F] focus:outline-none"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="Limpar busca"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#66645E] hover:text-[#0B0B0B] cursor-pointer"
            >
              <X className="w-4 h-4" strokeWidth={1.5} />
            </button>
          )}
        </div>
      </section>

      {/* Issues Grid */}
      {filteredIssues.length === 0 ? (
        <div className="py-20 text-center space-y-4 border-b border-[#0B0B0B]/10">
          <p className="font-serif text-3xl text-[#0B0B0B]">
            Nenhuma edição encontrada
          </p>
          <p className="text-sm text-[#66645E]">
            Ajuste a busca ou selecione outro ano para visualizar o acervo.
          </p>
          <button
            type="button"
            onClick={() => {
              setQuery('');
              setSelectedYear('all');
            }}
            className="inline-flex items-center justify-center min-h-[42px] px-6 border border-[#0B0B0B] text-xs uppercase tracking-[0.14em] hover:bg-[#0B0B0B] hover:text-[#F7F5F0] transition-colors cursor-pointer"
          >
            Mostrar Todas
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 lg:gap-9">
          {filteredIssues.map((issue) => (
            <article key={issue.slug} className="flex flex-col h-full group">
              <Link to={`/magazine/${issue.slug}`} className="block mb-4">
                <ArchiveCover issue={issue} />
              </Link>

              <div className="flex items-center gap-2 text-xs text-[#66645E] mb-1.5 tabular-nums">
                <span className="uppercase tracking-[0.14em] text-[#967B4F]">
                  {issue.number}
                </span>
                <span aria-hidden="true">·</span>
                <span>{issue.year}</span>
              </div>

              <h2 className="font-serif text-2xl font-medium leading-tight text-[#0B0B0B] mb-2">
                <Link
                  to={`/magazine/${issue.slug}`}
                  className="hover:text-[#967B4F] transition-colors"
                >
                  {issue.title}
                </Link>
              </h2>

              <p className="text-sm leading-relaxed text-[#66645E] mb-4 flex-1">
                {issue.subtitle}
              </p>

              <Link
                to={`/magazine/${issue.slug}`}
                className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.13em] text-[#0B0B0B] hover:text-[#967B4F] transition-colors pt-3 border-t border-[#0B0B0B]/10"
              >
                {issue.published ? (
                  <>
                    <BookOpen className="w-3.5 h-3.5" strokeWidth={1.5} />
                    Folhear Edição
                  </>
                ) : (
                  <>
                    <Lock className="w-3.5 h-3.5" strokeWidth={1.5} />
                    Não Publicada
                  </>
                )}
              </Link>
            </article>
          ))}
        </div>
      )}

      <p className="text-xs text-[#66645E] pt-4 text-center">
        {MANDATORY_DISCLAIMER}
      </p>
    </div>
  );
}
