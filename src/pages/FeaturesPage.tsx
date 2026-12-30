import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { MANDATORY_DISCLAIMER } from '../data/editorialData';
import { useEditorialContent } from '../context/EditorialContentContext';
import { EditorialImage } from '../components/EditorialImage';

export function FeaturesPage() {
  const { articles: ARTICLES } = useEditorialContent();
  const features = ARTICLES.filter((article) => article.isSpecialFeature);
  const additional = ARTICLES.filter((article) => !article.isSpecialFeature).slice(0, 3);

  return (
    <div className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-10 py-10 lg:py-16 space-y-14">
      <header className="max-w-3xl space-y-4 pb-8 border-b border-[#0B0B0B]/15">
        <p className="text-xs uppercase tracking-[0.18em] text-[#967B4F]">
          Dossiês & Leitura Longa
        </p>
        <h1 className="font-serif text-4xl sm:text-5xl lg:text-6xl font-medium leading-[1.06] text-[#0B0B0B]">
          Reportagens Especiais
        </h1>
        <p className="text-base leading-[1.7] text-[#66645E]">
          Narrativas aprofundadas sobre moda, arquitetura, sociedade e patrimônio
          cultural dentro do universo editorial fictício MONARCH.
        </p>
      </header>

      {/* Primary special features in alternating editorial splits */}
      <div className="space-y-14 lg:space-y-20">
        {features.map((feature, index) => {
          const reversed = index % 2 === 1;
          return (
            <article
              key={feature.slug}
              className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center pb-14 lg:pb-16 border-b border-[#0B0B0B]/12 group"
            >
              <Link
                to={`/article/${feature.slug}`}
                className={`lg:col-span-7 block ${reversed ? 'lg:order-2' : ''}`}
              >
                <EditorialImage
                  src={feature.image}
                  alt={feature.imageAlt}
                  fallbackTitle={feature.categoryLabel}
                  className="aspect-[4/3] w-full"
                  imgClassName="transition-transform duration-500 ease-out group-hover:scale-[1.02]"
                />
              </Link>

              <div
                className={`lg:col-span-5 space-y-4 ${reversed ? 'lg:order-1' : ''}`}
              >
                <div className="flex items-center gap-2 text-xs text-[#66645E] tabular-nums">
                  <span className="text-[#967B4F] font-medium">
                    0{index + 1}
                  </span>
                  <span aria-hidden="true">/</span>
                  <Link
                    to={`/section/${feature.category}`}
                    className="uppercase tracking-[0.14em] hover:text-[#0B0B0B] transition-colors"
                  >
                    {feature.categoryLabel}
                  </Link>
                  <span aria-hidden="true">·</span>
                  <span>{feature.readTime}</span>
                </div>

                <h2 className="font-serif text-3xl sm:text-4xl font-medium leading-[1.12] text-[#0B0B0B]">
                  <Link
                    to={`/article/${feature.slug}`}
                    className="hover:text-[#967B4F] transition-colors"
                  >
                    {feature.title}
                  </Link>
                </h2>

                <p className="text-base leading-[1.7] text-[#66645E]">
                  {feature.subtitle}
                </p>

                <p className="text-xs text-[#66645E] pt-2">
                  Por {feature.author} <span aria-hidden="true">·</span>{' '}
                  {feature.date}
                </p>

                <div className="pt-2">
                  <Link
                    to={`/article/${feature.slug}`}
                    className="inline-flex items-center gap-2 min-h-[44px] px-6 border border-[#0B0B0B] text-xs uppercase tracking-[0.14em] text-[#0B0B0B] hover:bg-[#0B0B0B] hover:text-[#F7F5F0] transition-colors"
                  >
                    Ler Reportagem
                    <ArrowRight className="w-4 h-4" strokeWidth={1.5} />
                  </Link>
                </div>
              </div>
            </article>
          );
        })}
      </div>

      {/* Also Recommended */}
      <section className="space-y-8">
        <h2 className="font-serif text-3xl font-medium text-[#0B0B0B]">
          Outras Leituras em Destaque
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {additional.map((article) => (
            <article key={article.slug} className="space-y-3 group">
              <Link to={`/article/${article.slug}`} className="block">
                <EditorialImage
                  src={article.image}
                  alt={article.imageAlt}
                  className="aspect-[4/3] w-full"
                  imgClassName="transition-transform duration-500 ease-out group-hover:scale-[1.03]"
                />
              </Link>
              <p className="text-[11px] uppercase tracking-[0.14em] text-[#967B4F]">
                {article.categoryLabel}
              </p>
              <h3 className="font-serif text-2xl font-medium text-[#0B0B0B] leading-snug">
                <Link
                  to={`/article/${article.slug}`}
                  className="hover:text-[#967B4F] transition-colors"
                >
                  {article.title}
                </Link>
              </h3>
              <p className="text-xs text-[#66645E]">
                {article.author} · {article.readTime}
              </p>
            </article>
          ))}
        </div>
      </section>

      <p className="text-xs text-[#66645E] text-center pt-4">
        {MANDATORY_DISCLAIMER}
      </p>
    </div>
  );
}
