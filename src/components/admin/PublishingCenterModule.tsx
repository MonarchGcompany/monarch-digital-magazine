import { useEffect, useState } from 'react';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Copy,
  History,
  RefreshCw,
} from 'lucide-react';
import {
  EDITION_STATUS_LABELS,
  type CmsEdition,
  type CmsPage,
  type PublicationHistoryEntry,
} from '../../types/admin';
import { MANDATORY_DISCLAIMER } from '../../types/editorial';
import {
  listEditionPages,
  listPublicationHistory,
  transitionEditionStatus,
} from '../../lib/cmsService';
import { isSafeMediaUrl, isValidSlug } from '../../lib/urlSafety';

interface PublishingCenterModuleProps {
  editions: CmsEdition[];
  selectedEditionId: string;
  onSelectEdition: (id: string) => void;
  actor: { uid: string; email: string };
  onReload: () => Promise<void>;
}

interface CheckResult {
  id: string;
  label: string;
  passed: boolean;
  detail: string;
}

function testImageLoads(url: string): Promise<boolean> {
  return new Promise((resolve) => {
    if (!url || !isSafeMediaUrl(url)) {
      resolve(false);
      return;
    }
    const img = new Image();
    img.referrerPolicy = 'no-referrer';
    const timer = window.setTimeout(() => resolve(false), 4500);
    img.onload = () => {
      window.clearTimeout(timer);
      resolve(true);
    };
    img.onerror = () => {
      window.clearTimeout(timer);
      resolve(false);
    };
    img.src = url;
  });
}

export function PublishingCenterModule({
  editions,
  selectedEditionId,
  onSelectEdition,
  actor,
  onReload,
}: PublishingCenterModuleProps) {
  const activeEdition =
    editions.find((ed) => ed.id === selectedEditionId) ?? editions[0];

  const [pages, setPages] = useState<CmsPage[]>([]);
  const [checks, setChecks] = useState<CheckResult[]>([]);
  const [checking, setChecking] = useState(false);
  const [history, setHistory] = useState<PublicationHistoryEntry[]>([]);
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [copiedBio, setCopiedBio] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const runChecklist = async (edition: CmsEdition) => {
    setChecking(true);
    try {
      const editionPages = await listEditionPages(edition.id);
      setPages(editionPages);

      const hasCover =
        editionPages.some((p) => p.type === 'CAPA') || Boolean(edition.coverImage);
      const hasBackCover = editionPages.some((p) => p.type === 'CONTRACAPA');
      const hasMinPages = editionPages.length >= 2;
      const hasTexts = editionPages.some((p) => p.body.length > 0);
      const hasHeadlines =
        Boolean(edition.title.trim()) &&
        editionPages.every((p) => p.title.trim().length > 0);
      const hasIndex = editionPages.some((p) => p.type === 'ÍNDICE');
      const slugDuplicates = editions.filter(
        (e) => e.id !== edition.id && e.slug === edition.slug
      ).length;
      const slugValid = isValidSlug(edition.slug) && slugDuplicates === 0;

      const hasDisclaimer =
        edition.hasMandatoryDisclaimer &&
        editionPages.some(
          (p) =>
            p.type === 'CONTRACAPA' &&
            p.body.join(' ').includes(MANDATORY_DISCLAIMER)
        );

      // Verify actual image loading
      const urlsToCheck = Array.from(
        new Set(
          [
            edition.coverImage,
            ...editionPages.map((p) => p.image),
          ].filter(Boolean)
        )
      );

      let imagesLoaded = true;
      let brokenCount = 0;
      if (urlsToCheck.length > 0) {
        const results = await Promise.all(urlsToCheck.map(testImageLoads));
        brokenCount = results.filter((ok) => !ok).length;
        imagesLoaded = brokenCount === 0;
      } else {
        imagesLoaded = false;
      }

      setChecks([
        {
          id: 'cover',
          label: 'Capa definida',
          passed: hasCover,
          detail: hasCover
            ? 'Página CAPA ou imagem principal configurada.'
            : 'Adicione uma página CAPA ou defina a imagem no Cover Studio.',
        },
        {
          id: 'backcover',
          label: 'Contracapa definida',
          passed: hasBackCover,
          detail: hasBackCover
            ? 'Página CONTRACAPA presente.'
            : 'Adicione uma página do tipo CONTRACAPA no Page Manager.',
        },
        {
          id: 'pages',
          label: 'Páginas cadastradas',
          passed: hasMinPages,
          detail: `${editionPages.length} página(s) cadastrada(s).`,
        },
        {
          id: 'texts',
          label: 'Textos preenchidos',
          passed: hasTexts,
          detail: hasTexts
            ? 'Há conteúdo textual estruturado na edição.'
            : 'Preencha parágrafos em ao menos uma página editorial.',
        },
        {
          id: 'headlines',
          label: 'Manchetes válidas',
          passed: hasHeadlines,
          detail: hasHeadlines
            ? 'Título da edição e todas as páginas possuem manchete.'
            : 'Revise páginas sem título preenchido.',
        },
        {
          id: 'images',
          label: 'Carregamento real de imagens',
          passed: imagesLoaded,
          detail:
            urlsToCheck.length === 0
              ? 'Nenhuma imagem cadastrada nesta edição.'
              : brokenCount === 0
                ? `Todas as ${urlsToCheck.length} imagem(ns) carregaram corretamente.`
                : `${brokenCount} imagem(ns) falhou ao carregar.`,
        },
        {
          id: 'index',
          label: 'Índice interativo presente',
          passed: hasIndex,
          detail: hasIndex
            ? 'Página ÍNDICE encontrada.'
            : 'Inclua uma página do tipo ÍNDICE para navegação direta.',
        },
        {
          id: 'slug',
          label: 'Slug único e válido',
          passed: slugValid,
          detail: slugValid
            ? `Endereço /magazine/${edition.slug} disponível.`
            : 'Ajuste o slug da edição para formato válido e único.',
        },
        {
          id: 'disclaimer',
          label: 'Aviso obrigatório RPG',
          passed: hasDisclaimer,
          detail: hasDisclaimer
            ? 'Texto obrigatório encontrado na contracapa.'
            : `Inclua exatamente "${MANDATORY_DISCLAIMER}" no texto da página CONTRACAPA.`,
        },
      ]);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Erro ao executar verificação pré-publicação.'
      );
    } finally {
      setChecking(false);
    }
  };

  useEffect(() => {
    if (!activeEdition) return;
    void runChecklist(activeEdition);
    void listPublicationHistory(activeEdition.id)
      .then(setHistory)
      .catch(() => setHistory([]));
  }, [activeEdition?.id, editions.length]);

  const passedCount = checks.filter((c) => c.passed).length;
  const allPassed = checks.length > 0 && passedCount === checks.length;

  const publicUrl =
    activeEdition && typeof window !== 'undefined'
      ? `${window.location.origin}/magazine/${activeEdition.slug}`
      : '';

  const instagramBioText = activeEdition
    ? `MONARCH · ${activeEdition.number}\n"${activeEdition.title}"\nLeia a nova edição interativa:\n${publicUrl}\n\n${MANDATORY_DISCLAIMER}`
    : '';

  const handleTransition = async (
    nextStatus: CmsEdition['status'],
    action: 'PUBLISHED' | 'UNPUBLISHED' | 'RESTORED' | 'ARCHIVED'
  ) => {
    if (!activeEdition) return;
    setBusy(true);
    setError(null);
    setFeedback(null);
    try {
      await transitionEditionStatus(
        activeEdition,
        nextStatus,
        action,
        actor,
        note || `Transição para ${EDITION_STATUS_LABELS[nextStatus]}`
      );
      setNote('');
      await onReload();
      const updatedHistory = await listPublicationHistory(activeEdition.id);
      setHistory(updatedHistory);
      setFeedback(
        `Ação registrada no histórico imutável: ${EDITION_STATUS_LABELS[nextStatus]}.`
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Erro ao atualizar publicação.'
      );
    } finally {
      setBusy(false);
    }
  };

  const copyValue = async (
    value: string,
    setter: (v: boolean) => void
  ): Promise<void> => {
    try {
      await navigator.clipboard.writeText(value);
      setter(true);
      window.setTimeout(() => setter(false), 2200);
    } catch {
      setError('Não foi possível copiar automaticamente. Selecione o campo.');
    }
  };

  return (
    <div className="space-y-6">
      <header className="space-y-1 pb-5 border-b border-[#0B0B0B]/12">
        <p className="text-[11px] uppercase tracking-[0.18em] text-[#967B4F]">
          Lançamento & Distribuição
        </p>
        <h1 className="font-serif text-3xl sm:text-4xl font-medium text-[#0B0B0B]">
          Publishing Center & Instagram Bio Link
        </h1>
        <p className="text-sm text-[#66645E]">
          Verificação automática pré-publicação, histórico imutável e links
          públicos prontos para a bio.
        </p>
      </header>

      {feedback && (
        <div className="p-3.5 bg-[#EFECE5] border border-[#967B4F]/50 text-xs text-[#0B0B0B]">
          {feedback}
        </div>
      )}
      {error && (
        <div
          role="alert"
          className="p-3.5 bg-[#EFECE5] border border-[#7A3528]/35 text-xs text-[#7A3528]"
        >
          {error}
        </div>
      )}

      {!activeEdition ? (
        <div className="bg-[#FFFFFF] border border-[#0B0B0B]/12 py-14 px-6 text-center space-y-2">
          <p className="font-serif text-2xl text-[#0B0B0B]">
            Nenhuma edição selecionada
          </p>
          <p className="text-sm text-[#66645E]">
            Cadastre uma edição em <strong>Editions</strong> para habilitar a
            verificação pré-publicação.
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Edition Selector */}
          <div className="flex flex-col sm:flex-row sm:items-center gap-3 bg-[#FFFFFF] border border-[#0B0B0B]/12 p-4">
            <select
              value={activeEdition.id}
              onChange={(e) => onSelectEdition(e.target.value)}
              className="flex-1 min-h-[42px] px-3 bg-[#F7F5F0] border border-[#0B0B0B]/20 text-sm"
            >
              {editions.map((ed) => (
                <option key={ed.id} value={ed.id}>
                  {ed.number} — {ed.title} ({EDITION_STATUS_LABELS[ed.status]})
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => void runChecklist(activeEdition)}
              disabled={checking}
              className="inline-flex items-center justify-center gap-1.5 min-h-[42px] px-4 border border-[#0B0B0B]/25 text-xs uppercase tracking-[0.12em] hover:border-[#0B0B0B] cursor-pointer whitespace-nowrap"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${checking ? 'animate-spin' : ''}`}
                strokeWidth={1.5}
              />
              Revalidar
            </button>
          </div>

          {/* Automated Pre-Publication Checklist */}
          <section className="bg-[#FFFFFF] border border-[#0B0B0B]/12 p-5 sm:p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#0B0B0B]/10">
              <h2 className="font-serif text-2xl font-medium text-[#0B0B0B]">
                Checklist Pré-Publicação
              </h2>
              <span className="text-xs uppercase tracking-[0.14em] tabular-nums text-[#66645E]">
                {passedCount} / {checks.length} itens aprovados
              </span>
            </div>

            {checking ? (
              <p className="text-sm text-[#66645E] py-4">
                Verificando páginas, slug, imagens e aviso obrigatório...
              </p>
            ) : (
              <ul className="divide-y divide-[#0B0B0B]/10">
                {checks.map((item) => (
                  <li
                    key={item.id}
                    className="py-3 flex items-start gap-3 text-sm"
                  >
                    {item.passed ? (
                      <CheckCircle2
                        className="w-4 h-4 text-[#2F5B3C] shrink-0 mt-0.5"
                        strokeWidth={1.75}
                      />
                    ) : (
                      <AlertCircle
                        className="w-4 h-4 text-[#7A3528] shrink-0 mt-0.5"
                        strokeWidth={1.75}
                      />
                    )}
                    <div className="min-w-0">
                      <p className="font-medium text-[#0B0B0B]">{item.label}</p>
                      <p className="text-xs text-[#66645E]">{item.detail}</p>
                    </div>
                  </li>
                ))}
              </ul>
            )}

            <div className="pt-4 border-t border-[#0B0B0B]/12 space-y-3">
              <label className="block space-y-1">
                <span className="text-[11px] uppercase tracking-[0.12em] text-[#66645E]">
                  Nota para o histórico imutável (opcional)
                </span>
                <input
                  type="text"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="Ex.: Publicação oficial após revisão final"
                  className="w-full min-h-[42px] px-3 bg-[#F7F5F0] border border-[#0B0B0B]/20 text-sm focus:border-[#967B4F] focus:outline-none"
                />
              </label>

              <div className="flex flex-wrap gap-2.5">
                {activeEdition.status !== 'PUBLISHED' ? (
                  <button
                    type="button"
                    disabled={busy || !allPassed}
                    onClick={() => void handleTransition('PUBLISHED', 'PUBLISHED')}
                    className="min-h-[44px] px-6 bg-[#0B0B0B] text-[#F7F5F0] text-xs uppercase tracking-[0.14em] font-medium hover:bg-[#967B4F] disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
                  >
                    {allPassed
                      ? 'Publicar Edição'
                      : 'Complete o checklist para publicar'}
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() =>
                      void handleTransition('UNPUBLISHED', 'UNPUBLISHED')
                    }
                    className="min-h-[44px] px-6 border border-[#7A3528] text-[#7A3528] text-xs uppercase tracking-[0.14em] hover:bg-[#7A3528]/10 cursor-pointer"
                  >
                    Retirar do ar
                  </button>
                )}

                {(activeEdition.status === 'UNPUBLISHED' ||
                  activeEdition.status === 'ARCHIVED') && (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void handleTransition('APPROVED', 'RESTORED')}
                    className="min-h-[44px] px-5 border border-[#0B0B0B] text-xs uppercase tracking-[0.14em] hover:bg-[#EFECE5] cursor-pointer"
                  >
                    Restaurar
                  </button>
                )}
              </div>
              <p className="text-[11px] text-[#66645E]">
                Total de páginas analisadas: {pages.length}.
              </p>
            </div>
          </section>

          {/* Real Public Link & Instagram Bio Generator */}
          <section className="bg-[#EFECE5] border border-[#0B0B0B]/12 p-5 sm:p-6 space-y-4">
            <h2 className="font-serif text-2xl font-medium text-[#0B0B0B]">
              Link Público & Chamada para Bio do Instagram
            </h2>

            <div className="space-y-1.5">
              <span className="text-[11px] uppercase tracking-[0.12em] text-[#66645E] block">
                Link público real da revista
              </span>
              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  type="text"
                  readOnly
                  value={publicUrl}
                  className="flex-1 min-h-[44px] px-3 bg-[#FFFFFF] border border-[#0B0B0B]/15 text-xs font-mono text-[#0B0B0B]"
                />
                <button
                  type="button"
                  onClick={() => void copyValue(publicUrl, setCopiedLink)}
                  className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-5 bg-[#0B0B0B] text-[#F7F5F0] text-xs uppercase tracking-[0.12em] hover:bg-[#967B4F] cursor-pointer whitespace-nowrap"
                >
                  {copiedLink ? (
                    <Check className="w-3.5 h-3.5" strokeWidth={1.75} />
                  ) : (
                    <Copy className="w-3.5 h-3.5" strokeWidth={1.5} />
                  )}
                  {copiedLink ? 'Link copiado' : 'Copiar link'}
                </button>
              </div>
            </div>

            <div className="space-y-1.5">
              <span className="text-[11px] uppercase tracking-[0.12em] text-[#66645E] block">
                Chamada gerada para a bio / legenda do Instagram
              </span>
              <textarea
                readOnly
                rows={5}
                value={instagramBioText}
                className="w-full p-3 bg-[#FFFFFF] border border-[#0B0B0B]/15 text-xs leading-relaxed text-[#0B0B0B]"
              />
              <button
                type="button"
                onClick={() => void copyValue(instagramBioText, setCopiedBio)}
                className="inline-flex items-center justify-center gap-1.5 min-h-[42px] px-5 border border-[#0B0B0B] text-xs uppercase tracking-[0.12em] hover:bg-[#FFFFFF] cursor-pointer"
              >
                {copiedBio ? (
                  <Check className="w-3.5 h-3.5 text-[#967B4F]" strokeWidth={1.75} />
                ) : (
                  <Copy className="w-3.5 h-3.5" strokeWidth={1.5} />
                )}
                {copiedBio ? 'Chamada copiada' : 'Copiar chamada'}
              </button>
            </div>
          </section>

          {/* Immutable Publication History */}
          <section className="bg-[#FFFFFF] border border-[#0B0B0B]/12 p-5 sm:p-6 space-y-4">
            <div className="flex items-center gap-2 pb-3 border-b border-[#0B0B0B]/10">
              <History className="w-4 h-4 text-[#967B4F]" strokeWidth={1.5} />
              <h2 className="font-serif text-2xl font-medium text-[#0B0B0B]">
                Histórico Imutável (publicationHistory)
              </h2>
            </div>

            {history.length === 0 ? (
              <p className="text-sm text-[#66645E]">
                Nenhuma transição registrada ainda para esta edição.
              </p>
            ) : (
              <ul className="divide-y divide-[#0B0B0B]/10">
                {history.map((entry) => (
                  <li key={entry.id} className="py-3 space-y-0.5 text-sm">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs uppercase tracking-[0.14em] text-[#967B4F] font-medium">
                        {entry.action}
                      </span>
                      <span className="text-[11px] text-[#66645E] tabular-nums">
                        {entry.createdAt
                          ? new Date(entry.createdAt).toLocaleString('pt-BR')
                          : 'Registrado'}
                      </span>
                    </div>
                    <p className="text-[#0B0B0B] text-xs">{entry.note}</p>
                    <p className="text-[11px] text-[#66645E]">
                      Por {entry.performedByEmail || entry.performedBy}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
