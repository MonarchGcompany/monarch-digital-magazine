import { Link } from 'react-router-dom';
import { ArrowRight, BookOpen } from 'lucide-react';
import {
  BRAND_SIGNATURE,
  MANDATORY_DISCLAIMER,
} from '../data/editorialData';
import { useEditorialContent } from '../context/EditorialContentContext';
import { EditorialImage } from '../components/EditorialImage';

export function HomePage() {
  const { articles: ARTICLES, currentIssue: CURRENT_ISSUE } =
    useEditorialContent();
  const leadArticle = ARTICLES[0];
  const latestArticles = ARTICLES.slice(1, 4);
  const departmentSpotlights = ARTICLES.slice(2, 6);
  const specialFeatures = ARTICLES.filter((a) => a.isSpecialFeature).slice(0, 3);
  const displayedSpecials =
    specialFeatures.length > 0 ? specialFeatures : ARTICLES.slice(0, 3);

  return (
    <div>
      {/* 1. Asymmetric Editorial Hero — Focal Anchor */}
      <section className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-10 pt-6 pb-12 lg:pt-10 lg:pb-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
          {/* Dominant 3:4 Portrait Visual */}
          <div className="lg:col-span-6 xl:col-span-6">
            <Link
              to={`/article/${leadArticle.slug}`}
              className="group block h-full"
              aria-label={`Ler matéria principal: ${leadArticle.title}`}
            >
              <EditorialImage
                src={leadArticle.image}
                alt={leadArticle.imageAlt}
                fallbackTitle={leadArticle.categoryLabel}
                loading="eager"
                className="aspect-[3/4] lg:aspect-auto lg:h-full w-full min-h-[380px] sm:min-h-[480px] lg:min-h-[600px]"
                imgClassName="object-top transition-transform duration-500 ease-out group-hover:scale-[1.02]"
              />
            </Link>
          </div>

          {/* Right Editorial Lead Column */}
          <div className="lg:col-span-6 xl:col-span-6 flex flex-col justify-between py-1 lg:py-6 lg:pl-4">
            <div className="space-y-5 lg:space-y-7">
              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[#66645E]">
                <span className="uppercase tracking-[0.14em] text-[#967B4F] font-medium">
                  {leadArticle.categoryLabel}
                </span>
                <span aria-hidden="true">·</span>
                <span>Manchete de Capa</span>
                <span aria-hidden="true">·</span>
                <span>{CURRENT_ISSUE.number}</span>
              </div>

              <h1 className="font-serif text-[clamp(2.35rem,4.5vw,4.1rem)] font-medium leading-[1.04] tracking-[-0.01em] text-[#0B0B0B]">
                <Link
                  to={`/article/${leadArticle.slug}`}
                  className="hover:text-[#967B4F] transition-colors"
                >
                  {leadArticle.title}
                </Link>
              </h1>

              <p className="text-base sm:text-[17px] leading-[1.7] text-[#66645E] max-w-[54ch]">
                {leadArticle.subtitle}
              </p>

              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[#66645E] pt-1">
                <span>Por {leadArticle.author}</span>
                <span aria-hidden="true">·</span>
                <span>{leadArticle.date}</span>
                <span aria-hidden="true">·</span>
                <span>{leadArticle.readTime}</span>
              </div>
            </div>

            <div className="pt-8 lg:pt-12 mt-8 border-t border-[#0B0B0B]/12 space-y-6">
              <div className="flex flex-col sm:flex-row gap-3 sm:gap-4">
                <Link
                  to={`/article/${leadArticle.slug}`}
                  className="inline-flex items-center justify-center gap-2 min-h-[46px] px-7 bg-[#0B0B0B] text-[#F7F5F0] text-xs tracking-[0.15em] uppercase font-medium hover:bg-[#967B4F] transition-colors whitespace-nowrap"
                >
                  Ler Reportagem
                  <ArrowRight className="w-4 h-4" strokeWidth={1.5} />
                </Link>
                <Link
                  to={`/magazine/${CURRENT_ISSUE.slug}`}
                  className="inline-flex items-center justify-center gap-2 min-h-[46px] px-7 border border-[#0B0B0B] text-[#0B0B0B] text-xs tracking-[0.15em] uppercase font-medium hover:bg-[#EFECE5] transition-colors whitespace-nowrap"
                >
                  <BookOpen className="w-4 h-4" strokeWidth={1.5} />
                  Folhear Edição 001
                </Link>
              </div>

              <div className="space-y-1">
                <p className="text-[11px] tracking-[0.18em] uppercase text-[#0B0B0B]/70">
                  {BRAND_SIGNATURE}
                </p>
                <p className="text-xs text-[#66645E] leading-relaxed">
                  {MANDATORY_DISCLAIMER}
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Latest Articles Grid */}
      <section className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-10 py-12 lg:py-16 border-t border-[#0B0B0B]/12">
        <div className="flex items-end justify-between gap-4 mb-10">
          <div>
            <p className="text-xs uppercase tracking-[0.16em] text-[#967B4F] mb-2">
              Seleção Editorial
            </p>
            <h2 className="font-serif text-3xl sm:text-4xl font-medium text-[#0B0B0B]">
              Últimas Matérias
            </h2>
          </div>
          <Link
            to="/features"
            className="text-xs uppercase tracking-[0.14em] text-[#0B0B0B] editorial-link whitespace-nowrap shrink-0 pb-0.5"
          >
            Ver Especiais
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 lg:gap-10">
          {latestArticles.map((article) => (
            <article key={article.slug} className="flex flex-col h-full group">
              <Link to={`/article/${article.slug}`} className="block">
                <EditorialImage
                  src={article.image}
                  alt={article.imageAlt}
                  fallbackTitle={article.categoryLabel}
                  className="aspect-[4/3] w-full mb-5"
                  imgClassName="transition-transform duration-500 ease-out group-hover:scale-[1.03]"
                />
              </Link>
              <div className="flex items-center gap-2 text-xs text-[#66645E] mb-2">
                <Link
                  to={`/section/${article.category}`}
                  className="uppercase tracking-[0.14em] text-[#967B4F] hover:text-[#0B0B0B] transition-colors"
                >
                  {article.categoryLabel}
                </Link>
                <span aria-hidden="true">·</span>
                <span>{article.readTime}</span>
              </div>
              <h3 className="font-serif text-2xl sm:text-[26px] font-medium leading-[1.18] text-[#0B0B0B] mb-2.5">
                <Link
                  to={`/article/${article.slug}`}
                  className="hover:text-[#967B4F] transition-colors"
                >
                  {article.title}
                </Link>
              </h3>
              <p className="text-sm leading-relaxed text-[#66645E] mb-4 flex-1">
                {article.excerpt}
              </p>
              <p className="text-xs text-[#66645E] pt-3 border-t border-[#0B0B0B]/10">
                Por {article.author} <span aria-hidden="true">·</span>{' '}
                {article.date}
              </p>
            </article>
          ))}
        </div>
      </section>

      {/* 3. Current Issue Spotlight (Sand Surface #EFECE5) */}
      <section className="bg-[#EFECE5] border-y border-[#0B0B0B]/10 my-8 lg:my-14">
        <div className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-10 py-14 lg:py-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center">
            {/* Miniature Magazine Cover Preview */}
            <div className="lg:col-span-5 flex justify-center">
              <Link
                to={`/magazine/${CURRENT_ISSUE.slug}`}
                className="group relative block w-full max-w-[330px] aspect-[3/4] bg-[#0B0B0B] shadow-2xl overflow-hidden"
                aria-label="Abrir visualizador interativo da Edição 001"
              >
                <EditorialImage
                  src={CURRENT_ISSUE.coverImage}
                  alt={CURRENT_ISSUE.coverAlt ?? CURRENT_ISSUE.title}
                  className="w-full h-full"
                  imgClassName="object-top transition-transform duration-500 ease-out group-hover:scale-[1.03]"
                />
                <div className="absolute inset-0 bg-gradient-to-b from-[#0B0B0B]/55 via-transparent to-[#0B0B0B]/80 flex flex-col justify-between p-6 text-[#F7F5F0]">
                  <div className="text-center pt-1">
                    <span className="block text-[11px] tracking-[0.2em] uppercase text-[#F7F5F0]/85 mb-1">
                      {CURRENT_ISSUE.number} · {CURRENT_ISSUE.year}
                    </span>
                    <span className="font-serif text-4xl sm:text-[42px] tracking-[0.2em] leading-none block pl-[0.2em]">
                      MONARCH
                    </span>
                  </div>
                  <div className="space-y-2 border-t border-[#F7F5F0]/30 pt-3">
                    <p className="font-serif text-xl italic leading-tight">
                      {CURRENT_ISSUE.title}
                    </p>
                    <p className="text-[11px] tracking-[0.12em] uppercase text-[#F7F5F0]/85">
                      Conteúdo Fictício · Universo RPG
                    </p>
                  </div>
                </div>
              </Link>
            </div>

            {/* Issue Details & Actions */}
            <div className="lg:col-span-7 space-y-6">
              <div className="flex flex-wrap items-center gap-2 text-xs text-[#66645E]">
                <span className="uppercase tracking-[0.16em] text-[#967B4F] font-medium">
                  Edição Atual
                </span>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">
                  {CURRENT_ISSUE.pageCount} páginas interativas
                </span>
                <span aria-hidden="true">·</span>
                <span>{CURRENT_ISSUE.season}</span>
              </div>

              <h2 className="font-serif text-4xl sm:text-5xl font-medium leading-[1.08] text-[#0B0B0B]">
                {CURRENT_ISSUE.title}
              </h2>

              <p className="text-base leading-[1.75] text-[#66645E] max-w-[58ch]">
                {CURRENT_ISSUE.editorNote}
              </p>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-6 py-5 border-y border-[#0B0B0B]/12">
                <div>
                  <p className="text-[11px] uppercase tracking-[0.14em] text-[#66645E] mb-1">
                    Edição
                  </p>
                  <p className="font-serif text-2xl text-[#0B0B0B] tabular-nums">
                    001
                  </p>
                </div>
                <div>
                  <p className="text-[11px] uppercase tracking-[0.14em] text-[#66645E] mb-1">
                    Páginas
                  </p>
                  <p className="font-serif text-2xl text-[#0B0B0B] tabular-nums">
                    10
                  </p>
                </div>
                <div>
                  <p className="text-[11px] uppercase tracking-[0.14em] text-[#66645E] mb-1">
                    Formato
                  </p>
                  <p className="font-serif text-2xl text-[#0B0B0B]">3:4</p>
                </div>
                <div>
                  <p className="text-[11px] uppercase tracking-[0.14em] text-[#66645E] mb-1">
                    Acesso
                  </p>
                  <p className="font-serif text-2xl text-[#0B0B0B]">Livre</p>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row gap-3 sm:gap-4 pt-1">
                <Link
                  to={`/magazine/${CURRENT_ISSUE.slug}`}
                  className="inline-flex items-center justify-center gap-2 min-h-[48px] px-7 bg-[#0B0B0B] text-[#F7F5F0] text-xs tracking-[0.15em] uppercase font-medium hover:bg-[#967B4F] transition-colors whitespace-nowrap"
                >
                  <BookOpen className="w-4 h-4" strokeWidth={1.5} />
                  Folhear Edição Interativa
                </Link>
                <Link
                  to="/current-issue"
                  className="inline-flex items-center justify-center gap-2 min-h-[48px] px-7 border border-[#0B0B0B] text-[#0B0B0B] text-xs tracking-[0.15em] uppercase font-medium hover:bg-[#F7F5F0] transition-colors whitespace-nowrap"
                >
                  Ver Sumário Completo
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 4. Curated Department Blocks */}
      <section className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-10 py-12 lg:py-16">
        <div className="flex items-end justify-between gap-4 mb-10">
          <div>
            <p className="text-xs uppercase tracking-[0.16em] text-[#967B4F] mb-2">
              Por Editoria
            </p>
            <h2 className="font-serif text-3xl sm:text-4xl font-medium text-[#0B0B0B]">
              Destaques das Seções
            </h2>
          </div>
          <Link
            to="/archive"
            className="text-xs uppercase tracking-[0.14em] text-[#0B0B0B] editorial-link whitespace-nowrap shrink-0 pb-0.5"
          >
            MONARCH Archive
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-x-10 gap-y-12">
          {departmentSpotlights.map((article) => (
            <article
              key={article.slug}
              className="grid grid-cols-1 sm:grid-cols-12 gap-5 items-stretch pb-8 border-b border-[#0B0B0B]/12 group"
            >
              <Link
                to={`/article/${article.slug}`}
                className="sm:col-span-5 block"
              >
                <EditorialImage
                  src={article.image}
                  alt={article.imageAlt}
                  fallbackTitle={article.categoryLabel}
                  className="aspect-[4/3] sm:aspect-auto sm:h-full min-h-[180px] w-full"
                  imgClassName="transition-transform duration-500 ease-out group-hover:scale-[1.03]"
                />
              </Link>
              <div className="sm:col-span-7 flex flex-col justify-between gap-3">
                <div className="space-y-2">
                  <Link
                    to={`/section/${article.category}`}
                    className="inline-block text-[11px] uppercase tracking-[0.16em] text-[#967B4F] hover:text-[#0B0B0B] transition-colors"
                  >
                    {article.categoryLabel}
                  </Link>
                  <h3 className="font-serif text-2xl sm:text-[27px] font-medium leading-[1.15] text-[#0B0B0B]">
                    <Link
                      to={`/article/${article.slug}`}
                      className="hover:text-[#967B4F] transition-colors"
                    >
                      {article.title}
                    </Link>
                  </h3>
                  <p className="text-sm leading-relaxed text-[#66645E]">
                    {article.excerpt}
                  </p>
                </div>
                <div className="flex items-center justify-between text-xs text-[#66645E] pt-2">
                  <span>{article.author}</span>
                  <Link
                    to={`/section/${article.category}`}
                    className="uppercase tracking-[0.12em] text-[#0B0B0B] editorial-link"
                  >
                    Explorar
                  </Link>
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* 5. Special Features (High-contrast Editorial Black band) */}
      <section className="bg-[#0B0B0B] text-[#F7F5F0] py-16 lg:py-20 mt-6">
        <div className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-10">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-8 mb-10 border-b border-[#F7F5F0]/15">
            <div>
              <p className="text-xs uppercase tracking-[0.18em] text-[#967B4F] mb-2">
                Leitura Longa
              </p>
              <h2 className="font-serif text-3xl sm:text-5xl font-medium text-[#F7F5F0]">
                Reportagens Especiais
              </h2>
            </div>
            <Link
              to="/features"
              className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.14em] text-[#F7F5F0] hover:text-[#967B4F] transition-colors whitespace-nowrap shrink-0"
            >
              Todas as Reportagens
              <ArrowRight className="w-4 h-4" strokeWidth={1.5} />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 lg:gap-10">
            {displayedSpecials.map((feature, index) => (
              <article key={feature.slug} className="flex flex-col h-full group">
                <Link to={`/article/${feature.slug}`} className="block mb-5">
                  <EditorialImage
                    src={feature.image}
                    alt={feature.imageAlt}
                    fallbackTitle={feature.categoryLabel}
                    className="aspect-[4/3] w-full bg-[#1C1B18]"
                    imgClassName="transition-transform duration-500 ease-out group-hover:scale-[1.03]"
                  />
                </Link>
                <div className="flex items-center gap-2 text-xs text-[#F7F5F0]/65 mb-2 tabular-nums">
                  <span className="text-[#967B4F]">0{index + 1}</span>
                  <span aria-hidden="true">/</span>
                  <span className="uppercase tracking-[0.14em]">
                    {feature.categoryLabel}
                  </span>
                </div>
                <h3 className="font-serif text-2xl sm:text-[27px] font-medium leading-[1.18] text-[#F7F5F0] mb-3">
                  <Link
                    to={`/article/${feature.slug}`}
                    className="hover:text-[#967B4F] transition-colors"
                  >
                    {feature.title}
                  </Link>
                </h3>
                <p className="text-sm leading-relaxed text-[#F7F5F0]/70 mb-5 flex-1">
                  {feature.excerpt}
                </p>
                <Link
                  to={`/article/${feature.slug}`}
                  className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.14em] text-[#967B4F] hover:text-[#F7F5F0] transition-colors pt-3 border-t border-[#F7F5F0]/15"
                >
                  Ler Especial
                  <ArrowRight className="w-3.5 h-3.5" strokeWidth={1.5} />
                </Link>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* 6. Quiet In-Page Mandatory Disclaimer Block before Footer */}
      <section className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-10 pt-14 lg:pt-16">
        <div className="border-t border-b border-[#0B0B0B]/15 py-6 text-center space-y-1.5">
          <p className="text-xs sm:text-sm tracking-[0.12em] uppercase font-medium text-[#0B0B0B]">
            {MANDATORY_DISCLAIMER}
          </p>
          <p className="text-xs text-[#66645E]">
            Todos os personagens, marcas, casas de costura e eventos retratados
            são exclusivamente fictícios.
          </p>
        </div>
      </section>
    </div>
  );
}
