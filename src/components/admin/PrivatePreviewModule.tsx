import { useEffect, useMemo, useState } from 'react';
import { Eye, X } from 'lucide-react';
import type { CmsArticle, CmsEdition } from '../../types/admin';
import type { Article, MagazineIssue } from '../../types/editorial';
import { EDITION_STATUS_LABELS } from '../../types/admin';
import {
  listEditionPages,
  mapCmsArticleToPublicArticle,
  mapCmsEditionToMagazineIssue,
} from '../../lib/cmsService';
import { MagazineViewerPage } from '../../pages/MagazineViewerPage';

interface PrivatePreviewModuleProps {
  editions: CmsEdition[];
  articles?: CmsArticle[];
  selectedEditionId: string;
  onSelectEdition: (id: string) => void;
}

export function PrivatePreviewModule({
  editions,
  articles = [],
  selectedEditionId,
  onSelectEdition,
}: PrivatePreviewModuleProps) {
  const activeEdition =
    editions.find((ed) => ed.id === selectedEditionId) ?? editions[0];

  const [previewIssue, setPreviewIssue] = useState<MagazineIssue | null>(null);
  const [loading, setLoading] = useState(false);
  const [fullscreenOpen, setFullscreenOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const linkedArticles = useMemo<Article[]>(() => {
    if (!activeEdition) return [];
    const slugMap = { [activeEdition.id]: activeEdition.slug };
    return articles
      .filter(
        (art) =>
          art.editionId === activeEdition.id ||
          activeEdition.articleIds.includes(art.id)
      )
      .map((art) => mapCmsArticleToPublicArticle(art, slugMap));
  }, [activeEdition, articles]);

  useEffect(() => {
    if (!activeEdition) {
      setPreviewIssue(null);
      return;
    }
    let mounted = true;
    setLoading(true);
    setError(null);
    void listEditionPages(activeEdition.id)
      .then((pages) => {
        if (!mounted) return;
        const mapped = mapCmsEditionToMagazineIssue(activeEdition, pages);
        setPreviewIssue({ ...mapped, published: true });
      })
      .catch((err) => {
        if (!mounted) return;
        setError(
          err instanceof Error
            ? err.message
            : 'Não foi possível carregar as páginas para prévia.'
        );
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });

    return () => {
      mounted = false;
    };
  }, [activeEdition?.id]);

  return (
    <div className="space-y-6">
      <header className="space-y-1 pb-5 border-b border-[#0B0B0B]/12">
        <p className="text-[11px] uppercase tracking-[0.18em] text-[#967B4F]">
          Prévia Privada
        </p>
        <h1 className="font-serif text-3xl sm:text-4xl font-medium text-[#0B0B0B]">
          Preview Edition
        </h1>
        <p className="text-sm text-[#66645E]">
          Reutiliza o visualizador interativo Page Flip em modo privado para
          revisar edições antes do lançamento público.
        </p>
      </header>

      <div className="bg-[#FFFFFF] border border-[#0B0B0B]/12 p-5 sm:p-6 space-y-5">
        <label className="space-y-1.5 block">
          <span className="text-[11px] uppercase tracking-[0.12em] text-[#66645E]">
            Selecionar edição para revisar
          </span>
          <select
            value={activeEdition?.id ?? ''}
            onChange={(e) => onSelectEdition(e.target.value)}
            className="w-full min-h-[44px] px-3 bg-[#F7F5F0] border border-[#0B0B0B]/20 text-sm focus:border-[#967B4F] focus:outline-none"
          >
            {editions.length === 0 ? (
              <option value="">Nenhuma edição cadastrada</option>
            ) : (
              editions.map((ed) => (
                <option key={ed.id} value={ed.id}>
                  {ed.number} — {ed.title} ({EDITION_STATUS_LABELS[ed.status]})
                </option>
              ))
            )}
          </select>
        </label>

        {error && (
          <p className="text-xs text-[#7A3528] bg-[#EFECE5] p-3 border border-[#7A3528]/30">
            {error}
          </p>
        )}

        {activeEdition && (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-3 border-t border-[#0B0B0B]/10">
            <div className="space-y-1">
              <p className="font-serif text-2xl text-[#0B0B0B]">
                {activeEdition.number} — {activeEdition.title}
              </p>
              <p className="text-xs text-[#66645E] tabular-nums">
                Status: {EDITION_STATUS_LABELS[activeEdition.status]} ·{' '}
                {loading
                  ? 'Carregando páginas...'
                  : `${previewIssue?.pages.length ?? 0} páginas · ${linkedArticles.length} matéria(s) completa(s) no modo Ler`}
              </p>
            </div>

            <button
              type="button"
              disabled={loading || !previewIssue || previewIssue.pages.length === 0}
              onClick={() => setFullscreenOpen(true)}
              className="inline-flex items-center justify-center gap-2 min-h-[46px] px-6 bg-[#0B0B0B] text-[#F7F5F0] text-xs uppercase tracking-[0.14em] hover:bg-[#967B4F] disabled:opacity-45 cursor-pointer whitespace-nowrap"
            >
              <Eye className="w-4 h-4" strokeWidth={1.5} />
              Abrir Prévia Privada
            </button>
          </div>
        )}

        {!loading && activeEdition && (previewIssue?.pages.length ?? 0) === 0 && (
          <p className="text-xs text-[#66645E] bg-[#EFECE5] p-4">
            Adicione ao menos uma página no módulo <strong>Page Manager</strong>{' '}
            para visualizar o efeito de folhear.
          </p>
        )}
      </div>

      {/* Full-screen Private Preview Overlay reusing the exact public FlipBook Viewer */}
      {fullscreenOpen && previewIssue && (
        <div className="fixed inset-0 z-[80] bg-[#0B0B0B] flex flex-col">
          <div className="h-10 shrink-0 px-4 bg-[#967B4F] text-[#0B0B0B] flex items-center justify-between text-[11px] font-semibold uppercase tracking-[0.14em]">
            <span>Modo Prévia Privada — Não Visível ao Público</span>
            <button
              type="button"
              onClick={() => setFullscreenOpen(false)}
              className="inline-flex items-center gap-1 hover:underline cursor-pointer"
            >
              Fechar
              <X className="w-4 h-4" strokeWidth={1.75} />
            </button>
          </div>
          <div className="flex-1 min-h-0 overflow-hidden">
            <MagazineViewerPage
              previewIssue={previewIssue}
              linkedArticles={linkedArticles}
              isPrivatePreview
              onClosePreview={() => setFullscreenOpen(false)}
            />
          </div>
        </div>
      )}
    </div>
  );
}
