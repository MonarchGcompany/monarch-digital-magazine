import { Link, useParams } from 'react-router-dom';
import {
  MANDATORY_DISCLAIMER,
  SECTION_METADATA,
} from '../data/editorialData';
import { useEditorialContent } from '../context/EditorialContentContext';
import type { SectionCategory } from '../types/editorial';
import { EditorialImage } from '../components/EditorialImage';

const VALID_CATEGORIES = Object.keys(SECTION_METADATA) as SectionCategory[];

export function SectionPage() {
  const { category = '' } = useParams<{ category: string }>();
  const { articles: ARTICLES, getArticlesByCategory } = useEditorialContent();
  const normalized = category.toLowerCase() as SectionCategory;
  const isValid = VALID_CATEGORIES.includes(normalized);

  if (!isValid) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-24 text-center space-y-5">
        <p className="text-xs uppercase tracking-[0.18em] text-[#967B4F]">
          Editoria
        </p>
        <h1 className="font-serif text-4xl font-medium text-[#0B0B0B]">
          Seção não encontrada
        </h1>
        <p className="text-sm text-[#66645E]">
          A editoria solicitada não faz parte do índice público de MONARCH.
        </p>
        <Link
          to="/"
          className="inline-flex items-center justify-center min-h-[44px] px-7 bg-[#0B0B0B] text-[#F7F5F0] text-xs uppercase tracking-[0.15em] hover:bg-[#967B4F] transition-colors"
        >
          Voltar à Página Inicial
        </Link>
      </div>
    );
  }

  const meta = SECTION_METADATA[normalized];
  const sectionArticles = getArticlesByCategory(normalized);
  const complementary = ARTICLES.filter((a) => a.category !== normalized).slice(
    0,
    3
  );

  return (
    <div className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-10 py-10 lg:py-16 space-y-12">
      {/* Header */}
      <header className="max-w-3xl space-y-3 pb-8 border-b border-[#0B0B0B]/15">
        <p className="text-xs uppercase tracking-[0.18em] text-[#967B4F]">
          Editoria · MONARCH
        </p>
        <h1 className="font-serif text-4xl sm:text-5xl lg:text-6xl font-medium leading-[1.06] text-[#0B0B0B]">
          {meta.title}
        </h1>
        <p className="font-serif text-xl italic text-[#0B0B0B]/80">
          {meta.subtitle}
        </p>
        <p className="text-base leading-[1.7] text-[#66645E] max-w-[60ch] pt-1">
          {meta.description}
        </p>
      </header>

      {/* Section quick switcher */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2 -mx-4 px-4 sm:mx-0 sm:px-0">
        {VALID_CATEGORIES.map((cat) => (
          <Link
            key={cat}
            to={`/section/${cat}`}
            className={`min-h-[38px] px-3.5 inline-flex items-center text-[11px] uppercase tracking-[0.14em] whitespace-nowrap shrink-0 transition-colors ${
              cat === normalized
                ? 'bg-[#0B0B0B] text-[#F7F5F0]'
                : 'text-[#66645E] hover:text-[#0B0B0B] hover:bg-[#EFECE5]'
            }`}
          >
            {SECTION_METADATA[cat].title}
          </Link>
        ))}
      </div>

      {/* Articles in this category */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 lg:gap-10">
        {sectionArticles.map((article) => (
          <article key={article.slug} className="flex flex-col h-full group">
            <Link to={`/article/${article.slug}`} className="block mb-4">
              <EditorialImage
                src={article.image}
                alt={article.imageAlt}
                fallbackTitle={meta.title}
                className="aspect-[4/3] w-full"
                imgClassName="transition-transform duration-500 ease-out group-hover:scale-[1.03]"
              />
            </Link>
            <div className="flex items-center gap-2 text-xs text-[#66645E] mb-2">
              <span className="uppercase tracking-[0.14em] text-[#967B4F]">
                {article.categoryLabel}
              </span>
              <span aria-hidden="true">·</span>
              <span>{article.readTime}</span>
            </div>
            <h2 className="font-serif text-2xl sm:text-[27px] font-medium leading-[1.18] text-[#0B0B0B] mb-2.5">
              <Link
                to={`/article/${article.slug}`}
                className="hover:text-[#967B4F] transition-colors"
              >
                {article.title}
              </Link>
            </h2>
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

      {/* Related across other sections */}
      <section className="pt-12 border-t border-[#0B0B0B]/12 space-y-8">
        <h2 className="font-serif text-3xl font-medium text-[#0B0B0B]">
          Também Nesta Edição
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {complementary.map((article) => (
            <article key={article.slug} className="space-y-2.5 group">
              <Link to={`/article/${article.slug}`} className="block">
                <EditorialImage
                  src={article.image}
                  alt={article.imageAlt}
                  className="aspect-[4/3] w-full"
                  imgClassName="transition-transform duration-500 ease-out group-hover:scale-[1.03]"
                />
              </Link>
              <Link
                to={`/section/${article.category}`}
                className="inline-block text-[11px] uppercase tracking-[0.14em] text-[#967B4F]"
              >
                {article.categoryLabel}
              </Link>
              <h3 className="font-serif text-xl sm:text-2xl font-medium text-[#0B0B0B] leading-snug">
                <Link
                  to={`/article/${article.slug}`}
                  className="hover:text-[#967B4F] transition-colors"
                >
                  {article.title}
                </Link>
              </h3>
            </article>
          ))}
        </div>
      </section>

      <p className="text-xs text-[#66645E] text-center pt-2">
        {MANDATORY_DISCLAIMER}
      </p>
    </div>
  );
}
