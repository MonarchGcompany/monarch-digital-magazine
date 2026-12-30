import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowUpRight,
  CheckCircle2,
  History,
  Plus,
  RotateCcw,
  Save,
  ShieldCheck,
  Sparkles,
  Trash2,
} from 'lucide-react';
import {
  CMS_PAGE_TYPES,
  OFFICIAL_CATEGORIES,
  type CmsEdition,
  type CmsMediaItem,
  type CmsPageType,
  type OfficialCategory,
} from '../../types/admin';
import {
  AI_STATUS_LABELS,
  type AiProduction,
  type AiProductionStatus,
  type AiVersionSnapshot,
  type EditorialReviewReport,
  type SourceMaterialData,
} from '../../types/studio';
import {
  deleteAiProduction,
  invokeOptionalAiBackend,
  isAiBackendConfigured,
  listAiProductions,
  runDeterministicEditorialReview,
  saveAiProduction,
} from '../../lib/studioService';
import { saveArticle, saveEditionPage, saveCoverProposal } from '../../lib/cmsService';
import { formatDatePtBR, normalizeSlug } from '../../lib/urlSafety';
import { MediaPickerModal } from './MediaPickerModal';
import { ConfirmDialog } from './ConfirmDialog';

interface AiEditorialStudioModuleProps {
  editions: CmsEdition[];
  mediaItems: CmsMediaItem[];
  actor: { uid: string; email: string };
  onReloadGlobal: () => Promise<void>;
}

const EMPTY_SOURCE: SourceMaterialData = {
  rawText: '',
  pressRelease: '',
  quotes: '',
  dates: '',
  names: '',
  documentNotes: '',
  mediaUrls: [],
};

function composeImmutableSource(src: SourceMaterialData): string {
  return [
    src.rawText && `[TEXTO BASE]\n${src.rawText}`,
    src.pressRelease && `[COMUNICADO]\n${src.pressRelease}`,
    src.quotes && `[DECLARAÇÕES]\n${src.quotes}`,
    src.dates && `[DATAS]\n${src.dates}`,
    src.names && `[NOMES]\n${src.names}`,
    src.documentNotes && `[DOCUMENTOS / NOTAS]\n${src.documentNotes}`,
  ]
    .filter(Boolean)
    .join('\n\n');
}

export function AiEditorialStudioModule({
  editions,
  mediaItems,
  actor,
  onReloadGlobal,
}: AiEditorialStudioModuleProps) {
  const [productions, setProductions] = useState<AiProduction[]>([]);
  const [activeId, setActiveId] = useState<string | 'new' | null>(null);
  const [subTab, setSubTab] = useState<'source' | 'writer' | 'review' | 'versions'>(
    'source'
  );

  // Editable workspace fields
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<OfficialCategory>('FASHION');
  const [editionId, setEditionId] = useState('');
  const [status, setStatus] = useState<AiProductionStatus>('DRAFT');
  const [source, setSource] = useState<SourceMaterialData>(EMPTY_SOURCE);
  const [headlinePt, setHeadlinePt] = useState('');
  const [headlineEn, setHeadlineEn] = useState('');
  const [subtitle, setSubtitle] = useState('');
  const [draftText, setDraftText] = useState('');
  const [suggestedPageType, setSuggestedPageType] =
    useState<CmsPageType>('REPORTAGEM');
  const [layoutSuggestion, setLayoutSuggestion] = useState('');
  const [versions, setVersions] = useState<AiVersionSnapshot[]>([]);

  const [reviewReport, setReviewReport] =
    useState<EditorialReviewReport | null>(null);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [aiBusy, setAiBusy] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<AiProduction | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadList = async () => {
    setLoading(true);
    try {
      const list = await listAiProductions();
      setProductions(list);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Erro ao carregar produções editoriais.'
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadList();
  }, []);

  const currentProd =
    activeId && activeId !== 'new'
      ? productions.find((p) => p.id === activeId)
      : undefined;

  const openNew = () => {
    setActiveId('new');
    setTitle('');
    setCategory('FASHION');
    setEditionId(editions[0]?.id ?? '');
    setStatus('DRAFT');
    setSource(EMPTY_SOURCE);
    setHeadlinePt('');
    setHeadlineEn('');
    setSubtitle('');
    setDraftText('');
    setSuggestedPageType('REPORTAGEM');
    setLayoutSuggestion(
      'Abertura com imagem vertical 3:4, manchete em Cormorant Garamond, capitular no primeiro parágrafo e citação centralizada.'
    );
    setVersions([]);
    setReviewReport(null);
    setSubTab('source');
    setError(null);
    setFeedback(null);
  };

  const openExisting = (prod: AiProduction) => {
    setActiveId(prod.id);
    setTitle(prod.title);
    setCategory(prod.category);
    setEditionId(prod.editionId);
    setStatus(prod.status);
    setSource(prod.sourceMaterial);
    setHeadlinePt(prod.headlinePt);
    setHeadlineEn(prod.headlineEn);
    setSubtitle(prod.subtitle);
    setDraftText(prod.draftText);
    setSuggestedPageType(prod.suggestedPageType);
    setLayoutSuggestion(prod.layoutSuggestion);
    setVersions(prod.versions);
    setReviewReport(null);
    setSubTab('writer');
    setError(null);
    setFeedback(null);
  };

  const handleSave = async (nextStatus?: AiProductionStatus, label = 'Versão salva') => {
    setError(null);
    setFeedback(null);
    if (!title.trim() && !headlinePt.trim()) {
      setError('Informe um título de produção ou manchete.');
      return;
    }

    const immutableSource =
      currentProd?.originalSourceMaterial ?? composeImmutableSource(source);

    if (!immutableSource.trim()) {
      setError('Preencha ao menos um campo do Source Material antes de salvar.');
      return;
    }

    const newSnapshot: AiVersionSnapshot = {
      id: `v_${Date.now()}`,
      label,
      headlinePt,
      headlineEn,
      draftText,
      layoutSuggestion,
      savedAt: new Date().toISOString(),
      savedByEmail: actor.email,
    };

    const nextVersions = [...versions, newSnapshot].slice(-30);
    const effectiveStatus = nextStatus ?? status;

    setSaving(true);
    try {
      const savedId = await saveAiProduction(
        {
          title: title.trim() || headlinePt.trim(),
          category,
          status: effectiveStatus,
          editionId,
          sourceMaterial: source,
          originalSourceMaterial: immutableSource,
          headlinePt,
          headlineEn,
          subtitle,
          draftText,
          suggestedPageType,
          layoutSuggestion,
          versions: nextVersions,
          approvedByEmail:
            effectiveStatus === 'APPROVED' ? actor.email : currentProd?.approvedByEmail,
          createdBy: currentProd?.createdBy ?? actor.uid,
        },
        currentProd
      );
      await loadList();
      setActiveId(savedId);
      setStatus(effectiveStatus);
      setVersions(nextVersions);
      setFeedback(`Produção salva (${AI_STATUS_LABELS[effectiveStatus]}).`);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Erro ao salvar produção.'
      );
    } finally {
      setSaving(false);
    }
  };

  const handleAiAssist = async (
    task: 'writer' | 'headlines' | 'classify' | 'layout'
  ) => {
    setError(null);
    setFeedback(null);
    const sourceText =
      currentProd?.originalSourceMaterial || composeImmutableSource(source);
    if (!sourceText.trim()) {
      setError('Adicione material no Source Material antes de acionar a IA.');
      return;
    }

    setAiBusy(true);
    try {
      const result = await invokeOptionalAiBackend({
        task,
        sourceMaterial: sourceText,
        category,
      });
      if (result.headlinePt) setHeadlinePt(result.headlinePt);
      if (result.headlineEn) setHeadlineEn(result.headlineEn);
      if (result.draftText) setDraftText(result.draftText);
      if (result.category && OFFICIAL_CATEGORIES.includes(result.category)) {
        setCategory(result.category);
      }
      if (result.layoutSuggestion) setLayoutSuggestion(result.layoutSuggestion);
      setStatus('GENERATED');
      setFeedback('Sugestão recebida do backend de IA. Revise manualmente antes de aprovar.');
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Backend de IA indisponível no momento.'
      );
    } finally {
      setAiBusy(false);
    }
  };

  const runReview = () => {
    const sourceText =
      currentProd?.originalSourceMaterial || composeImmutableSource(source);
    const report = runDeterministicEditorialReview(
      draftText,
      headlinePt,
      sourceText
    );
    setReviewReport(report);
    setSubTab('review');
  };

  const handleDispatchToArticles = async () => {
    if (status !== 'APPROVED') {
      setError('Aprove manualmente a produção antes de enviar para Articles.');
      return;
    }
    setSaving(true);
    setError(null);
    try {
      await saveArticle(
        {
          slug: normalizeSlug(headlinePt || title),
          title: headlinePt || title,
          titleEn: headlineEn,
          subtitle,
          excerpt: draftText.slice(0, 180),
          content: draftText,
          category,
          author: actor.email,
          credits: [{ role: 'Fonte Original', name: 'Source Material MONARCH' }],
          image: source.mediaUrls[0] ?? '',
          imageAlt: headlinePt || title,
          imageCaption: '',
          editionId,
          status: 'IN_REVIEW',
          isSpecialFeature: false,
          dateLabel: formatDatePtBR(),
          originalSourceText:
            currentProd?.originalSourceMaterial || composeImmutableSource(source),
          createdBy: actor.uid,
        },
        { uid: actor.uid, email: actor.email, revisionNote: 'Enviado do AI Editorial Studio' }
      );
      await onReloadGlobal();
      setFeedback('Produção enviada diretamente para o módulo Articles (status Em revisão).');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao enviar para Articles.');
    } finally {
      setSaving(false);
    }
  };

  const handleDispatchToPageManager = async () => {
    if (status !== 'APPROVED') {
      setError('Aprove manualmente a produção antes de enviar para Page Manager.');
      return;
    }
    if (!editionId) {
      setError('Selecione uma edição associada antes de enviar para Page Manager.');
      return;
    }
    setSaving(true);
    setError(null);
    try {
      await saveEditionPage(editionId, {
        pageNumber: 99,
        type: suggestedPageType,
        kicker: category,
        title: headlinePt || title,
        subtitle,
        byline: '',
        image: source.mediaUrls[0] ?? '',
        imageAlt: headlinePt || title,
        imageCaption: '',
        body: draftText.split(/\n{2,}/).filter(Boolean),
        quote: '',
        quoteAuthor: '',
        interviewQA: [],
        highlights: [],
        colophon: [],
      });
      setFeedback('Página criada ao final da edição selecionada no Page Manager.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao enviar para Page Manager.');
    } finally {
      setSaving(false);
    }
  };

  const handleDispatchToCoverStudio = async () => {
    if (status !== 'APPROVED') {
      setError('Aprove manualmente a produção antes de enviar para Cover Studio.');
      return;
    }
    if (!editionId) {
      setError('Selecione uma edição associada antes de enviar para Cover Studio.');
      return;
    }
    setSaving(true);
    setError(null);
    try {
      await saveCoverProposal(
        editionId,
        `Proposta IA — ${headlinePt || title}`,
        {
          imageUrl: source.mediaUrls[0] ?? '',
          issueNumber: editions.find((e) => e.id === editionId)?.number ?? 'EDIÇÃO',
          dateLabel: formatDatePtBR(),
          headline: headlinePt || title,
          secondaryCallouts: [headlineEn, subtitle].filter(Boolean).slice(0, 3),
          fontStyle: 'serif-italic',
          alignment: 'left',
          theme: source.mediaUrls[0] ? 'photo-dark' : 'obsidian',
          showDisclaimer: true,
        },
        actor.uid,
        false
      );
      setFeedback('Proposta de capa enviada ao MONARCH Cover Studio.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao enviar para Cover Studio.');
    } finally {
      setSaving(false);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      await deleteAiProduction(deleteTarget.id);
      await loadList();
      if (activeId === deleteTarget.id) setActiveId(null);
      setDeleteTarget(null);
      setFeedback('Produção removida.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao remover produção.');
    }
  };

  return (
    <div className="space-y-6">
      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-[#0B0B0B]/12">
        <div className="space-y-1">
          <p className="text-[11px] uppercase tracking-[0.18em] text-[#967B4F]">
            Redação Assistida · Teto R$ 50/mês
          </p>
          <h1 className="font-serif text-3xl sm:text-4xl font-medium text-[#0B0B0B]">
            MONARCH AI Editorial Studio
          </h1>
          <p className="text-sm text-[#66645E]">
            Source Material imutável, verificação determinística gratuita no
            navegador e aprovação exclusivamente humana.
          </p>
        </div>

        <button
          type="button"
          onClick={openNew}
          className="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 bg-[#0B0B0B] text-[#F7F5F0] text-xs uppercase tracking-[0.14em] hover:bg-[#967B4F] cursor-pointer whitespace-nowrap self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" strokeWidth={1.5} />
          Nova Produção
        </button>
      </header>

      {/* Honest AI Backend Status */}
      <div className="p-4 bg-[#EFECE5] border border-[#0B0B0B]/12 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-2 text-[#0B0B0B]">
          <Sparkles className="w-4 h-4 text-[#967B4F] shrink-0" strokeWidth={1.5} />
          <span>
            {isAiBackendConfigured
              ? 'Backend de IA conectado via VITE_MONARCH_AI_BACKEND_URL (sem chaves expostas no frontend).'
              : 'Backend de IA não configurado (VITE_MONARCH_AI_BACKEND_URL vazio). Redação manual e Editorial Review gratuito seguem 100% ativos.'}
          </span>
        </div>
        <span className="text-[10px] uppercase tracking-[0.14em] text-[#66645E] shrink-0">
          {isAiBackendConfigured ? 'Backend Ativo' : 'Modo Local Gratuito'}
        </span>
      </div>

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

      {/* Workspace Editor */}
      {activeId !== null && (
        <div className="bg-[#FFFFFF] border border-[#0B0B0B]/15 p-5 sm:p-6 space-y-5">
          {/* Header fields */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pb-4 border-b border-[#0B0B0B]/10">
            <label className="space-y-1 block sm:col-span-2">
              <span className="text-[10px] uppercase tracking-[0.14em] text-[#66645E]">
                Título da produção
              </span>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full min-h-[42px] px-3 bg-[#F7F5F0] border border-[#0B0B0B]/20 text-sm"
              />
            </label>
            <label className="space-y-1 block">
              <span className="text-[10px] uppercase tracking-[0.14em] text-[#66645E]">
                Editoria (8 oficiais)
              </span>
              <select
                value={category}
                onChange={(e) =>
                  setCategory(e.target.value as OfficialCategory)
                }
                className="w-full min-h-[42px] px-3 bg-[#F7F5F0] border border-[#0B0B0B]/20 text-sm"
              >
                {OFFICIAL_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </label>
            <label className="space-y-1 block">
              <span className="text-[10px] uppercase tracking-[0.14em] text-[#66645E]">
                Edição destino
              </span>
              <select
                value={editionId}
                onChange={(e) => setEditionId(e.target.value)}
                className="w-full min-h-[42px] px-3 bg-[#F7F5F0] border border-[#0B0B0B]/20 text-sm"
              >
                <option value="">Opcional</option>
                {editions.map((ed) => (
                  <option key={ed.id} value={ed.id}>
                    {ed.number} — {ed.title}
                  </option>
                ))}
              </select>
            </label>
          </div>

          {/* Sub-navigation Tabs */}
          <div className="flex flex-wrap gap-1.5 border-b border-[#0B0B0B]/10 pb-3">
            {[
              { id: 'source', label: 'Source Material' },
              { id: 'writer', label: 'Writer & Headlines' },
              { id: 'review', label: 'Editorial Review' },
              { id: 'versions', label: `Versões (${versions.length})` },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() =>
                  setSubTab(t.id as 'source' | 'writer' | 'review' | 'versions')
                }
                className={`min-h-[40px] px-3.5 text-xs uppercase tracking-[0.12em] cursor-pointer whitespace-nowrap ${
                  subTab === t.id
                    ? 'bg-[#0B0B0B] text-[#F7F5F0]'
                    : 'text-[#66645E] hover:bg-[#EFECE5]'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          {/* SOURCE MATERIAL */}
          {subTab === 'source' && (
            <div className="space-y-4">
              {currentProd && (
                <div className="p-3.5 bg-[#EFECE5] border border-[#967B4F]/40 text-xs space-y-1">
                  <p className="uppercase tracking-[0.14em] text-[#967B4F] font-medium">
                    Cópia Original Imutável Protegida no Firestore
                  </p>
                  <p className="text-[#66645E]">
                    As alterações abaixo servem para apoio editorial, mas{' '}
                    <code>originalSourceMaterial</code> nunca é sobrescrito.
                  </p>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="space-y-1 block sm:col-span-2">
                  <span className="text-[11px] uppercase tracking-[0.12em] text-[#66645E]">
                    Texto base / briefing
                  </span>
                  <textarea
                    rows={5}
                    value={source.rawText}
                    onChange={(e) => setSource({ ...source, rawText: e.target.value })}
                    className="w-full p-3 bg-[#F7F5F0] border border-[#0B0B0B]/20 text-sm"
                  />
                </label>

                <label className="space-y-1 block">
                  <span className="text-[11px] uppercase tracking-[0.12em] text-[#66645E]">
                    Comunicado / Press Release
                  </span>
                  <textarea
                    rows={3}
                    value={source.pressRelease}
                    onChange={(e) =>
                      setSource({ ...source, pressRelease: e.target.value })
                    }
                    className="w-full p-3 bg-[#F7F5F0] border border-[#0B0B0B]/20 text-sm"
                  />
                </label>

                <label className="space-y-1 block">
                  <span className="text-[11px] uppercase tracking-[0.12em] text-[#66645E]">
                    Declarações / Aspas oficiais
                  </span>
                  <textarea
                    rows={3}
                    value={source.quotes}
                    onChange={(e) => setSource({ ...source, quotes: e.target.value })}
                    className="w-full p-3 bg-[#F7F5F0] border border-[#0B0B0B]/20 text-sm"
                  />
                </label>

                <label className="space-y-1 block">
                  <span className="text-[11px] uppercase tracking-[0.12em] text-[#66645E]">
                    Datas e números de referência
                  </span>
                  <input
                    type="text"
                    value={source.dates}
                    onChange={(e) => setSource({ ...source, dates: e.target.value })}
                    className="w-full min-h-[42px] px-3 bg-[#F7F5F0] border border-[#0B0B0B]/20 text-sm"
                  />
                </label>

                <label className="space-y-1 block">
                  <span className="text-[11px] uppercase tracking-[0.12em] text-[#66645E]">
                    Nomes próprios verificados
                  </span>
                  <input
                    type="text"
                    value={source.names}
                    onChange={(e) => setSource({ ...source, names: e.target.value })}
                    className="w-full min-h-[42px] px-3 bg-[#F7F5F0] border border-[#0B0B0B]/20 text-sm"
                  />
                </label>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] uppercase tracking-[0.12em] text-[#66645E]">
                    Fotografias vinculadas ({source.mediaUrls.length})
                  </span>
                  <button
                    type="button"
                    onClick={() => setPickerOpen(true)}
                    className="min-h-[38px] px-3.5 border border-[#0B0B0B]/25 text-xs uppercase tracking-[0.1em] hover:border-[#0B0B0B] cursor-pointer"
                  >
                    + Selecionar da Media Library
                  </button>
                </div>
                {source.mediaUrls.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {source.mediaUrls.map((u) => (
                      <div
                        key={u}
                        className="flex items-center gap-2 bg-[#EFECE5] px-2.5 py-1.5 text-[11px]"
                      >
                        <span className="truncate max-w-[180px]">{u}</span>
                        <button
                          type="button"
                          onClick={() =>
                            setSource((prev) => ({
                              ...prev,
                              mediaUrls: prev.mediaUrls.filter((x) => x !== u),
                            }))
                          }
                          className="text-[#7A3528] cursor-pointer"
                        >
                          Remover
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* WRITER & HEADLINE STUDIO */}
          {subTab === 'writer' && (
            <div className="space-y-4">
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={aiBusy || !isAiBackendConfigured}
                  onClick={() => void handleAiAssist('writer')}
                  className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 border border-[#967B4F] text-[#0B0B0B] text-[11px] uppercase tracking-[0.12em] hover:bg-[#EFECE5] disabled:opacity-45 cursor-pointer disabled:cursor-not-allowed"
                >
                  <Sparkles className="w-3.5 h-3.5 text-[#967B4F]" strokeWidth={1.5} />
                  MONARCH AI Writer
                </button>
                <button
                  type="button"
                  disabled={aiBusy || !isAiBackendConfigured}
                  onClick={() => void handleAiAssist('headlines')}
                  className="min-h-[40px] px-3.5 border border-[#0B0B0B]/25 text-[11px] uppercase tracking-[0.12em] disabled:opacity-45 cursor-pointer disabled:cursor-not-allowed"
                >
                  Sugerir Headlines PT/EN
                </button>
                <button
                  type="button"
                  disabled={aiBusy || !isAiBackendConfigured}
                  onClick={() => void handleAiAssist('classify')}
                  className="min-h-[40px] px-3.5 border border-[#0B0B0B]/25 text-[11px] uppercase tracking-[0.12em] disabled:opacity-45 cursor-pointer disabled:cursor-not-allowed"
                >
                  Classificar Editoria
                </button>
                <button
                  type="button"
                  disabled={aiBusy || !isAiBackendConfigured}
                  onClick={() => void handleAiAssist('layout')}
                  className="min-h-[40px] px-3.5 border border-[#0B0B0B]/25 text-[11px] uppercase tracking-[0.12em] disabled:opacity-45 cursor-pointer disabled:cursor-not-allowed"
                >
                  Sugerir Diagramação
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="space-y-1 block">
                  <span className="text-[11px] uppercase tracking-[0.12em] text-[#66645E]">
                    Headline PT (fiel ao original)
                  </span>
                  <input
                    type="text"
                    value={headlinePt}
                    onChange={(e) => setHeadlinePt(e.target.value)}
                    className="w-full min-h-[44px] px-3 bg-[#F7F5F0] border border-[#0B0B0B]/20 text-sm"
                  />
                </label>

                <label className="space-y-1 block">
                  <span className="text-[11px] uppercase tracking-[0.12em] text-[#66645E]">
                    English Headline
                  </span>
                  <input
                    type="text"
                    value={headlineEn}
                    onChange={(e) => setHeadlineEn(e.target.value)}
                    className="w-full min-h-[44px] px-3 bg-[#F7F5F0] border border-[#0B0B0B]/20 text-sm"
                  />
                </label>
              </div>

              <label className="space-y-1 block">
                <span className="text-[11px] uppercase tracking-[0.12em] text-[#66645E]">
                  Subtítulo / Olho
                </span>
                <input
                  type="text"
                  value={subtitle}
                  onChange={(e) => setSubtitle(e.target.value)}
                  className="w-full min-h-[44px] px-3 bg-[#F7F5F0] border border-[#0B0B0B]/20 text-sm"
                />
              </label>

              <label className="space-y-1 block">
                <span className="text-[11px] uppercase tracking-[0.12em] text-[#66645E]">
                  Redação editorial
                </span>
                <textarea
                  rows={8}
                  value={draftText}
                  onChange={(e) => setDraftText(e.target.value)}
                  className="w-full p-3.5 bg-[#F7F5F0] border border-[#0B0B0B]/20 text-[15px] leading-[1.7]"
                />
              </label>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <label className="space-y-1 block">
                  <span className="text-[11px] uppercase tracking-[0.12em] text-[#66645E]">
                    Modelo de página sugerido
                  </span>
                  <select
                    value={suggestedPageType}
                    onChange={(e) =>
                      setSuggestedPageType(e.target.value as CmsPageType)
                    }
                    className="w-full min-h-[42px] px-3 bg-[#F7F5F0] border border-[#0B0B0B]/20 text-sm"
                  >
                    {CMS_PAGE_TYPES.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="space-y-1 block sm:col-span-2">
                  <span className="text-[11px] uppercase tracking-[0.12em] text-[#66645E]">
                    Sugestão de diagramação
                  </span>
                  <input
                    type="text"
                    value={layoutSuggestion}
                    onChange={(e) => setLayoutSuggestion(e.target.value)}
                    className="w-full min-h-[42px] px-3 bg-[#F7F5F0] border border-[#0B0B0B]/20 text-sm"
                  />
                </label>
              </div>
            </div>
          )}

          {/* EDITORIAL REVIEW — FREE DETERMINISTIC CHECKER */}
          {subTab === 'review' && (
            <div className="space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <p className="text-sm text-[#66645E]">
                  Verificador determinístico gratuito no navegador: detecta
                  repetições e alerta números, datas ou nomes próprios ausentes
                  no Source Material.
                </p>
                <button
                  type="button"
                  onClick={runReview}
                  className="inline-flex items-center justify-center gap-2 min-h-[42px] px-5 bg-[#0B0B0B] text-[#F7F5F0] text-xs uppercase tracking-[0.13em] hover:bg-[#967B4F] cursor-pointer whitespace-nowrap"
                >
                  <ShieldCheck className="w-4 h-4" strokeWidth={1.5} />
                  Executar Verificação
                </button>
              </div>

              {reviewReport && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="p-4 bg-[#F7F5F0] border border-[#0B0B0B]/12 space-y-2">
                    <p className="text-xs uppercase tracking-[0.12em] font-medium text-[#0B0B0B]">
                      Palavras repetidas (≥ 4×)
                    </p>
                    {reviewReport.repeatedWords.length === 0 ? (
                      <p className="text-xs text-[#2F5B3C] inline-flex items-center gap-1.5">
                        <CheckCircle2 className="w-3.5 h-3.5" /> Nenhuma repetição excessiva.
                      </p>
                    ) : (
                      <ul className="text-xs space-y-1 text-[#66645E]">
                        {reviewReport.repeatedWords.map((w) => (
                          <li key={w.word}>
                            <strong>{w.word}</strong> — {w.count} ocorrências
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>

                  <div className="p-4 bg-[#F7F5F0] border border-[#0B0B0B]/12 space-y-2">
                    <p className="text-xs uppercase tracking-[0.12em] font-medium text-[#0B0B0B]">
                      Trechos repetidos
                    </p>
                    {reviewReport.repeatedPhrases.length === 0 ? (
                      <p className="text-xs text-[#2F5B3C] inline-flex items-center gap-1.5">
                        <CheckCircle2 className="w-3.5 h-3.5" /> Sem frases repetidas.
                      </p>
                    ) : (
                      <ul className="text-xs space-y-1 text-[#66645E]">
                        {reviewReport.repeatedPhrases.map((p) => (
                          <li key={p}>“{p}”</li>
                        ))}
                      </ul>
                    )}
                  </div>

                  <div className="p-4 bg-[#F7F5F0] border border-[#0B0B0B]/12 space-y-2">
                    <p className="text-xs uppercase tracking-[0.12em] font-medium text-[#0B0B0B]">
                      Números / datas ausentes no Source Material
                    </p>
                    {reviewReport.unverifiedNumbers.length === 0 &&
                    reviewReport.unverifiedDates.length === 0 ? (
                      <p className="text-xs text-[#2F5B3C] inline-flex items-center gap-1.5">
                        <CheckCircle2 className="w-3.5 h-3.5" /> Todos os números e datas conferidos.
                      </p>
                    ) : (
                      <div className="text-xs text-[#7A3528] space-y-1">
                        {reviewReport.unverifiedNumbers.length > 0 && (
                          <p className="inline-flex items-center gap-1">
                            <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                            Números: {reviewReport.unverifiedNumbers.join(', ')}
                          </p>
                        )}
                        {reviewReport.unverifiedDates.length > 0 && (
                          <p>Datas: {reviewReport.unverifiedDates.join(', ')}</p>
                        )}
                      </div>
                    )}
                  </div>

                  <div className="p-4 bg-[#F7F5F0] border border-[#0B0B0B]/12 space-y-2">
                    <p className="text-xs uppercase tracking-[0.12em] font-medium text-[#0B0B0B]">
                      Nomes próprios ausentes no Source Material
                    </p>
                    {reviewReport.unverifiedNames.length === 0 ? (
                      <p className="text-xs text-[#2F5B3C] inline-flex items-center gap-1.5">
                        <CheckCircle2 className="w-3.5 h-3.5" /> Nenhum nome não verificado.
                      </p>
                    ) : (
                      <p className="text-xs text-[#7A3528]">
                        {reviewReport.unverifiedNames.join(', ')}
                      </p>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* VERSION HISTORY */}
          {subTab === 'versions' && (
            <div className="space-y-3">
              {versions.length === 0 ? (
                <p className="text-sm text-[#66645E]">
                  Salve a produção para registrar versões restauráveis.
                </p>
              ) : (
                <ul className="divide-y divide-[#0B0B0B]/10">
                  {[...versions].reverse().map((v) => (
                    <li
                      key={v.id}
                      className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                    >
                      <div className="space-y-0.5 text-xs">
                        <p className="font-medium text-[#0B0B0B] inline-flex items-center gap-1.5">
                          <History className="w-3.5 h-3.5 text-[#967B4F]" />
                          {v.label}
                        </p>
                        <p className="text-[#66645E]">
                          {v.headlinePt || 'Sem manchete'} · {v.savedByEmail} ·{' '}
                          {new Date(v.savedAt).toLocaleString('pt-BR')}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setHeadlinePt(v.headlinePt);
                          setHeadlineEn(v.headlineEn);
                          setDraftText(v.draftText);
                          setLayoutSuggestion(v.layoutSuggestion);
                          setSubTab('writer');
                          setFeedback(`Versão "${v.label}" restaurada no editor.`);
                        }}
                        className="inline-flex items-center gap-1 min-h-[38px] px-3 border border-[#0B0B0B]/25 text-[11px] uppercase tracking-[0.1em] hover:bg-[#EFECE5] cursor-pointer self-start sm:self-auto"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        Restaurar
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}

          {/* Action Footer: Save, Human Approval, and Direct Dispatch */}
          <div className="pt-4 border-t border-[#0B0B0B]/12 flex flex-col gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={saving}
                onClick={() => void handleSave()}
                className="inline-flex items-center gap-1.5 min-h-[44px] px-5 bg-[#0B0B0B] text-[#F7F5F0] text-xs uppercase tracking-[0.13em] hover:bg-[#967B4F] cursor-pointer"
              >
                <Save className="w-3.5 h-3.5" strokeWidth={1.5} />
                {saving ? 'Salvando...' : 'Salvar Rascunho'}
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={() => void handleSave('IN_REVIEW', 'Enviado para revisão')}
                className="min-h-[44px] px-4 border border-[#0B0B0B]/25 text-xs uppercase tracking-[0.12em] hover:bg-[#EFECE5] cursor-pointer"
              >
                Enviar p/ Revisão
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={() => void handleSave('APPROVED', 'Aprovação humana')}
                className="inline-flex items-center gap-1.5 min-h-[44px] px-4 bg-[#967B4F] text-[#0B0B0B] text-xs font-semibold uppercase tracking-[0.12em] hover:bg-[#b09260] cursor-pointer"
              >
                <CheckCircle2 className="w-3.5 h-3.5" strokeWidth={1.75} />
                Aprovar (Humano)
              </button>
              <span className="text-xs text-[#66645E] ml-auto">
                Estado: <strong>{AI_STATUS_LABELS[status]}</strong>
              </span>
            </div>

            {status === 'APPROVED' && (
              <div className="flex flex-wrap items-center gap-2 p-3.5 bg-[#EFECE5] border border-[#967B4F]/40">
                <span className="text-[11px] uppercase tracking-[0.12em] text-[#0B0B0B] mr-2">
                  Enviar produção aprovada para:
                </span>
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => void handleDispatchToArticles()}
                  className="inline-flex items-center gap-1 min-h-[38px] px-3 bg-[#FFFFFF] border border-[#0B0B0B]/25 text-[11px] uppercase tracking-[0.1em] hover:border-[#0B0B0B] cursor-pointer"
                >
                  Articles <ArrowUpRight className="w-3 h-3" />
                </button>
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => void handleDispatchToPageManager()}
                  className="inline-flex items-center gap-1 min-h-[38px] px-3 bg-[#FFFFFF] border border-[#0B0B0B]/25 text-[11px] uppercase tracking-[0.1em] hover:border-[#0B0B0B] cursor-pointer"
                >
                  Page Manager <ArrowUpRight className="w-3 h-3" />
                </button>
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => void handleDispatchToCoverStudio()}
                  className="inline-flex items-center gap-1 min-h-[38px] px-3 bg-[#FFFFFF] border border-[#0B0B0B]/25 text-[11px] uppercase tracking-[0.1em] hover:border-[#0B0B0B] cursor-pointer"
                >
                  Cover Studio <ArrowUpRight className="w-3 h-3" />
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Existing AI Productions List */}
      <section className="space-y-3">
        <h2 className="font-serif text-2xl font-medium text-[#0B0B0B]">
          Produções Salvas ({productions.length})
        </h2>
        {loading ? (
          <p className="text-sm text-[#66645E]">Carregando produções...</p>
        ) : productions.length === 0 ? (
          <div className="bg-[#FFFFFF] border border-[#0B0B0B]/12 py-12 px-6 text-center space-y-1.5">
            <p className="font-serif text-2xl text-[#0B0B0B]">
              Nenhuma produção cadastrada
            </p>
            <p className="text-xs text-[#66645E]">
              Toque em “Nova Produção” para iniciar com Source Material imutável.
            </p>
          </div>
        ) : (
          <div className="space-y-2.5">
            {productions.map((prod) => (
              <div
                key={prod.id}
                className="bg-[#FFFFFF] border border-[#0B0B0B]/12 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="min-w-0 space-y-0.5">
                  <p className="text-[11px] text-[#66645E]">
                    <span className="uppercase tracking-[0.12em] text-[#967B4F]">
                      {prod.category}
                    </span>{' '}
                    · {AI_STATUS_LABELS[prod.status]} · {prod.versions.length} versão(ões)
                  </p>
                  <p className="font-serif text-xl font-medium text-[#0B0B0B] truncate">
                    {prod.title}
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => openExisting(prod)}
                    className="min-h-[40px] px-4 bg-[#0B0B0B] text-[#F7F5F0] text-[11px] uppercase tracking-[0.12em] hover:bg-[#967B4F] cursor-pointer"
                  >
                    Abrir
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(prod)}
                    aria-label="Excluir produção"
                    className="min-h-[40px] px-3 border border-[#7A3528]/30 text-[#7A3528] hover:bg-[#7A3528]/10 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <MediaPickerModal
        open={pickerOpen}
        mediaItems={mediaItems}
        onSelect={(item) =>
          setSource((prev) => ({
            ...prev,
            mediaUrls: Array.from(new Set([...prev.mediaUrls, item.url])),
          }))
        }
        onClose={() => setPickerOpen(false)}
      />

      <ConfirmDialog
        open={deleteTarget !== null}
        title="Excluir produção?"
        description={`A produção "${deleteTarget?.title ?? ''}" será removida do módulo AI Studio.`}
        confirmLabel="Excluir"
        danger
        onConfirm={() => void confirmDelete()}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
