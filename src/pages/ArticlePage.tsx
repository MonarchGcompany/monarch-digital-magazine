import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowUp, BookOpen, Check, Copy, Share2 } from 'lucide-react';
import { MANDATORY_DISCLAIMER } from '../data/editorialData';
import { useEditorialContent } from '../context/EditorialContentContext';
import { EditorialImage } from '../components/EditorialImage';
import { RichTextInline } from '../components/RichTextInline';

type ArticleFontSize = 'normal' | 'medium' | 'large';
const ARTICLE_FONT_KEY = 'monarch_article_font_size';

function readStoredArticleFontSize(): ArticleFontSize {
  if (typeof window === 'undefined') return 'normal';
  try {
    const val = window.localStorage.getItem(ARTICLE_FONT_KEY);
    if (val === 'medium' || val === 'large' || val === 'normal') return val;
  } catch {
    // Ignore storage errors
  }
  return 'normal';
}

const ARTICLE_FONT_CLASSES: Record<ArticleFontSize, string> = {
  normal: 'text-[16px] leading-[1.8]',
  medium: 'text-[18px] leading-[1.82]',
  large: 'text-[20px] leading-[1.84]',
};

export function ArticlePage() {
  const { slug = '' } = useParams<{ slug: string }>();
  const { getArticleBySlug, getRelatedArticles } = useEditorialContent();
  const article = getArticleBySlug(slug);
  const [copied, setCopied] = useState(false);
  const [fontSize, setFontSize] = useState<ArticleFontSize>(
    readStoredArticleFontSize
  );

  const changeFontSize = (next: ArticleFontSize) => {
    setFontSize(next);
    try {
      window.localStorage.setItem(ARTICLE_FONT_KEY, next);
    } catch {
      // Ignore storage errors
    }
  };

  if (!article) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-24 text-center space-y-5">
        <p className="text-xs uppercase tracking-[0.18em] text-[#967B4F]">
          MONARCH Digital Magazine
        </p>
        <h1 className="font-serif text-4xl font-medium text-[#0B0B0B]">
          Matéria não encontrada
        </h1>
        <p className="text-sm text-[#66645E]">
          O artigo solicitado pode ter sido movido ou não pertence à edição
          publicada.
        </p>
        <div className="flex flex-wrap justify-center gap-3 pt-2">
          <Link
            to="/"
            className="inline-flex items-center justify-center min-h-[44px] px-6 bg-[#0B0B0B] text-[#F7F5F0] text-xs uppercase tracking-[0.14em] hover:bg-[#967B4F] transition-colors"
          >
            Voltar ao Início
          </Link>
          <Link
            to="/current-issue"
            className="inline-flex items-center justify-center min-h-[44px] px-6 border border-[#0B0B0B] text-xs uppercase tracking-[0.14em] hover:bg-[#EFECE5] transition-colors"
          >
            Ver Edição Atual
          </Link>
        </div>
      </div>
    );
  }

  const related = getRelatedArticles(article, 3);
  const shareUrl = typeof window !== 'undefined' ? window.location.href : '';

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2400);
    } catch {
      setCopied(false);
    }
  };

  const handleNativeShare = async () => {
    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        await navigator.share({
          title: `${article.title} — MONARCH`,
          text: article.subtitle,
          url: shareUrl,
        });
      } catch {
        // User canceled share dialog
      }
    } else {
      handleCopyLink();
    }
  };

  return (
    <article className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-10 py-8 lg:py-14">
      {/* Back navigation */}
      <div className="mb-8 flex items-center justify-between gap-4">
        <Link
          to={`/section/${article.category}`}
          className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.14em] text-[#66645E] hover:text-[#0B0B0B] transition-colors min-h-[40px]"
        >
          <ArrowLeft className="w-4 h-4" strokeWidth={1.5} />
          {article.categoryLabel}
        </Link>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleCopyLink}
            className="inline-flex items-center gap-1.5 min-h-[38px] px-3 text-xs tracking-[0.1em] uppercase text-[#66645E] hover:text-[#0B0B0B] transition-colors cursor-pointer"
          >
            {copied ? (
              <>
                <Check className="w-3.5 h-3.5 text-[#967B4F]" strokeWidth={1.75} />
                Copiado
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" strokeWidth={1.5} />
                Link
              </>
            )}
          </button>
          <button
            type="button"
            onClick={handleNativeShare}
            className="inline-flex items-center gap-1.5 min-h-[38px] px-3 border border-[#0B0B0B]/20 text-xs tracking-[0.1em] uppercase text-[#0B0B0B] hover:border-[#0B0B0B] transition-colors cursor-pointer"
          >
            <Share2 className="w-3.5 h-3.5" strokeWidth={1.5} />
            Compartilhar
          </button>
        </div>
      </div>

      {/* Article Header */}
      <header className="max-w-4xl mx-auto text-center space-y-5 pb-10">
        <div className="flex flex-wrap items-center justify-center gap-2 text-xs text-[#66645E]">
          <Link
            to={`/section/${article.category}`}
            className="uppercase tracking-[0.16em] text-[#967B4F] font-medium hover:text-[#0B0B0B] transition-colors"
          >
            {article.categoryLabel}
          </Link>
          <span aria-hidden="true">·</span>
          <span>{article.date}</span>
          <span aria-hidden="true">·</span>
          <span>{article.readTime}</span>
        </div>

        <h1 className="font-serif text-4xl sm:text-5xl lg:text-6xl font-bold tracking-[-0.015em] leading-[1.06] text-[#0B0B0B]">
          {article.title}
        </h1>

        <p className="text-base sm:text-lg leading-[1.65] text-[#66645E] max-w-2xl mx-auto">
          {article.subtitle}
        </p>

        <p className="text-xs uppercase tracking-[0.14em] text-[#0B0B0B]/80 pt-1">
          Por {article.author}
        </p>
      </header>

      {/* Lead Image & Caption */}
      <figure className="max-w-5xl mx-auto mb-12 lg:mb-16">
        <EditorialImage
          src={article.image}
          alt={article.imageAlt}
          fallbackTitle={article.title}
          loading="eager"
          fit="contain"
          className="w-full"
          imgClassName="max-h-[78vh]"
        />
        <figcaption className="font-serif italic text-sm text-[#66645E] mt-3 text-center">
          {article.imageCaption}
        </figcaption>
      </figure>

      {/* Reading Size Control Bar (A- / A+) */}
      <div className="max-w-[68ch] mx-auto mb-6 flex items-center justify-between gap-3 py-2.5 border-y border-[#0B0B0B]/10">
        <span className="text-xs uppercase tracking-[0.12em] text-[#595751]">
          Tamanho do texto
        </span>
        <div
          className="inline-flex items-center border border-[#0B0B0B]/15"
          role="group"
          aria-label="Ajustar tamanho do texto da matéria"
        >
          {(
            [
              { id: 'normal', label: 'A-', title: 'Normal (16px)' },
              { id: 'medium', label: 'A', title: 'Médio (18px)' },
              { id: 'large', label: 'A+', title: 'Grande (20px)' },
            ] as const
          ).map((opt) => {
            const active = fontSize === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => changeFontSize(opt.id)}
                aria-pressed={active}
                title={opt.title}
                className={`min-h-[36px] min-w-[42px] px-2.5 text-xs font-medium transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#0B0B0B] text-[#F7F5F0]'
                    : 'text-[#595751] hover:bg-[#EFECE5]'
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Reading Canvas */}
      <div
        className={`max-w-[68ch] mx-auto space-y-7 text-[#0B0B0B]/92 transition-[font-size] duration-150 ${ARTICLE_FONT_CLASSES[fontSize]}`}
      >
        {article.paragraphs.map((paragraph, index) => (
          <p
            key={index}
            className={index === 0 ? 'monarch-dropcap' : undefined}
          >
            <RichTextInline text={paragraph} />
          </p>
        ))}

        {/* Pull Quote — subtle top/bottom hairlines, zero thick left bar */}
        {article.pullQuote && (
          <blockquote className="my-12 py-8 border-y border-[#967B4F]/40 text-center space-y-3">
            <p className="font-serif text-2xl sm:text-3xl italic leading-[1.35] text-[#0B0B0B]">
              {article.pullQuote.text}
            </p>
            <cite className="block not-italic text-xs uppercase tracking-[0.14em] text-[#66645E]">
              {article.pullQuote.attribution}
            </cite>
          </blockquote>
        )}

        {/* Credits Block */}
        <aside className="mt-14 pt-8 border-t border-[#0B0B0B]/15 space-y-5">
          <h2 className="font-sans text-xs uppercase tracking-[0.16em] text-[#967B4F]">
            Créditos da Matéria
          </h2>
          <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
            {article.credits.map((credit) => (
              <div
                key={credit.role}
                className="pb-3 border-b border-[#0B0B0B]/10"
              >
                <dt className="text-xs uppercase tracking-[0.12em] text-[#595751] mb-0.5">
                  {credit.role}
                </dt>
                <dd className="text-[#0B0B0B] font-medium">{credit.name}</dd>
              </div>
            ))}
          </dl>

          <div className="bg-[#EFECE5] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <p className="text-xs uppercase tracking-[0.14em] text-[#967B4F]">
                Edição Completa
              </p>
              <p className="font-serif text-xl text-[#0B0B0B]">
                Leia esta história dentro da revista interativa.
              </p>
            </div>
            <Link
              to={`/magazine/${article.issueSlug}`}
              className="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 bg-[#0B0B0B] text-[#F7F5F0] text-xs uppercase tracking-[0.14em] hover:bg-[#967B4F] transition-colors whitespace-nowrap shrink-0"
            >
              <BookOpen className="w-4 h-4" strokeWidth={1.5} />
              Folhear Edição
            </Link>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <p className="text-xs text-[#595751]">{MANDATORY_DISCLAIMER}</p>
            <button
              type="button"
              onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
              className="inline-flex items-center gap-1.5 min-h-[38px] px-3 border border-[#0B0B0B]/20 text-xs uppercase tracking-[0.12em] text-[#0B0B0B] hover:bg-[#EFECE5] transition-colors cursor-pointer"
            >
              <ArrowUp className="w-3.5 h-3.5" strokeWidth={1.5} />
              Voltar ao topo
            </button>
          </div>
        </aside>
      </div>

      {/* Related Articles */}
      <section className="max-w-[1320px] mx-auto mt-16 lg:mt-24 pt-12 border-t border-[#0B0B0B]/15 space-y-8">
        <div className="flex items-end justify-between gap-4">
          <h2 className="font-serif text-3xl sm:text-4xl font-medium text-[#0B0B0B]">
            Matérias Relacionadas
          </h2>
          <Link
            to="/features"
            className="text-xs uppercase tracking-[0.14em] text-[#0B0B0B] editorial-link whitespace-nowrap"
          >
            Ver Especiais
          </Link>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {related.map((item) => (
            <article key={item.slug} className="space-y-3 group">
              <Link to={`/article/${item.slug}`} className="block">
                <EditorialImage
                  src={item.image}
                  alt={item.imageAlt}
                  className="aspect-[4/3] w-full"
                  imgClassName="transition-transform duration-500 ease-out group-hover:scale-[1.03]"
                />
              </Link>
              <p className="text-xs uppercase tracking-[0.13em] text-[#967B4F]">
                {item.categoryLabel}
              </p>
              <h3 className="font-serif text-2xl font-medium text-[#0B0B0B] leading-snug">
                <Link
                  to={`/article/${item.slug}`}
                  className="hover:text-[#967B4F] transition-colors"
                >
                  {item.title}
                </Link>
              </h3>
              <p className="text-xs text-[#66645E]">
                Por {item.author} · {item.readTime}
              </p>
            </article>
          ))}
        </div>
      </section>
    </article>
  );
}
