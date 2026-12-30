import { Link } from 'react-router-dom';
import { ArrowRight, BookOpen } from 'lucide-react';
import { MANDATORY_DISCLAIMER } from '../data/editorialData';
import { useEditorialContent } from '../context/EditorialContentContext';
import { EditorialImage } from '../components/EditorialImage';

export function CurrentIssuePage() {
  const { currentIssue: CURRENT_ISSUE } = useEditorialContent();
  return (
    <div className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-10 py-10 lg:py-16">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-start">
        {/* Sticky cover column on desktop */}
        <div className="lg:col-span-5 lg:sticky lg:top-32 space-y-5">
          <Link
            to={`/magazine/${CURRENT_ISSUE.slug}`}
            className="group relative block w-full max-w-[420px] mx-auto lg:mx-0 aspect-[3/4] bg-[#0B0B0B] shadow-2xl overflow-hidden"
          >
            <EditorialImage
              src={CURRENT_ISSUE.coverImage}
              alt={CURRENT_ISSUE.coverAlt ?? CURRENT_ISSUE.title}
              className="w-full h-full"
              imgClassName="object-top transition-transform duration-500 ease-out group-hover:scale-[1.02]"
              loading="eager"
            />
            <div className="absolute inset-0 bg-gradient-to-b from-[#0B0B0B]/55 via-transparent to-[#0B0B0B]/80 flex flex-col justify-between p-7 text-[#F7F5F0]">
              <div className="text-center">
                <span className="block text-[11px] tracking-[0.2em] uppercase text-[#F7F5F0]/85 mb-1">
                  {CURRENT_ISSUE.number} · {CURRENT_ISSUE.year}
                </span>
                <span className="font-serif text-4xl sm:text-5xl tracking-[0.2em] leading-none block pl-[0.2em]">
                  MONARCH
                </span>
              </div>
              <div className="border-t border-[#F7F5F0]/30 pt-3 space-y-1">
                <p className="font-serif text-2xl italic leading-tight">
                  {CURRENT_ISSUE.title}
                </p>
                <p className="text-[11px] tracking-[0.12em] uppercase text-[#F7F5F0]/85">
                  Conteúdo Fictício · Universo RPG
                </p>
              </div>
            </div>
          </Link>

          <Link
            to={`/magazine/${CURRENT_ISSUE.slug}`}
            className="flex items-center justify-center gap-2.5 w-full max-w-[420px] mx-auto lg:mx-0 min-h-[50px] px-6 bg-[#0B0B0B] text-[#F7F5F0] text-xs tracking-[0.15em] uppercase font-medium hover:bg-[#967B4F] transition-colors"
          >
            <BookOpen className="w-4 h-4" strokeWidth={1.5} />
            Folhear Edição Interativa
          </Link>

          <p className="text-xs text-[#66645E] text-center lg:text-left max-w-[420px] mx-auto lg:mx-0">
            {MANDATORY_DISCLAIMER}
          </p>
        </div>

        {/* Issue narrative & clickable table of contents */}
        <div className="lg:col-span-7 space-y-10">
          <header className="space-y-4 pb-8 border-b border-[#0B0B0B]/15">
            <div className="flex flex-wrap items-center gap-2 text-xs text-[#66645E]">
              <span className="uppercase tracking-[0.16em] text-[#967B4F] font-medium">
                {CURRENT_ISSUE.number}
              </span>
              <span aria-hidden="true">·</span>
              <span>{CURRENT_ISSUE.season}</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">
                {CURRENT_ISSUE.pageCount} páginas
              </span>
            </div>

            <h1 className="font-serif text-4xl sm:text-5xl lg:text-6xl font-medium leading-[1.05] text-[#0B0B0B]">
              {CURRENT_ISSUE.title}
            </h1>

            <p className="text-base sm:text-lg leading-[1.7] text-[#66645E] max-w-[60ch]">
              {CURRENT_ISSUE.description}
            </p>
          </header>

          {/* Editor's note */}
          <section className="space-y-3">
            <h2 className="font-sans text-xs uppercase tracking-[0.16em] text-[#967B4F]">
              Nota da Edição
            </h2>
            <p className="font-serif text-xl sm:text-2xl leading-[1.5] text-[#0B0B0B] italic">
              “{CURRENT_ISSUE.editorNote}”
            </p>
          </section>

          {/* Interactive Table of Contents */}
          <section className="space-y-5">
            <div className="flex items-end justify-between border-b border-[#0B0B0B]/15 pb-3">
              <h2 className="font-serif text-3xl font-medium text-[#0B0B0B]">
                Sumário da Edição
              </h2>
              <span className="text-xs text-[#66645E]">
                Toque para ir à página
              </span>
            </div>

            <ul className="divide-y divide-[#0B0B0B]/12">
              {CURRENT_ISSUE.toc.map((entry) => (
                <li key={entry.pageNumber}>
                  <Link
                    to={`/magazine/${CURRENT_ISSUE.slug}?page=${entry.pageNumber}`}
                    className="group flex items-baseline justify-between gap-4 py-4 hover:bg-[#EFECE5]/60 px-2 -mx-2 transition-colors"
                  >
                    <div className="flex items-baseline gap-4 sm:gap-6 min-w-0">
                      <span className="font-serif text-xl sm:text-2xl text-[#967B4F] tabular-nums shrink-0 w-8">
                        {String(entry.pageNumber).padStart(2, '0')}
                      </span>
                      <div className="min-w-0">
                        <p className="text-[11px] uppercase tracking-[0.14em] text-[#66645E] mb-0.5">
                          {entry.section}
                        </p>
                        <p className="font-serif text-xl sm:text-2xl font-medium text-[#0B0B0B] group-hover:text-[#967B4F] transition-colors leading-snug">
                          {entry.title}
                        </p>
                        <p className="text-sm text-[#66645E] mt-0.5">
                          {entry.subtitle}
                        </p>
                      </div>
                    </div>
                    <ArrowRight
                      className="w-4 h-4 text-[#66645E] group-hover:text-[#0B0B0B] group-hover:translate-x-0.5 transition-all shrink-0 self-center"
                      strokeWidth={1.5}
                    />
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        </div>
      </div>
    </div>
  );
}
