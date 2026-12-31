import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type TouchEvent,
} from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import HTMLFlipBook, { type HTMLFlipBookHandle } from 'react-pageflip';
import {
  ArrowLeft,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  List,
  Lock,
  Share2,
  X,
} from 'lucide-react';
import { MANDATORY_DISCLAIMER } from '../data/editorialData';
import type { Article, MagazineIssue } from '../types/editorial';
import { useEditorialContent } from '../context/EditorialContentContext';
import { EditorialImage } from '../components/EditorialImage';
import { RichTextInline } from '../components/RichTextInline';
import { MagazinePageView } from '../components/magazine/MagazinePageView';
import { ShareModal } from '../components/magazine/ShareModal';
import { FlipBookErrorBoundary } from '../components/magazine/FlipBookErrorBoundary';

type ReaderFontSize = 'normal' | 'medium' | 'large';
const READER_FONT_KEY = 'monarch_article_font_size';

function readStoredFontSize(): ReaderFontSize {
  if (typeof window === 'undefined') return 'normal';
  try {
    const val = window.localStorage.getItem(READER_FONT_KEY);
    if (val === 'medium' || val === 'large' || val === 'normal') return val;
  } catch {
    // Ignore storage access errors
  }
  return 'normal';
}

const READER_FONT_CLASSES: Record<ReaderFontSize, string> = {
  normal: 'text-[16px] leading-[1.78]',
  medium: 'text-[18px] leading-[1.8]',
  large: 'text-[20px] leading-[1.82]',
};

interface MagazineViewerPageProps {
  previewIssue?: MagazineIssue;
  linkedArticles?: Article[];
  isPrivatePreview?: boolean;
  onClosePreview?: () => void;
}

function computeViewportLayout(isPrivatePreview = false) {
  if (typeof window === 'undefined') {
    return { width: 340, height: 453, isDesktopSpread: false };
  }
  const vw = window.innerWidth;
  const vh = window.visualViewport?.height ?? window.innerHeight;
  const isDesktopSpread = vw >= 920;

  // Reserve vertical space for top bar (56px) + bottom control bar (74px) + padding + optional private preview banner (40px)
  const reservedChrome = isPrivatePreview ? 216 : 176;
  const maxAvailableHeight = Math.max(320, vh - reservedChrome);

  if (isDesktopSpread) {
    // 2 side-by-side 3:4 pages
    const maxPageWidth = Math.floor((Math.min(vw - 88, 1020)) / 2);
    const widthFromHeight = Math.floor(maxAvailableHeight * 0.75);
    const pageWidth = Math.max(260, Math.min(440, maxPageWidth, widthFromHeight));
    return {
      width: pageWidth,
      height: Math.round(pageWidth * (4 / 3)),
      isDesktopSpread: true,
    };
  }

  // Mobile / portrait tablet: 1 page at a time, centered 3:4 vertical priority
  const maxPageWidth = Math.min(vw - 28, 420);
  const widthFromHeight = Math.floor(maxAvailableHeight * 0.75);
  const pageWidth = Math.max(230, Math.min(maxPageWidth, widthFromHeight));
  return {
    width: pageWidth,
    height: Math.round(pageWidth * (4 / 3)),
    isDesktopSpread: false,
  };
}

export function MagazineViewerPage({
  previewIssue,
  linkedArticles,
  isPrivatePreview = false,
  onClosePreview,
}: MagazineViewerPageProps = {}) {
  const { slug = '' } = useParams<{ slug: string }>();
  const [searchParams] = useSearchParams();
  const { articles: publicArticles, getIssueBySlug } = useEditorialContent();
  const issue = previewIssue ?? getIssueBySlug(slug);

  const fullArticles = useMemo<Article[]>(() => {
    if (isPrivatePreview) return linkedArticles ?? [];
    if (!issue) return [];
    return publicArticles.filter((art) => art.issueSlug === issue.slug);
  }, [isPrivatePreview, linkedArticles, publicArticles, issue]);

  const flipBookRef = useRef<HTMLFlipBookHandle | null>(null);
  const touchStartX = useRef<number | null>(null);

  const [layout, setLayout] = useState(() =>
    computeViewportLayout(isPrivatePreview)
  );
  const [reducedMotion, setReducedMotion] = useState(false);
  const [flipError, setFlipError] = useState(false);
  const [manualSlideMode, setManualSlideMode] = useState(false);

  const initialPageIndex = useMemo(() => {
    if (!issue || !issue.published) return 0;
    const raw = Number(searchParams.get('page'));
    if (!Number.isFinite(raw) || raw < 1) return 0;
    return Math.min(issue.pages.length - 1, Math.floor(raw) - 1);
  }, [issue, searchParams]);

  const [currentIndex, setCurrentIndex] = useState(initialPageIndex);
  const [tocOpen, setTocOpen] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [readerOpen, setReaderOpen] = useState(false);
  const [readerFontSize, setReaderFontSize] =
    useState<ReaderFontSize>(readStoredFontSize);

  const changeReaderFontSize = (next: ReaderFontSize) => {
    setReaderFontSize(next);
    try {
      window.localStorage.setItem(READER_FONT_KEY, next);
    } catch {
      // Ignore storage access errors
    }
  };

  const useSlideMode = reducedMotion || flipError || manualSlideMode;

  useEffect(() => {
    setCurrentIndex(initialPageIndex);
  }, [initialPageIndex]);

  useEffect(() => {
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReducedMotion(media.matches);
    const handler = (event: MediaQueryListEvent) =>
      setReducedMotion(event.matches);
    media.addEventListener('change', handler);
    return () => media.removeEventListener('change', handler);
  }, []);

  useEffect(() => {
    const onResize = () => setLayout(computeViewportLayout(isPrivatePreview));
    onResize();
    window.addEventListener('resize', onResize);
    window.visualViewport?.addEventListener('resize', onResize);
    return () => {
      window.removeEventListener('resize', onResize);
      window.visualViewport?.removeEventListener('resize', onResize);
    };
  }, [isPrivatePreview]);

  const totalPages = issue?.pages.length ?? 0;
  const currentPageNumber = currentIndex + 1;
  const progressPercent =
    totalPages > 1 ? (currentPageNumber / totalPages) * 100 : 100;

  const goToPageNumber = useCallback(
    (pageNumber: number) => {
      if (totalPages === 0) return;
      const targetIndex = Math.max(0, Math.min(totalPages - 1, pageNumber - 1));
      setCurrentIndex(targetIndex);
      if (!useSlideMode && flipBookRef.current?.pageFlip()) {
        try {
          flipBookRef.current.pageFlip()?.turnToPage(targetIndex);
        } catch {
          setFlipError(true);
        }
      }
      setTocOpen(false);
    },
    [totalPages, useSlideMode]
  );

  const goPrev = useCallback(() => {
    if (currentIndex <= 0) return;
    if (!useSlideMode && flipBookRef.current?.pageFlip()) {
      try {
        flipBookRef.current.pageFlip()?.flipPrev();
        return;
      } catch {
        setFlipError(true);
      }
    }
    setCurrentIndex((prev) => Math.max(0, prev - 1));
  }, [currentIndex, useSlideMode]);

  const goNext = useCallback(() => {
    if (currentIndex >= totalPages - 1) return;
    if (!useSlideMode && flipBookRef.current?.pageFlip()) {
      try {
        flipBookRef.current.pageFlip()?.flipNext();
        return;
      } catch {
        setFlipError(true);
      }
    }
    setCurrentIndex((prev) => Math.min(totalPages - 1, prev + 1));
  }, [currentIndex, totalPages, useSlideMode]);

  // Keyboard arrows support
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (shareOpen || tocOpen) {
        if (event.key === 'Escape') {
          setShareOpen(false);
          setTocOpen(false);
        }
        return;
      }
      if (readerOpen && event.key === 'Escape') {
        setReaderOpen(false);
        return;
      }
      if (event.key === 'ArrowRight') {
        event.preventDefault();
        goNext();
      } else if (event.key === 'ArrowLeft') {
        event.preventDefault();
        goPrev();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [goNext, goPrev, shareOpen, tocOpen, readerOpen]);

  // Touch swipe handlers for sliding fallback viewer
  const handleTouchStart = (event: TouchEvent<HTMLDivElement>) => {
    touchStartX.current = event.changedTouches[0]?.clientX ?? null;
  };

  const handleTouchEnd = (event: TouchEvent<HTMLDivElement>) => {
    if (touchStartX.current === null) return;
    const endX = event.changedTouches[0]?.clientX ?? touchStartX.current;
    const delta = endX - touchStartX.current;
    touchStartX.current = null;
    if (Math.abs(delta) < 45) return;
    if (delta < 0) goNext();
    else goPrev();
  };

  // Protected gate for unpublished or unknown editions
  if (!issue || !issue.published) {
    return (
      <div className="min-h-screen bg-[#F7F5F0] text-[#0B0B0B] flex flex-col">
        <div className="w-full bg-[#0B0B0B] text-[#F7F5F0] px-4 py-1.5 text-center">
          <p className="text-[11px] tracking-[0.08em]">{MANDATORY_DISCLAIMER}</p>
        </div>

        <main className="flex-1 flex items-center justify-center px-4 py-16">
          <div className="max-w-lg w-full text-center space-y-6 bg-[#FFFFFF] border border-[#0B0B0B]/12 p-8 sm:p-12">
            <div className="w-12 h-12 mx-auto border border-[#967B4F]/50 flex items-center justify-center text-[#967B4F]">
              <Lock className="w-5 h-5" strokeWidth={1.5} />
            </div>

            <div className="space-y-2">
              <p className="text-[11px] uppercase tracking-[0.18em] text-[#967B4F]">
                Acesso Restrito
              </p>
              <h1 className="font-serif text-3xl sm:text-4xl font-medium text-[#0B0B0B]">
                Edição não disponível publicamente
              </h1>
            </div>

            <p className="text-sm sm:text-base leading-relaxed text-[#66645E]">
              {issue
                ? `A edição "${issue.number} — ${issue.title}" ainda não foi liberada para leitura pública ou encontra-se preservada apenas como registro conceitual.`
                : 'A edição solicitada não foi encontrada ou ainda não foi publicada.'}
            </p>

            <div className="flex flex-col sm:flex-row justify-center gap-3 pt-2">
              <Link
                to="/magazine/edition-001"
                className="inline-flex items-center justify-center min-h-[46px] px-6 bg-[#0B0B0B] text-[#F7F5F0] text-xs uppercase tracking-[0.14em] hover:bg-[#967B4F] transition-colors"
              >
                Abrir Edição 001
              </Link>
              <Link
                to="/archive"
                className="inline-flex items-center justify-center min-h-[46px] px-6 border border-[#0B0B0B] text-[#0B0B0B] text-xs uppercase tracking-[0.14em] hover:bg-[#EFECE5] transition-colors"
              >
                Voltar ao Arquivo
              </Link>
            </div>
          </div>
        </main>
      </div>
    );
  }

  const sliderFallback = (
    <div
      className="flex items-center justify-center w-full monarch-flip-container"
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
    >
      <div
        style={{
          width: layout.width,
          height: layout.height,
        }}
        className="shadow-2xl overflow-hidden bg-[#F7F5F0]"
      >
        <MagazinePageView
          page={issue.pages[currentIndex]}
          totalPages={totalPages}
          issueNumber={issue.number}
          onJumpToPage={goToPageNumber}
          isSpread={false}
        />
      </div>
    </div>
  );

  return (
    <div
      className={`${
        isPrivatePreview ? 'h-full' : 'min-h-screen h-[100dvh]'
      } flex flex-col bg-[#141311] text-[#F7F5F0] overflow-hidden`}
    >
      {/* Compact Viewer Header */}
      <header className="h-14 shrink-0 px-3 sm:px-6 flex items-center justify-between gap-2 bg-[#0B0B0B] border-b border-[#F7F5F0]/12">
        <div className="flex items-center gap-2 sm:gap-3 min-w-0">
          {isPrivatePreview && onClosePreview ? (
            <button
              type="button"
              onClick={onClosePreview}
              aria-label="Fechar prévia privada"
              className="inline-flex items-center gap-1.5 min-h-[40px] px-2 -ml-2 text-xs uppercase tracking-[0.12em] text-[#F7F5F0]/80 hover:text-[#967B4F] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" strokeWidth={1.5} />
              <span className="hidden sm:inline">Voltar</span>
            </button>
          ) : (
            <Link
              to="/current-issue"
              aria-label="Voltar para Edição Atual"
              className="inline-flex items-center gap-1.5 min-h-[40px] px-2 -ml-2 text-xs uppercase tracking-[0.12em] text-[#F7F5F0]/80 hover:text-[#967B4F] transition-colors whitespace-nowrap shrink-0"
            >
              <ArrowLeft className="w-4 h-4" strokeWidth={1.5} />
              <span className="hidden sm:inline">Voltar</span>
            </Link>
          )}
          <span className="h-4 w-px bg-[#F7F5F0]/20 hidden sm:block" />
          <div className="min-w-0">
            <span className="font-serif text-base sm:text-lg tracking-[0.16em] text-[#F7F5F0] block leading-none truncate">
              MONARCH
            </span>
            <span className="text-[11px] tracking-[0.1em] uppercase text-[#B89B6B] block leading-tight truncate">
              {isPrivatePreview ? `${issue.number} · Prévia Privada` : issue.number}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-1 sm:gap-2 shrink-0">
          {!reducedMotion && !flipError && (
            <button
              type="button"
              onClick={() => setManualSlideMode((prev) => !prev)}
              className="hidden md:inline-flex items-center min-h-[38px] px-3 text-xs uppercase tracking-[0.12em] text-[#F7F5F0]/80 hover:text-[#F7F5F0] border border-[#F7F5F0]/20 hover:border-[#F7F5F0]/45 transition-colors cursor-pointer whitespace-nowrap"
            >
              {manualSlideMode ? 'Modo Folhear' : 'Modo Deslize'}
            </button>
          )}
          <button
            type="button"
            onClick={() => setReaderOpen(true)}
            aria-label="Abrir modo de leitura com texto ampliado"
            className="inline-flex items-center gap-1.5 min-h-[40px] px-2.5 sm:px-3.5 border border-[#F7F5F0]/25 text-xs uppercase tracking-[0.1em] text-[#F7F5F0] hover:border-[#967B4F] hover:text-[#B89B6B] transition-colors cursor-pointer whitespace-nowrap"
          >
            <BookOpen className="w-4 h-4 shrink-0" strokeWidth={1.5} />
            <span>
              Ler<span className="hidden sm:inline">&nbsp;texto</span>
            </span>
          </button>
          <button
            type="button"
            onClick={() => setTocOpen(true)}
            aria-label="Abrir índice interativo"
            className="inline-flex items-center gap-1.5 min-h-[40px] px-2 sm:px-3.5 text-xs uppercase tracking-[0.12em] text-[#F7F5F0] hover:text-[#967B4F] transition-colors cursor-pointer whitespace-nowrap"
          >
            <List className="w-4 h-4" strokeWidth={1.5} />
            <span className="hidden sm:inline">Índice</span>
          </button>
          {!isPrivatePreview && (
            <button
              type="button"
              onClick={() => setShareOpen(true)}
              aria-label="Compartilhar edição"
              className="inline-flex items-center gap-1.5 min-h-[40px] px-2.5 sm:px-3.5 bg-[#967B4F] text-[#0B0B0B] text-xs font-semibold uppercase tracking-[0.12em] hover:bg-[#b09260] transition-colors cursor-pointer whitespace-nowrap"
            >
              <Share2 className="w-4 h-4" strokeWidth={1.5} />
              <span className="hidden sm:inline">Compartilhar</span>
            </button>
          )}
        </div>
      </header>

      {/* Main Flipbook Stage */}
      <main className="flex-1 min-h-0 flex flex-col items-center justify-center px-3 py-2 sm:py-4 overflow-hidden relative">
        {useSlideMode ? (
          sliderFallback
        ) : (
          <FlipBookErrorBoundary
            onErrorFallback={() => setFlipError(true)}
            fallback={sliderFallback}
          >
            <div className="flex items-center justify-center w-full monarch-flip-container">
              <HTMLFlipBook
                key={`${layout.isDesktopSpread ? 'spread' : 'single'}-${layout.width}`}
                ref={flipBookRef}
                width={layout.width}
                height={layout.height}
                size="fixed"
                minWidth={220}
                maxWidth={480}
                minHeight={294}
                maxHeight={640}
                drawShadow
                maxShadowOpacity={0.45}
                flippingTime={650}
                showCover
                usePortrait={!layout.isDesktopSpread}
                startPage={currentIndex}
                mobileScrollSupport
                swipeDistance={30}
                clickEventForward
                useMouseEvents
                onFlip={(event) => {
                  const next = Number(event.data);
                  if (Number.isFinite(next)) {
                    setCurrentIndex(next);
                  }
                }}
                className="shadow-2xl"
              >
                {issue.pages.map((page) => (
                  <MagazinePageView
                    key={page.pageNumber}
                    page={page}
                    totalPages={totalPages}
                    issueNumber={issue.number}
                    onJumpToPage={goToPageNumber}
                    isSpread={layout.isDesktopSpread}
                  />
                ))}
              </HTMLFlipBook>
            </div>
          </FlipBookErrorBoundary>
        )}

        {/* Discreet helper notice below the page on desktop */}
        <p className="hidden sm:block text-xs tracking-[0.06em] text-[#F7F5F0]/70 mt-3">
          {useSlideMode
            ? 'Deslize, toque em "Ler texto" ou use as setas do teclado para navegar'
            : 'Clique nas bordas, deslize, toque em "Ler texto" ou use as setas do teclado'}
        </p>
      </main>

      {/* Bottom Accessible Navigation Bar */}
      <footer className="shrink-0 bg-[#0B0B0B] border-t border-[#F7F5F0]/12 px-3 sm:px-6 pt-2 pb-2.5">
        {/* Progress Bar */}
        <div
          className="w-full h-[2px] bg-[#F7F5F0]/15 mb-2.5 overflow-hidden"
          role="progressbar"
          aria-valuenow={currentPageNumber}
          aria-valuemin={1}
          aria-valuemax={totalPages}
          aria-label="Progresso de leitura da revista"
        >
          <div
            className="h-full bg-[#967B4F] transition-transform duration-300 ease-out origin-left"
            style={{ transform: `scaleX(${progressPercent / 100})` }}
          />
        </div>

        <div className="max-w-[1040px] mx-auto flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={goPrev}
            disabled={currentIndex <= 0}
            className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-3.5 sm:px-5 border border-[#F7F5F0]/25 text-xs uppercase tracking-[0.12em] text-[#F7F5F0] hover:border-[#967B4F] hover:text-[#967B4F] disabled:opacity-35 disabled:hover:border-[#F7F5F0]/25 disabled:hover:text-[#F7F5F0] transition-colors cursor-pointer disabled:cursor-not-allowed whitespace-nowrap"
          >
            <ChevronLeft className="w-4 h-4" strokeWidth={1.5} />
            Anterior
          </button>

          <div className="text-center">
            <p
              className="text-xs sm:text-sm font-medium tracking-[0.16em] text-[#F7F5F0] tabular-nums"
              aria-live="polite"
            >
              {String(currentPageNumber).padStart(2, '0')} /{' '}
              {String(totalPages).padStart(2, '0')}
            </p>
            <p className="hidden sm:block text-[11px] tracking-[0.05em] text-[#F7F5F0]/55 truncate max-w-[380px]">
              {MANDATORY_DISCLAIMER}
            </p>
          </div>

          <button
            type="button"
            onClick={goNext}
            disabled={currentIndex >= totalPages - 1}
            className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-3.5 sm:px-5 border border-[#F7F5F0]/25 text-xs uppercase tracking-[0.12em] text-[#F7F5F0] hover:border-[#967B4F] hover:text-[#967B4F] disabled:opacity-35 disabled:hover:border-[#F7F5F0]/25 disabled:hover:text-[#F7F5F0] transition-colors cursor-pointer disabled:cursor-not-allowed whitespace-nowrap"
          >
            Próxima
            <ChevronRight className="w-4 h-4" strokeWidth={1.5} />
          </button>
        </div>
      </footer>

      {/* Interactive TOC Slide-over Sheet */}
      {tocOpen && (
        <div
          className="fixed inset-0 z-50"
          role="dialog"
          aria-modal="true"
          aria-label="Índice interativo da edição"
        >
          <div
            className="fixed inset-0 bg-[#0B0B0B]/65"
            onClick={() => setTocOpen(false)}
          />
          <aside className="fixed inset-y-0 right-0 w-[min(360px,92vw)] bg-[#F7F5F0] text-[#0B0B0B] flex flex-col shadow-2xl border-l border-[#0B0B0B]/15">
            <div className="flex items-center justify-between px-5 h-16 border-b border-[#0B0B0B]/12">
              <div>
                <p className="text-xs uppercase tracking-[0.14em] text-[#967B4F]">
                  {issue.number}
                </p>
                <h2 className="font-serif text-2xl font-medium leading-none">
                  Índice Interativo
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setTocOpen(false)}
                aria-label="Fechar índice"
                className="inline-flex items-center justify-center w-10 h-10 -mr-2 text-[#0B0B0B] hover:text-[#967B4F] cursor-pointer"
              >
                <X className="w-5 h-5" strokeWidth={1.5} />
              </button>
            </div>

            <nav className="flex-1 overflow-y-auto px-5 py-4">
              <ul className="divide-y divide-[#0B0B0B]/10">
                <li>
                  <button
                    type="button"
                    onClick={() => goToPageNumber(1)}
                    className={`w-full text-left flex items-baseline gap-3.5 py-3.5 transition-colors cursor-pointer ${
                      currentPageNumber === 1
                        ? 'text-[#967B4F]'
                        : 'hover:text-[#967B4F]'
                    }`}
                  >
                    <span className="font-serif text-lg tabular-nums w-6 shrink-0 text-[#967B4F]">
                      01
                    </span>
                    <div>
                      <p className="text-xs uppercase tracking-[0.12em] text-[#66645E]">
                        Capa
                      </p>
                      <p className="font-serif text-xl font-medium leading-tight">
                        {issue.title}
                      </p>
                    </div>
                  </button>
                </li>
                {issue.toc.map((entry) => {
                  const active = currentPageNumber === entry.pageNumber;
                  return (
                    <li key={entry.pageNumber}>
                      <button
                        type="button"
                        onClick={() => goToPageNumber(entry.pageNumber)}
                        className={`w-full text-left flex items-baseline gap-3.5 py-3.5 transition-colors cursor-pointer ${
                          active ? 'text-[#967B4F]' : 'hover:text-[#967B4F]'
                        }`}
                      >
                        <span className="font-serif text-lg tabular-nums w-6 shrink-0 text-[#967B4F]">
                          {String(entry.pageNumber).padStart(2, '0')}
                        </span>
                        <div className="min-w-0">
                          <p className="text-xs uppercase tracking-[0.12em] text-[#66645E]">
                            {entry.section}
                          </p>
                          <p className="font-serif text-xl font-medium leading-tight">
                            {entry.title}
                          </p>
                          <p className="text-[13px] text-[#595751] mt-0.5">
                            {entry.subtitle}
                          </p>
                        </div>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </nav>

            <div className="px-5 py-3.5 bg-[#EFECE5] border-t border-[#0B0B0B]/10">
              <p className="text-xs text-[#595751] leading-snug">
                {MANDATORY_DISCLAIMER}
              </p>
            </div>
          </aside>
        </div>
      )}

      {/* High-legibility Continuous Reading Mode Modal (A+) */}
      {readerOpen && (fullArticles.length > 0 || issue.pages.length > 0) && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-label="Modo de leitura contínua"
        >
          <div
            className="fixed inset-0 bg-[#0B0B0B]/80 backdrop-blur-[2px]"
            onClick={() => setReaderOpen(false)}
          />
          <div className="relative z-10 w-full max-w-2xl h-[92dvh] sm:h-auto sm:max-h-[92dvh] bg-[#F7F5F0] text-[#0B0B0B] border border-[#0B0B0B]/20 shadow-2xl flex flex-col overflow-hidden">
            {/* Modal Top Bar */}
            <div className="flex items-center justify-between gap-2 px-4 sm:px-6 h-14 border-b border-[#0B0B0B]/12 shrink-0 bg-[#FFFFFF]">
              <div className="min-w-0">
                <p className="text-xs uppercase tracking-[0.14em] text-[#967B4F] truncate">
                  {issue.number}
                  {fullArticles.length > 0 && (
                    <span className="hidden sm:inline"> · Matéria completa</span>
                  )}
                </p>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <div
                  className="inline-flex items-center border border-[#0B0B0B]/15"
                  role="group"
                  aria-label="Tamanho da letra"
                >
                  {(['normal', 'medium', 'large'] as ReaderFontSize[]).map(
                    (size) => {
                      const label =
                        size === 'normal'
                          ? 'A'
                          : size === 'medium'
                            ? 'A+'
                            : 'A++';
                      const active = readerFontSize === size;
                      return (
                        <button
                          key={size}
                          type="button"
                          onClick={() => changeReaderFontSize(size)}
                          aria-pressed={active}
                          aria-label={`Texto ${
                            size === 'normal'
                              ? 'normal'
                              : size === 'medium'
                                ? 'médio'
                                : 'grande'
                          }`}
                          className={`min-h-[34px] px-2.5 text-xs font-medium cursor-pointer transition-colors ${
                            active
                              ? 'bg-[#0B0B0B] text-[#F7F5F0]'
                              : 'text-[#595751] hover:bg-[#EFECE5]'
                          }`}
                        >
                          {label}
                        </button>
                      );
                    }
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => setReaderOpen(false)}
                  aria-label="Fechar modo de leitura"
                  className="inline-flex items-center justify-center w-9 h-9 text-[#0B0B0B] hover:text-[#967B4F] cursor-pointer"
                >
                  <X className="w-5 h-5" strokeWidth={1.5} />
                </button>
              </div>
            </div>

            {/* Scrollable Continuous Edition Content (no pagination bar) */}
            <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain touch-pan-y px-5 sm:px-8 pt-6 pb-12 sm:py-8 divide-y divide-[#967B4F]/25">
              {fullArticles.length > 0 ? (
                fullArticles.map((art) => (
                  <article
                    key={art.slug}
                    className="py-7 first:pt-0 last:pb-4 space-y-6"
                  >
                    <header className="space-y-2 pb-4 border-b border-[#0B0B0B]/12">
                      <p className="text-xs uppercase tracking-[0.16em] text-[#967B4F]">
                        {art.categoryLabel}
                        {art.readTime ? ` · ${art.readTime}` : ''}
                      </p>
                      <h2 className="font-serif text-3xl sm:text-4xl font-bold tracking-[-0.015em] leading-[1.1] text-[#0B0B0B]">
                        {art.title}
                      </h2>
                      {art.subtitle && (
                        <p className="text-base text-[#595751] leading-relaxed">
                          {art.subtitle}
                        </p>
                      )}
                      {(art.author || art.date) && (
                        <p className="text-xs uppercase tracking-[0.14em] text-[#0B0B0B]/75 pt-1">
                          {[art.author, art.date].filter(Boolean).join(' · ')}
                        </p>
                      )}
                    </header>

                    {art.image && (
                      <figure className="space-y-2">
                        <EditorialImage
                          src={art.image}
                          alt={art.imageAlt || art.title}
                          fit="contain"
                          className="w-full"
                          imgClassName="max-h-[60dvh]"
                          loading="eager"
                        />
                        {art.imageCaption && (
                          <figcaption className="font-serif italic text-sm text-[#595751] text-center">
                            {art.imageCaption}
                          </figcaption>
                        )}
                      </figure>
                    )}

                    <div
                      className={`space-y-5 text-[#0B0B0B]/92 ${READER_FONT_CLASSES[readerFontSize]}`}
                    >
                      {art.paragraphs.map((paragraph, idx) => (
                        <p key={idx}>
                          <RichTextInline text={paragraph} />
                        </p>
                      ))}
                    </div>

                    {art.credits && art.credits.length > 0 && (
                      <dl className="divide-y divide-[#0B0B0B]/12 border-t border-[#0B0B0B]/12 pt-4">
                        {art.credits.map((credit, idx) => (
                          <div
                            key={`${credit.role}-${idx}`}
                            className="flex items-baseline justify-between gap-4 py-2 text-sm"
                          >
                            <dt className="uppercase tracking-[0.1em] text-[#595751]">
                              {credit.role}
                            </dt>
                            <dd className="text-[#0B0B0B] font-medium text-right">
                              {credit.name}
                            </dd>
                          </div>
                        ))}
                      </dl>
                    )}
                  </article>
                ))
              ) : (
                <>
                  {isPrivatePreview && (
                    <p className="pb-5 text-xs text-[#595751] leading-relaxed">
                      Para mostrar o texto completo do site aqui, associe a
                      matéria a esta edição em{' '}
                      <strong>Edições → Editar → Associar Matérias</strong>.
                    </p>
                  )}
                  {issue.pages.map((pageItem) => (
                <section
                  key={pageItem.pageNumber}
                  className="py-7 first:pt-0 last:pb-4 space-y-6"
                >
                  <header className="space-y-2 pb-4 border-b border-[#0B0B0B]/12">
                    <p className="text-xs uppercase tracking-[0.16em] text-[#967B4F]">
                      {pageItem.kicker}
                      {totalPages > 1
                        ? ` · Página ${String(pageItem.pageNumber).padStart(2, '0')} de ${String(totalPages).padStart(2, '0')}`
                        : ''}
                    </p>
                    <h2 className="font-serif text-3xl sm:text-4xl font-bold tracking-[-0.015em] leading-[1.1] text-[#0B0B0B]">
                      {pageItem.title}
                    </h2>
                    {pageItem.subtitle && (
                      <p className="text-base text-[#595751] leading-relaxed">
                        {pageItem.subtitle}
                      </p>
                    )}
                    {pageItem.byline && (
                      <p className="text-xs uppercase tracking-[0.14em] text-[#0B0B0B]/75 pt-1">
                        {pageItem.byline}
                      </p>
                    )}
                  </header>

                  {pageItem.image && (
                    <figure className="space-y-2">
                      <EditorialImage
                        src={pageItem.image}
                        alt={pageItem.imageAlt ?? pageItem.title}
                        fit="contain"
                        className="w-full"
                        imgClassName="max-h-[60dvh]"
                        loading="eager"
                      />
                      {pageItem.imageCaption && (
                        <figcaption className="font-serif italic text-sm text-[#595751] text-center">
                          {pageItem.imageCaption}
                        </figcaption>
                      )}
                    </figure>
                  )}

                  {pageItem.body && pageItem.body.length > 0 && (
                    <div
                      className={`space-y-5 text-[#0B0B0B]/92 ${READER_FONT_CLASSES[readerFontSize]}`}
                    >
                      {pageItem.body.map((paragraph, idx) => (
                        <p key={idx}>
                          <RichTextInline text={paragraph} />
                        </p>
                      ))}
                    </div>
                  )}

                  {pageItem.interviewQA && pageItem.interviewQA.length > 0 && (
                    <div className="space-y-5">
                      {pageItem.interviewQA.map((qa, idx) => (
                        <div
                          key={idx}
                          className="pb-4 border-b border-[#0B0B0B]/10 last:border-b-0 space-y-1.5"
                        >
                          <p className="font-serif text-xl sm:text-2xl font-semibold text-[#0B0B0B] leading-snug">
                            {qa.question}
                          </p>
                          <p
                            className={`text-[#4E4C47] ${READER_FONT_CLASSES[readerFontSize]}`}
                          >
                            {qa.answer}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}

                  {pageItem.tocItems && pageItem.tocItems.length > 0 && (
                    <ul className="divide-y divide-[#0B0B0B]/12">
                      {pageItem.tocItems.map((item) => (
                        <li key={item.pageNumber}>
                          <button
                            type="button"
                            onClick={() => {
                              goToPageNumber(item.pageNumber);
                              setReaderOpen(false);
                            }}
                            className="w-full text-left flex items-baseline gap-4 py-3.5 hover:bg-[#EFECE5]/75 px-2 -mx-2 transition-colors cursor-pointer"
                          >
                            <span className="font-serif text-xl text-[#967B4F] tabular-nums shrink-0 w-7">
                              {String(item.pageNumber).padStart(2, '0')}
                            </span>
                            <div>
                              <p className="text-xs uppercase tracking-[0.14em] text-[#595751]">
                                {item.section}
                              </p>
                              <p className="font-serif text-xl sm:text-2xl font-medium text-[#0B0B0B] leading-snug">
                                {item.title}
                              </p>
                            </div>
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}

                  {pageItem.quote && (
                    <blockquote className="py-5 border-y border-[#967B4F]/45 text-center space-y-2">
                      <p className="font-serif text-2xl sm:text-3xl italic leading-snug text-[#0B0B0B]">
                        {pageItem.quote}
                      </p>
                      {pageItem.quoteAuthor && (
                        <cite className="block not-italic text-xs uppercase tracking-[0.14em] text-[#595751]">
                          {pageItem.quoteAuthor}
                        </cite>
                      )}
                    </blockquote>
                  )}

                  {pageItem.highlights && pageItem.highlights.length > 0 && (
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-4 border-t border-[#0B0B0B]/12">
                      {pageItem.highlights.map((h) => (
                        <div key={h.label} className="bg-[#EFECE5] p-3.5">
                          <p className="text-xs uppercase tracking-[0.12em] text-[#967B4F]">
                            {h.label}
                          </p>
                          <p className="text-sm text-[#0B0B0B] leading-snug mt-1">
                            {h.value}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}

                  {pageItem.colophon && pageItem.colophon.length > 0 && (
                    <dl className="divide-y divide-[#0B0B0B]/12 border-y border-[#0B0B0B]/12">
                      {pageItem.colophon.map((entry) => (
                        <div
                          key={entry.role}
                          className="flex items-baseline justify-between gap-4 py-2.5 text-sm"
                        >
                          <dt className="uppercase tracking-[0.1em] text-[#595751]">
                            {entry.role}
                          </dt>
                          <dd className="text-[#0B0B0B] font-medium text-right">
                            {entry.name}
                          </dd>
                        </div>
                      ))}
                    </dl>
                  )}
                  </section>
                ))}
                </>
              )}

              <p className="text-xs text-[#595751] pt-6 text-center">
                {MANDATORY_DISCLAIMER}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Share Modal */}
      <ShareModal
        open={shareOpen}
        onClose={() => setShareOpen(false)}
        issue={issue}
        currentPage={currentPageNumber}
      />
    </div>
  );
}
