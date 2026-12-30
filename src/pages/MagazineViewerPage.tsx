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
  ChevronLeft,
  ChevronRight,
  List,
  Lock,
  Share2,
  X,
} from 'lucide-react';
import { MANDATORY_DISCLAIMER } from '../data/editorialData';
import type { MagazineIssue } from '../types/editorial';
import { useEditorialContent } from '../context/EditorialContentContext';
import { MagazinePageView } from '../components/magazine/MagazinePageView';
import { ShareModal } from '../components/magazine/ShareModal';
import { FlipBookErrorBoundary } from '../components/magazine/FlipBookErrorBoundary';

interface MagazineViewerPageProps {
  previewIssue?: MagazineIssue;
  isPrivatePreview?: boolean;
  onClosePreview?: () => void;
}

function computeViewportLayout() {
  if (typeof window === 'undefined') {
    return { width: 340, height: 453, isDesktopSpread: false };
  }
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const isDesktopSpread = vw >= 920;

  // Reserve vertical space for top bar (56px) + bottom control bar (74px) + padding
  const maxAvailableHeight = Math.max(360, vh - 156);

  if (isDesktopSpread) {
    // 2 side-by-side 3:4 pages
    const maxPageWidth = Math.floor((Math.min(vw - 88, 1020)) / 2);
    const widthFromHeight = Math.floor(maxAvailableHeight * 0.75);
    const pageWidth = Math.max(280, Math.min(440, maxPageWidth, widthFromHeight));
    return {
      width: pageWidth,
      height: Math.round(pageWidth * (4 / 3)),
      isDesktopSpread: true,
    };
  }

  // Mobile / portrait tablet: 1 page at a time, centered 3:4 vertical priority
  const maxPageWidth = Math.min(vw - 28, 430);
  const widthFromHeight = Math.floor(maxAvailableHeight * 0.75);
  const pageWidth = Math.max(250, Math.min(maxPageWidth, widthFromHeight));
  return {
    width: pageWidth,
    height: Math.round(pageWidth * (4 / 3)),
    isDesktopSpread: false,
  };
}

export function MagazineViewerPage({
  previewIssue,
  isPrivatePreview = false,
  onClosePreview,
}: MagazineViewerPageProps = {}) {
  const { slug = '' } = useParams<{ slug: string }>();
  const [searchParams] = useSearchParams();
  const { getIssueBySlug } = useEditorialContent();
  const issue = previewIssue ?? getIssueBySlug(slug);

  const flipBookRef = useRef<HTMLFlipBookHandle | null>(null);
  const touchStartX = useRef<number | null>(null);

  const [layout, setLayout] = useState(computeViewportLayout);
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
    const onResize = () => setLayout(computeViewportLayout());
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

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
  }, [goNext, goPrev, shareOpen, tocOpen]);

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
          onJumpToPage={goToPageNumber}
          isSpread={false}
        />
      </div>
    </div>
  );

  return (
    <div className="min-h-screen h-[100dvh] flex flex-col bg-[#141311] text-[#F7F5F0] overflow-hidden">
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
            <span className="text-[10px] tracking-[0.12em] uppercase text-[#967B4F] block leading-tight truncate">
              {issue.number} · {isPrivatePreview ? 'Prévia Privada' : 'Fictício'}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-1 sm:gap-2 shrink-0">
          {!reducedMotion && !flipError && (
            <button
              type="button"
              onClick={() => setManualSlideMode((prev) => !prev)}
              className="hidden md:inline-flex items-center min-h-[38px] px-3 text-[11px] uppercase tracking-[0.12em] text-[#F7F5F0]/75 hover:text-[#F7F5F0] border border-[#F7F5F0]/20 hover:border-[#F7F5F0]/45 transition-colors cursor-pointer whitespace-nowrap"
            >
              {manualSlideMode ? 'Modo Folhear' : 'Modo Deslize'}
            </button>
          )}
          <button
            type="button"
            onClick={() => setTocOpen(true)}
            aria-label="Abrir índice interativo"
            className="inline-flex items-center gap-1.5 min-h-[40px] px-2.5 sm:px-3.5 text-xs uppercase tracking-[0.12em] text-[#F7F5F0] hover:text-[#967B4F] transition-colors cursor-pointer whitespace-nowrap"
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
      <main className="flex-1 flex flex-col items-center justify-center px-3 py-3 sm:py-5 overflow-hidden relative">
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
                minWidth={240}
                maxWidth={480}
                minHeight={320}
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
                    onJumpToPage={goToPageNumber}
                    isSpread={layout.isDesktopSpread}
                  />
                ))}
              </HTMLFlipBook>
            </div>
          </FlipBookErrorBoundary>
        )}

        {/* Discreet helper notice below the page on desktop */}
        <p className="hidden sm:block text-[10px] tracking-[0.1em] text-[#F7F5F0]/45 mt-3">
          {useSlideMode
            ? 'Deslize ou use as setas do teclado para navegar'
            : 'Clique nas bordas, deslize ou use as setas do teclado para folhear'}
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
            <p className="hidden sm:block text-[10px] tracking-[0.08em] text-[#F7F5F0]/55 truncate max-w-[340px]">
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
                <p className="text-[10px] uppercase tracking-[0.16em] text-[#967B4F]">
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
                      <p className="text-[10px] uppercase tracking-[0.14em] text-[#66645E]">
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
                          <p className="text-[10px] uppercase tracking-[0.14em] text-[#66645E]">
                            {entry.section}
                          </p>
                          <p className="font-serif text-xl font-medium leading-tight">
                            {entry.title}
                          </p>
                          <p className="text-xs text-[#66645E] mt-0.5">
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
              <p className="text-[11px] text-[#66645E] leading-snug">
                {MANDATORY_DISCLAIMER}
              </p>
            </div>
          </aside>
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
