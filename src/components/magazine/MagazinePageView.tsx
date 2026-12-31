import React from 'react';
import type { MagazinePage } from '../../types/editorial';
import { MANDATORY_DISCLAIMER } from '../../data/editorialData';
import { EditorialImage } from '../EditorialImage';
import { RichTextInline } from '../RichTextInline';

interface MagazinePageViewProps {
  page: MagazinePage;
  totalPages: number;
  issueNumber?: string;
  onJumpToPage?: (pageNumber: number) => void;
  isSpread?: boolean;
}

export const MagazinePageView = React.forwardRef<
  HTMLDivElement,
  MagazinePageViewProps
>(function MagazinePageView(
  { page, totalPages, issueNumber, onJumpToPage, isSpread = false },
  ref
) {
  const isLeftPage = page.pageNumber % 2 === 0;
  const shadowClass = isSpread
    ? isLeftPage
      ? 'monarch-page-shadow-left'
      : 'monarch-page-shadow-right'
    : '';

  const pageNumberLabel = `${String(page.pageNumber).padStart(2, '0')} / ${String(
    totalPages
  ).padStart(2, '0')}`;

  // 1. COVER PAGE
  if (page.type === 'cover') {
    return (
      <div
        ref={ref}
        data-density="hard"
        className={`relative w-full h-full bg-[#0B0B0B] text-[#F7F5F0] overflow-hidden select-none ${shadowClass}`}
      >
        <EditorialImage
          src={page.image}
          alt={page.imageAlt ?? page.title}
          className="absolute inset-0 w-full h-full"
          imgClassName="object-top"
          loading="eager"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-[#0B0B0B]/65 via-[#0B0B0B]/10 to-[#0B0B0B]/85 flex flex-col justify-between p-5 sm:p-7">
          <div className="text-center pt-1">
            <p className="text-[10px] sm:text-[11px] tracking-[0.22em] uppercase text-[#F7F5F0]/90 mb-1">
              {page.kicker}
            </p>
            <h1 className="font-serif text-[34px] sm:text-[44px] font-medium tracking-[0.22em] leading-none pl-[0.22em] text-[#F7F5F0]">
              {page.title}
            </h1>
            <p className="text-[10px] sm:text-[11px] tracking-[0.18em] uppercase text-[#B89B6B] mt-1.5">
              The World, Redefined.
            </p>
          </div>

          <div className="border-t border-[#F7F5F0]/40 pt-3.5 space-y-1.5">
            <p className="font-serif text-xl sm:text-2xl italic leading-tight text-[#F7F5F0]">
              {page.subtitle}
            </p>
            <div className="flex items-center justify-between gap-2 text-[10px] sm:text-[11px] tracking-[0.14em] uppercase text-[#F7F5F0]/90">
              <span>{page.byline}</span>
              <span className="tabular-nums">01</span>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // 10. BACK COVER PAGE — includes mandatory disclaimer prominently
  if (page.type === 'backcover') {
    return (
      <div
        ref={ref}
        data-density="hard"
        className={`relative w-full h-full bg-[#0B0B0B] text-[#F7F5F0] flex flex-col justify-between p-6 sm:p-8 overflow-hidden select-none border border-[#967B4F]/25 ${shadowClass}`}
      >
        <div className="flex items-center justify-between text-[10px] sm:text-[11px] tracking-[0.18em] uppercase text-[#F7F5F0]/75">
          <span>{page.kicker}</span>
          <span className="tabular-nums">{pageNumberLabel}</span>
        </div>

        <div className="text-center space-y-4 my-auto py-4 overflow-y-auto touch-pan-y">
          <h2 className="font-serif text-3xl sm:text-4xl tracking-[0.22em] pl-[0.22em] text-[#F7F5F0]">
            {page.title}
          </h2>
          <p className="text-[11px] sm:text-xs tracking-[0.22em] uppercase text-[#B89B6B]">
            {page.subtitle}
          </p>
          <div className="w-12 h-px bg-[#967B4F]/65 mx-auto my-4" />

          {page.colophon && (
            <dl className="max-w-[270px] mx-auto space-y-2 text-left text-[11px] sm:text-xs">
              {page.colophon.map((entry) => (
                <div
                  key={entry.role}
                  className="flex items-baseline justify-between gap-3 border-b border-[#F7F5F0]/15 pb-1.5"
                >
                  <dt className="uppercase tracking-[0.1em] text-[#F7F5F0]/70 shrink-0">
                    {entry.role}
                  </dt>
                  <dd className="text-[#F7F5F0]/95 text-right">{entry.name}</dd>
                </div>
              ))}
            </dl>
          )}
        </div>

        <div className="border-t border-[#967B4F]/35 pt-4 text-center space-y-1">
          <p className="text-[10px] tracking-[0.06em] uppercase font-normal text-[#F7F5F0]/65 leading-snug">
            {MANDATORY_DISCLAIMER}
          </p>
          <p className="text-[10px] text-[#F7F5F0]/50">
            Todos os personagens, marcas e narrativas são fictícios.
          </p>
        </div>
      </div>
    );
  }

  // 7. FULL-BLEED VISUAL EDITORIAL PAGE
  if (page.type === 'visual') {
    return (
      <div
        ref={ref}
        className={`relative w-full h-full bg-[#0B0B0B] text-[#F7F5F0] overflow-hidden select-none ${shadowClass}`}
      >
        <EditorialImage
          src={page.image}
          alt={page.imageAlt ?? page.title}
          className="absolute inset-0 w-full h-full"
          imgClassName="object-top"
          loading="eager"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-[#0B0B0B]/35 via-transparent via-50% to-[#0B0B0B]/85 flex flex-col justify-between p-5 sm:p-7">
          <div className="flex items-center justify-between text-[10px] sm:text-[11px] tracking-[0.16em] uppercase text-[#F7F5F0]/90">
            <span>{page.kicker}</span>
            <span className="tabular-nums">{pageNumberLabel}</span>
          </div>

          <div className="space-y-2 border-t border-[#F7F5F0]/25 pt-3 max-h-[65%] overflow-y-auto touch-pan-y pr-1">
            <h2 className="font-serif text-2xl sm:text-3xl font-semibold tracking-[-0.01em] leading-tight text-[#F7F5F0]">
              {page.title}
            </h2>
            {page.subtitle && (
              <p className="text-xs sm:text-[13px] text-[#F7F5F0]/90 leading-relaxed">
                {page.subtitle}
              </p>
            )}
            {page.body?.[0] && (
              <p className="text-[12px] sm:text-[12.5px] text-[#F7F5F0]/85 leading-[1.58]">
                <RichTextInline
                  text={page.body[0]}
                  strongClassName="font-semibold text-[#F7F5F0]"
                />
              </p>
            )}
            {page.imageCaption && (
              <p className="font-serif italic text-[10.5px] sm:text-[11px] text-[#C8AE82] pt-0.5">
                {page.imageCaption}
              </p>
            )}
          </div>
        </div>
      </div>
    );
  }

  // 8. SPECIAL PAGE — OBSIDIAN THEME
  if (page.type === 'special') {
    return (
      <div
        ref={ref}
        className={`relative w-full h-full bg-[#121110] text-[#F7F5F0] flex flex-col justify-between p-5 sm:p-7 overflow-hidden select-none ${shadowClass}`}
      >
        <div className="flex items-center justify-between text-[10px] sm:text-[10.5px] tracking-[0.16em] uppercase text-[#B89B6B] pb-2 border-b border-[#F7F5F0]/20">
          <span>{page.kicker}</span>
          <span className="tabular-nums text-[#F7F5F0]/75">
            {pageNumberLabel}
          </span>
        </div>

        <div className="flex-1 flex flex-col justify-start py-3 gap-3 min-h-0 overflow-y-auto touch-pan-y pr-1">
          <div className="space-y-1.5 shrink-0">
            <h2 className="font-serif text-2xl sm:text-[28px] font-semibold tracking-[-0.01em] leading-[1.08] text-[#F7F5F0]">
              {page.title}
            </h2>
            {page.subtitle && (
              <p className="text-xs text-[#F7F5F0]/85 leading-snug">
                {page.subtitle}
              </p>
            )}
            {page.byline && (
              <p className="text-[10px] uppercase tracking-[0.14em] text-[#B89B6B]">
                {page.byline}
              </p>
            )}
          </div>

          {page.image && (
            <div className="relative shrink-0 w-full">
              <EditorialImage
                src={page.image}
                alt={page.imageAlt ?? page.title}
                fit="contain"
                className="w-full"
                imgClassName="max-h-[240px] sm:max-h-[270px]"
                loading="eager"
              />
            </div>
          )}

          {page.body?.map((para, i) => (
            <p
              key={i}
              className="text-[12px] sm:text-[12.5px] leading-[1.6] text-[#F7F5F0]/88"
            >
              <RichTextInline
                text={para}
                strongClassName="font-semibold text-[#F7F5F0]"
              />
            </p>
          ))}

          {page.highlights && (
            <div className="grid grid-cols-3 gap-2 pt-2 border-t border-[#F7F5F0]/20 shrink-0 mt-auto">
              {page.highlights.map((h) => (
                <div key={h.label}>
                  <p className="text-[10px] uppercase tracking-[0.1em] text-[#B89B6B]">
                    {h.label}
                  </p>
                  <p className="text-[11px] text-[#F7F5F0]/90 leading-snug mt-0.5">
                    {h.value}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="flex items-center justify-between text-[10px] uppercase tracking-[0.12em] text-[#F7F5F0]/55 pt-2 border-t border-[#F7F5F0]/15">
          <span>MONARCH</span>
          <span>Entretenimento & RPG</span>
        </div>
      </div>
    );
  }

  // 3. CLICKABLE TABLE OF CONTENTS PAGE
  if (page.type === 'toc') {
    return (
      <div
        ref={ref}
        className={`relative w-full h-full bg-[#FFFFFF] text-[#0B0B0B] flex flex-col justify-between p-5 sm:p-7 overflow-hidden ${shadowClass}`}
      >
        <div className="flex items-center justify-between text-[10px] sm:text-[10.5px] tracking-[0.16em] uppercase text-[#967B4F] pb-2 border-b border-[#0B0B0B]/12">
          <span>{page.kicker}</span>
          <span className="tabular-nums text-[#66645E]">
            {pageNumberLabel}
          </span>
        </div>

        <div className="flex-1 flex flex-col py-3 min-h-0">
          <h2 className="font-serif text-2xl sm:text-3xl font-semibold tracking-[-0.01em] text-[#0B0B0B] leading-none">
            {page.title}
          </h2>
          <p className="text-xs text-[#66645E] mt-1 mb-3">
            {page.subtitle}
          </p>

          <ul className="divide-y divide-[#0B0B0B]/10 overflow-y-auto touch-pan-y flex-1 pr-1">
            {page.tocItems?.map((item) => (
              <li key={item.pageNumber}>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onJumpToPage?.(item.pageNumber);
                  }}
                  onMouseDown={(e) => e.stopPropagation()}
                  onTouchStart={(e) => e.stopPropagation()}
                  className="w-full text-left flex items-baseline gap-2.5 py-2 hover:bg-[#EFECE5]/75 px-1.5 -mx-1.5 transition-colors cursor-pointer group"
                >
                  <span className="font-serif text-sm sm:text-base text-[#967B4F] tabular-nums shrink-0 w-5">
                    {String(item.pageNumber).padStart(2, '0')}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-[10px] uppercase tracking-[0.12em] text-[#66645E]">
                      {item.section}
                    </p>
                    <p className="font-serif text-[15px] sm:text-base font-medium text-[#0B0B0B] leading-tight group-hover:text-[#967B4F] transition-colors truncate">
                      {item.title}
                    </p>
                  </div>
                </button>
              </li>
            ))}
          </ul>
        </div>

        <div className="flex items-center justify-between text-[10px] uppercase tracking-[0.12em] text-[#66645E] pt-2 border-t border-[#0B0B0B]/10">
          <span>MONARCH · {issueNumber || 'Edição'}</span>
          <span>Índice Interativo</span>
        </div>
      </div>
    );
  }

  // STANDARD IVORY/WHITE EDITORIAL PAGES (letter, editorial, report, interview)
  const bgClass = page.type === 'letter' ? 'bg-[#EFECE5]' : 'bg-[#F7F5F0]';

  return (
    <div
      ref={ref}
      className={`relative w-full h-full ${bgClass} text-[#0B0B0B] flex flex-col justify-between p-5 sm:p-7 overflow-hidden ${shadowClass}`}
    >
      {/* Top running header */}
      <div className="shrink-0 flex items-center justify-between text-[10px] sm:text-[10.5px] tracking-[0.15em] uppercase text-[#967B4F] pb-2 border-b border-[#0B0B0B]/12">
        <span className="truncate">{page.kicker}</span>
        <span className="tabular-nums text-[#66645E] shrink-0 ml-2">
          {pageNumberLabel}
        </span>
      </div>

      {/* Main page content */}
      <div className="flex-1 flex flex-col justify-start py-2.5 gap-2.5 min-h-0 overflow-y-auto touch-pan-y pb-3">
        <div className="space-y-1 shrink-0">
          <h2 className="font-serif text-[22px] sm:text-[26px] font-bold tracking-[-0.01em] leading-[1.08] text-[#0B0B0B]">
            {page.title}
          </h2>
          {page.subtitle && (
            <p className="text-[11.5px] sm:text-xs text-[#595751] leading-snug">
              {page.subtitle}
            </p>
          )}
          {page.byline && (
            <p className="text-[10px] uppercase tracking-[0.13em] text-[#0B0B0B]/75 pt-0.5">
              {page.byline}
            </p>
          )}
        </div>

        {/* Optional editorial image — edge-to-edge bleed inside page */}
        {page.image && (
          <figure className="space-y-1 shrink-0 -mx-5 sm:-mx-7">
            <EditorialImage
              src={page.image}
              alt={page.imageAlt ?? page.title}
              fit="cover"
              className="w-full aspect-[16/9] max-h-[165px]"
              imgClassName="object-top"
              loading="eager"
            />
            {page.imageCaption && (
              <figcaption className="font-serif italic text-[10.5px] text-[#66645E] leading-snug px-5 sm:px-7">
                {page.imageCaption}
              </figcaption>
            )}
          </figure>
        )}

        {/* Body paragraphs */}
        {page.body && (
          <div className="space-y-2.5">
            {page.body.map((paragraph, idx) => (
              <p
                key={idx}
                className="text-[12px] sm:text-[12.5px] leading-[1.6] text-[#0B0B0B]/92"
              >
                <RichTextInline text={paragraph} />
              </p>
            ))}
          </div>
        )}

        {/* Interview Q&A */}
        {page.interviewQA && (
          <div className="space-y-2.5">
            {page.interviewQA.map((qa, idx) => (
              <div
                key={idx}
                className="pb-2 border-b border-[#0B0B0B]/10 last:border-b-0"
              >
                <p className="font-serif text-[13.5px] sm:text-[14.5px] font-semibold text-[#0B0B0B] leading-snug">
                  {qa.question}
                </p>
                <p className="text-[11.5px] sm:text-[12.5px] leading-[1.55] text-[#4E4C47] mt-0.5">
                  {qa.answer}
                </p>
              </div>
            ))}
          </div>
        )}

        {/* Optional Quote */}
        {page.quote && (
          <blockquote className="py-2.5 border-y border-[#967B4F]/40 text-center space-y-1 shrink-0 mt-auto">
            <p className="font-serif text-sm sm:text-base italic leading-snug text-[#0B0B0B]">
              {page.quote}
            </p>
            {page.quoteAuthor && (
              <cite className="block not-italic text-[10px] uppercase tracking-[0.13em] text-[#595751]">
                {page.quoteAuthor}
              </cite>
            )}
          </blockquote>
        )}

        {/* Optional Highlights */}
        {page.highlights && (
          <div className="grid grid-cols-3 gap-2 pt-2 border-t border-[#0B0B0B]/12 shrink-0 mt-auto">
            {page.highlights.map((h) => (
              <div key={h.label}>
                <p className="text-[10px] uppercase tracking-[0.1em] text-[#967B4F]">
                  {h.label}
                </p>
                <p className="text-[11px] text-[#0B0B0B] leading-snug mt-0.5">
                  {h.value}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Bottom running footer */}
      <div className="shrink-0 flex items-center justify-between text-[10px] uppercase tracking-[0.12em] text-[#595751]/75 pt-2 border-t border-[#0B0B0B]/10">
        <span>MONARCH</span>
        <span>Entretenimento & RPG</span>
      </div>
    </div>
  );
});
