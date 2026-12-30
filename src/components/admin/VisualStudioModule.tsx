import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  Bookmark,
  Check,
  CheckCircle2,
  Copy,
  Download,
  Eye,
  EyeOff,
  Heart,
  Image as ImageIcon,
  Layers,
  Link2,
  MessageCircle,
  Plus,
  Redo2,
  Save,
  Send,
  ShieldAlert,
  Smartphone,
  Trash2,
  Type,
  Undo2,
} from 'lucide-react';
import type { CmsArticle, CmsEdition, CmsMediaItem } from '../../types/admin';
import { MANDATORY_DISCLAIMER } from '../../types/editorial';
import {
  INSTAGRAM_FORMAT_SPECS,
  type DisclaimerBadgeConfig,
  type InstagramFormat,
  type SitePublicationSettings,
  type VisualLayer,
  type VisualLayerType,
  type VisualProject,
  type VisualSlide,
} from '../../types/studio';
import {
  deleteVisualProject,
  getSitePublicationSettings,
  listVisualProjects,
  saveSitePublicationSettings,
  saveVisualProject,
} from '../../lib/studioService';
import {
  exportSlideToDataUrl,
  validateSlideForExport,
} from '../../lib/canvasExporter';
import { isSafeMediaUrl } from '../../lib/urlSafety';
import { RpgDisclaimerBadge } from './RpgDisclaimerBadge';
import { MediaPickerModal } from './MediaPickerModal';
import { ConfirmDialog } from './ConfirmDialog';

interface VisualStudioModuleProps {
  editions: CmsEdition[];
  articles: CmsArticle[];
  mediaItems: CmsMediaItem[];
  actor: { uid: string; email: string };
}

type StudioSubTab = 'editor' | 'promo' | 'caption' | 'preview';

function uid(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

const DEFAULT_DISCLAIMER: DisclaimerBadgeConfig = {
  position: 'bottom-center',
  textColor: '#F7F5F0',
  backgroundColor: 'rgba(11,11,11,0.82)',
  fontSize: 18,
};

function createBaseSlide(
  name = 'Slide 1',
  options?: {
    imageUrl?: string;
    headline?: string;
    subtitle?: string;
    callout?: string;
  }
): VisualSlide {
  const layers: VisualLayer[] = [];
  if (options?.imageUrl) {
    layers.push({
      id: uid('img'),
      type: 'image',
      label: 'Fotografia principal',
      text: '',
      imageUrl: options.imageUrl,
      x: 0,
      y: 0,
      width: 100,
      height: 60,
      zoom: 1,
      fontSize: 20,
      color: '#FFFFFF',
      fontFamily: 'sans',
      align: 'center',
      opacity: 1,
      visible: true,
    });
  }
  layers.push(
    {
      id: uid('logo'),
      type: 'logo',
      label: 'Logotipo MONARCH',
      text: 'MONARCH',
      x: 10,
      y: 63,
      width: 80,
      height: 8,
      fontSize: 42,
      color: '#0B0B0B',
      fontFamily: 'serif',
      align: 'center',
      opacity: 1,
      visible: true,
    },
    {
      id: uid('line'),
      type: 'line',
      label: 'Linha dourada',
      text: '',
      x: 38,
      y: 69,
      width: 24,
      height: 1,
      fontSize: 24,
      color: '#967B4F',
      fontFamily: 'sans',
      align: 'center',
      opacity: 1,
      visible: true,
    },
    {
      id: uid('head'),
      type: 'headline',
      label: 'Manchete',
      text: options?.headline ?? 'A Nova Era da Alta Editorial',
      x: 8,
      y: 72,
      width: 84,
      height: 12,
      fontSize: 54,
      color: '#0B0B0B',
      fontFamily: 'serif',
      align: 'center',
      opacity: 1,
      visible: true,
    },
    {
      id: uid('sub'),
      type: 'subtitle',
      label: 'Subtítulo',
      text:
        options?.subtitle ??
        'Moda, luxo, negócios e sociedade em narrativa fictícia.',
      x: 12,
      y: 83,
      width: 76,
      height: 7,
      fontSize: 26,
      color: '#66645E',
      fontFamily: 'sans',
      align: 'center',
      opacity: 1,
      visible: true,
    }
  );
  if (options?.callout) {
    layers.push({
      id: uid('call'),
      type: 'callout',
      label: 'Chamada',
      text: options.callout,
      x: 15,
      y: 5,
      width: 70,
      height: 5,
      fontSize: 22,
      color: '#F7F5F0',
      fontFamily: 'sans',
      align: 'center',
      opacity: 1,
      visible: true,
    });
  }

  return {
    id: uid('slide'),
    name,
    backgroundColor: '#F7F5F0',
    layers,
    disclaimer: { ...DEFAULT_DISCLAIMER },
  };
}

function createDefaultProject(actorUid: string): Omit<VisualProject, 'id' | 'createdAt' | 'updatedAt'> {
  return {
    name: 'Nova Peça Social',
    mode: 'custom',
    format: 'feed-vertical',
    caption: `Nova matéria em destaque na MONARCH Digital Magazine.\n\n${MANDATORY_DISCLAIMER}`,
    slides: [createBaseSlide('Slide 1')],
    createdBy: actorUid,
  };
}

const LAYER_LABELS: Record<VisualLayerType, string> = {
  image: 'Imagem',
  logo: 'Logotipo',
  headline: 'Manchete',
  subtitle: 'Subtítulo',
  callout: 'Chamada',
  line: 'Linha',
};

export function VisualStudioModule({
  editions,
  articles,
  mediaItems,
  actor,
}: VisualStudioModuleProps) {
  const [projects, setProjects] = useState<VisualProject[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [draft, setDraft] = useState<Omit<VisualProject, 'id' | 'createdAt' | 'updatedAt'>>(() =>
    createDefaultProject(actor.uid)
  );
  const [activeSlideIdx, setActiveSlideIdx] = useState(0);
  const [selectedLayerId, setSelectedLayerId] = useState<string>('');
  const [subTab, setSubTab] = useState<StudioSubTab>('editor');

  // Undo / Redo stacks (snapshots of slides)
  const [past, setPast] = useState<VisualSlide[][]>([]);
  const [future, setFuture] = useState<VisualSlide[][]>([]);

  // Official site settings (siteSettings/publication)
  const [siteSettings, setSiteSettings] = useState<SitePublicationSettings>({
    officialPublicUrl: '',
    instagramHandle: '',
    instagramBioCallout: '',
  });
  const [savingSettings, setSavingSettings] = useState(false);

  // UI state
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [autoSaveNote, setAutoSaveNote] = useState('');
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [exportErrors, setExportErrors] = useState<string[]>([]);
  const [exporting, setExporting] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [mediaModalOpen, setMediaModalOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<VisualProject | null>(null);
  const [deleting, setDeleting] = useState(false);

  // Promo import selectors
  const [promoEditionId, setPromoEditionId] = useState('');
  const [promoArticleId, setPromoArticleId] = useState('');

  // Dynamic preview container width measurement for RpgDisclaimerBadge scaling
  const previewContainerRef = useRef<HTMLDivElement | null>(null);
  const [previewWidth, setPreviewWidth] = useState(340);

  // Auto-save debounce guard
  const dirtyRef = useRef(false);

  const loadAll = async () => {
    setLoading(true);
    try {
      const [projList, settings] = await Promise.all([
        listVisualProjects(),
        getSitePublicationSettings(),
      ]);
      setProjects(projList);
      setSiteSettings(settings);
      if (editions[0] && !promoEditionId) setPromoEditionId(editions[0].id);
      if (articles[0] && !promoArticleId) setPromoArticleId(articles[0].id);
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Erro ao carregar o Visual Studio.',
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadAll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const el = previewContainerRef.current;
    if (!el) return;
    const update = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 0) setPreviewWidth(rect.width);
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, [subTab, draft.format, activeSlideIdx]);

  // Debounced auto-save for already-persisted projects
  useEffect(() => {
    if (!activeId || !dirtyRef.current) return;
    const timer = window.setTimeout(() => {
      setSaving(true);
      setAutoSaveNote('Salvando alterações...');
      void saveVisualProject(draft, activeId)
        .then(() => {
          dirtyRef.current = false;
          setAutoSaveNote('Salvo automaticamente');
        })
        .catch(() => {
          setAutoSaveNote('Erro ao salvar automaticamente');
        })
        .finally(() => setSaving(false));
    }, 1400);
    return () => window.clearTimeout(timer);
  }, [draft, activeId]);

  const currentSlide: VisualSlide =
    draft.slides[activeSlideIdx] ?? draft.slides[0] ?? createBaseSlide('Slide 1');
  const formatSpec = INSTAGRAM_FORMAT_SPECS[draft.format];
  const selectedLayer = currentSlide.layers.find((l) => l.id === selectedLayerId) ?? null;

  const liveValidation = useMemo(
    () => validateSlideForExport(currentSlide, draft.format),
    [currentSlide, draft.format]
  );

  const pushHistory = (nextSlides: VisualSlide[]) => {
    setPast((prev) => [...prev.slice(-24), draft.slides]);
    setFuture([]);
    dirtyRef.current = true;
    setAutoSaveNote('Alterações pendentes...');
    setDraft((prev) => ({ ...prev, slides: nextSlides }));
  };

  const handleUndo = () => {
    if (past.length === 0) return;
    const previous = past[past.length - 1];
    setPast((p) => p.slice(0, -1));
    setFuture((f) => [draft.slides, ...f.slice(0, 24)]);
    dirtyRef.current = true;
    setDraft((prev) => ({ ...prev, slides: previous }));
  };

  const handleRedo = () => {
    if (future.length === 0) return;
    const next = future[0];
    setFuture((f) => f.slice(1));
    setPast((p) => [...p.slice(-24), draft.slides]);
    dirtyRef.current = true;
    setDraft((prev) => ({ ...prev, slides: next }));
  };

  const updateCurrentSlide = (updater: (slide: VisualSlide) => VisualSlide) => {
    const nextSlides = draft.slides.map((s, idx) =>
      idx === activeSlideIdx ? updater(s) : s
    );
    pushHistory(nextSlides);
  };

  const updateLayer = (layerId: string, patch: Partial<VisualLayer>) => {
    updateCurrentSlide((s) => ({
      ...s,
      layers: s.layers.map((l) => (l.id === layerId ? { ...l, ...patch } : l)),
    }));
  };

  const addLayer = (type: VisualLayerType) => {
    const id = uid(type);
    const base: VisualLayer = {
      id,
      type,
      label: LAYER_LABELS[type],
      text:
        type === 'logo'
          ? 'MONARCH'
          : type === 'headline'
            ? 'Nova Manchete'
            : type === 'subtitle'
              ? 'Subtítulo complementar'
              : type === 'callout'
                ? 'EDIÇÃO ESPECIAL'
                : '',
      imageUrl: type === 'image' ? mediaItems[0]?.url ?? '' : undefined,
      x: type === 'image' ? 0 : type === 'line' ? 35 : 10,
      y: type === 'image' ? 0 : type === 'line' ? 50 : 20,
      width: type === 'image' ? 100 : type === 'line' ? 30 : 80,
      height: type === 'image' ? 50 : type === 'line' ? 1 : 10,
      zoom: type === 'image' ? 1 : undefined,
      fontSize:
        type === 'headline' ? 50 : type === 'logo' ? 40 : type === 'subtitle' ? 26 : 22,
      color: type === 'line' ? '#967B4F' : '#0B0B0B',
      fontFamily: type === 'headline' || type === 'logo' ? 'serif' : 'sans',
      align: 'center',
      opacity: 1,
      visible: true,
    };
    updateCurrentSlide((s) => ({ ...s, layers: [...s.layers, base] }));
    setSelectedLayerId(id);
  };

  const duplicateLayer = (layerId: string) => {
    const target = currentSlide.layers.find((l) => l.id === layerId);
    if (!target) return;
    const copy: VisualLayer = {
      ...target,
      id: uid(target.type),
      label: `${target.label} (cópia)`,
      y: Math.min(82, target.y + 4),
    };
    updateCurrentSlide((s) => ({ ...s, layers: [...s.layers, copy] }));
    setSelectedLayerId(copy.id);
  };

  const moveLayer = (index: number, delta: -1 | 1) => {
    const nextIdx = index + delta;
    if (nextIdx < 0 || nextIdx >= currentSlide.layers.length) return;
    updateCurrentSlide((s) => {
      const next = [...s.layers];
      const [moved] = next.splice(index, 1);
      next.splice(nextIdx, 0, moved);
      return { ...s, layers: next };
    });
  };

  const removeLayer = (layerId: string) => {
    updateCurrentSlide((s) => ({
      ...s,
      layers: s.layers.filter((l) => l.id !== layerId),
    }));
    if (selectedLayerId === layerId) setSelectedLayerId('');
  };

  // Carousel Slide Controls
  const addSlide = () => {
    if (draft.slides.length >= 10) return;
    const nextSlide = createBaseSlide(`Slide ${draft.slides.length + 1}`);
    const nextSlides = [...draft.slides, nextSlide];
    pushHistory(nextSlides);
    setActiveSlideIdx(nextSlides.length - 1);
    setSelectedLayerId('');
  };

  const duplicateSlide = (idx: number) => {
    if (draft.slides.length >= 10) return;
    const source = draft.slides[idx];
    const cloned: VisualSlide = {
      ...source,
      id: uid('slide'),
      name: `${source.name} (cópia)`,
      layers: source.layers.map((l) => ({ ...l, id: uid(l.type) })),
      disclaimer: { ...source.disclaimer },
    };
    const nextSlides = [...draft.slides];
    nextSlides.splice(idx + 1, 0, cloned);
    pushHistory(nextSlides);
    setActiveSlideIdx(idx + 1);
  };

  const moveSlide = (idx: number, delta: -1 | 1) => {
    const target = idx + delta;
    if (target < 0 || target >= draft.slides.length) return;
    const nextSlides = [...draft.slides];
    const [moved] = nextSlides.splice(idx, 1);
    nextSlides.splice(target, 0, moved);
    pushHistory(nextSlides);
    setActiveSlideIdx(target);
  };

  const removeSlide = (idx: number) => {
    if (draft.slides.length <= 1) return;
    const nextSlides = draft.slides.filter((_, i) => i !== idx);
    pushHistory(nextSlides);
    setActiveSlideIdx(Math.max(0, idx - 1));
    setSelectedLayerId('');
  };

  // Project CRUD
  const handleSelectProject = (project: VisualProject) => {
    dirtyRef.current = false;
    setActiveId(project.id);
    setDraft({
      name: project.name,
      mode: project.mode,
      format: project.format,
      linkedEditionId: project.linkedEditionId,
      linkedArticleId: project.linkedArticleId,
      caption: project.caption,
      slides: project.slides.length > 0 ? project.slides : [createBaseSlide('Slide 1')],
      createdBy: project.createdBy,
    });
    setActiveSlideIdx(0);
    setSelectedLayerId('');
    setPast([]);
    setFuture([]);
    setAutoSaveNote('');
    setExportErrors([]);
    setFeedback(null);
  };

  const handleNewProject = () => {
    dirtyRef.current = false;
    setActiveId(null);
    setDraft(createDefaultProject(actor.uid));
    setActiveSlideIdx(0);
    setSelectedLayerId('');
    setPast([]);
    setFuture([]);
    setAutoSaveNote('');
    setExportErrors([]);
    setFeedback(null);
  };

  const handleSaveProject = async () => {
    setSaving(true);
    setFeedback(null);
    try {
      const savedId = await saveVisualProject(draft, activeId ?? undefined);
      dirtyRef.current = false;
      setActiveId(savedId);
      setAutoSaveNote('Salvo no Firestore');
      setFeedback({ type: 'ok', text: 'Projeto visual salvo com sucesso.' });
      const refreshed = await listVisualProjects();
      setProjects(refreshed);
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Erro ao salvar projeto visual.',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteVisualProject(deleteTarget.id);
      if (activeId === deleteTarget.id) handleNewProject();
      const refreshed = await listVisualProjects();
      setProjects(refreshed);
      setDeleteTarget(null);
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Erro ao excluir projeto.',
      });
    } finally {
      setDeleting(false);
    }
  };

  // Sub-tool: Cover Promotion (never modifies original edition)
  const importCoverPromotion = () => {
    const edition = editions.find((e) => e.id === promoEditionId);
    if (!edition) return;
    const promoSlide = createBaseSlide(`Capa Ed. ${edition.number}`, {
      imageUrl: edition.coverImage || edition.coverConfig?.imageUrl || '',
      headline: edition.coverConfig?.headline || edition.title,
      subtitle: `${edition.dateLabel} · Edição ${edition.number}`,
      callout: 'MONARCH COVER PROMOTION',
    });
    dirtyRef.current = true;
    setDraft((prev) => ({
      ...prev,
      name: `Divulgação Capa — Ed. ${edition.number}`,
      mode: 'cover-promo',
      linkedEditionId: edition.id,
      caption:
        edition.instagramCaption ||
        `MONARCH — Edição ${edition.number}: ${edition.title}.\nFolheie a versão interativa no link da bio.\n\n${MANDATORY_DISCLAIMER}`,
      slides: [promoSlide],
    }));
    setActiveSlideIdx(0);
    setPast([]);
    setFuture([]);
    setSubTab('editor');
    setFeedback({
      type: 'ok',
      text: 'Capa importada em cópia promocional. A capa original da edição permanece intacta.',
    });
  };

  // Sub-tool: Editorial Promotion (pulls registered article)
  const importEditorialPromotion = () => {
    const article = articles.find((a) => a.id === promoArticleId);
    if (!article) return;
    const promoSlide = createBaseSlide(`Matéria — ${article.category}`, {
      imageUrl: article.image || '',
      headline: article.title,
      subtitle: article.subtitle || article.excerpt,
      callout: article.category,
    });
    dirtyRef.current = true;
    setDraft((prev) => ({
      ...prev,
      name: `Divulgação — ${article.title.slice(0, 40)}`,
      mode: 'editorial-promo',
      linkedArticleId: article.id,
      caption: `${article.title}\n${article.excerpt}\n\nLeia na íntegra em ${
        siteSettings.officialPublicUrl || 'nosso site oficial (link na bio)'
      }.\n\n${MANDATORY_DISCLAIMER}`,
      slides: [promoSlide],
    }));
    setActiveSlideIdx(0);
    setPast([]);
    setFuture([]);
    setSubTab('editor');
    setFeedback({
      type: 'ok',
      text: 'Dados da matéria importados para o editor em camadas.',
    });
  };

  // Save siteSettings/publication
  const handleSaveSiteSettings = async () => {
    setSavingSettings(true);
    setFeedback(null);
    try {
      await saveSitePublicationSettings(siteSettings);
      setFeedback({
        type: 'ok',
        text: 'Link público oficial salvo em siteSettings/publication.',
      });
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Erro ao salvar configurações.',
      });
    } finally {
      setSavingSettings(false);
    }
  };

  // Export real PNG / JPG locally via HTML5 Canvas
  const handleExport = async (mimeType: 'image/png' | 'image/jpeg') => {
    setExporting(true);
    setExportErrors([]);
    try {
      const result = await exportSlideToDataUrl(currentSlide, draft.format, mimeType);
      if (!result.validation.valid || !result.dataUrl) {
        setExportErrors(result.validation.errors);
        setFeedback({
          type: 'err',
          text: 'Exportação bloqueada pelas validações editoriais.',
        });
        return;
      }
      const ext = mimeType === 'image/jpeg' ? 'jpg' : 'png';
      const safeName = (draft.name || 'monarch-post')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '');
      const a = document.createElement('a');
      a.href = result.dataUrl;
      a.download = `${safeName}-slide-${activeSlideIdx + 1}-${formatSpec.width}x${formatSpec.height}.${ext}`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setFeedback({
        type: 'ok',
        text: `Arquivo ${ext.toUpperCase()} exportado em ${formatSpec.width}×${formatSpec.height}px.`,
      });
    } finally {
      setExporting(false);
    }
  };

  const handleCopy = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      window.setTimeout(() => setCopiedKey(null), 1800);
    } catch {
      setFeedback({ type: 'err', text: 'Não foi possível copiar automaticamente.' });
    }
  };

  const previewScale = previewWidth / formatSpec.width;

  return (
    <div className="space-y-6">
      {/* Header */}
      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-[#0B0B0B]/12">
        <div className="space-y-1">
          <p className="text-[11px] uppercase tracking-[0.18em] text-[#967B4F]">
            Produção Social &amp; Exportação Local
          </p>
          <h1 className="font-serif text-3xl sm:text-4xl font-medium text-[#0B0B0B]">
            MONARCH Visual Studio &amp; Instagram
          </h1>
          <p className="text-sm text-[#66645E]">
            Editor em camadas com aviso RPG obrigatório não removível e exportação
            PNG/JPG em 1080px direto no navegador.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleNewProject}
            className="inline-flex items-center gap-1.5 min-h-[42px] px-4 border border-[#0B0B0B]/25 text-xs uppercase tracking-[0.12em] hover:border-[#0B0B0B] cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" strokeWidth={1.5} />
            Novo Projeto
          </button>
          <button
            type="button"
            onClick={() => void handleSaveProject()}
            disabled={saving}
            className="inline-flex items-center gap-1.5 min-h-[42px] px-4 bg-[#0B0B0B] text-[#F7F5F0] text-xs uppercase tracking-[0.12em] hover:bg-[#967B4F] disabled:opacity-50 cursor-pointer"
          >
            <Save className="w-3.5 h-3.5" strokeWidth={1.5} />
            {saving ? 'Salvando...' : 'Salvar Projeto'}
          </button>
        </div>
      </header>

      {feedback && (
        <div
          role="status"
          className={`p-3.5 border text-xs flex items-start gap-2.5 ${
            feedback.type === 'ok'
              ? 'bg-[#EFECE5] border-[#967B4F]/45 text-[#0B0B0B]'
              : 'bg-[#EFECE5] border-[#7A3528]/40 text-[#7A3528]'
          }`}
        >
          {feedback.type === 'ok' ? (
            <CheckCircle2 className="w-4 h-4 text-[#967B4F] shrink-0 mt-0.5" strokeWidth={1.5} />
          ) : (
            <AlertTriangle className="w-4 h-4 text-[#7A3528] shrink-0 mt-0.5" strokeWidth={1.5} />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      {/* Sub-navigation */}
      <nav className="flex flex-wrap gap-1 border-b border-[#0B0B0B]/12 pb-3">
        {(
          [
            { id: 'editor', label: 'Editor em Camadas' },
            { id: 'promo', label: 'Cover & Editorial Promo' },
            { id: 'caption', label: 'Legenda & Link da Bio' },
            { id: 'preview', label: 'Prévia Instagram & Guia' },
          ] as Array<{ id: StudioSubTab; label: string }>
        ).map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setSubTab(t.id)}
            className={`min-h-[40px] px-4 text-xs uppercase tracking-[0.12em] border transition-colors cursor-pointer ${
              subTab === t.id
                ? 'bg-[#0B0B0B] text-[#F7F5F0] border-[#0B0B0B]'
                : 'bg-[#FFFFFF] text-[#66645E] border-[#0B0B0B]/15 hover:text-[#0B0B0B]'
            }`}
          >
            {t.label}
          </button>
        ))}
      </nav>

      {/* Main Split: Saved Projects Strip + Active Workspace */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Saved Projects List (left on xl) */}
        <aside className="xl:col-span-3 space-y-3 bg-[#FFFFFF] border border-[#0B0B0B]/12 p-4">
          <div className="flex items-center justify-between">
            <h2 className="text-[11px] uppercase tracking-[0.16em] text-[#66645E]">
              Projetos Salvos ({projects.length})
            </h2>
            {autoSaveNote && (
              <span className="text-[10px] text-[#967B4F]">{autoSaveNote}</span>
            )}
          </div>

          {loading ? (
            <p className="text-xs text-[#66645E] py-4">Carregando projetos...</p>
          ) : projects.length === 0 ? (
            <p className="text-xs text-[#66645E] py-4">
              Nenhum projeto salvo ainda. Edite o modelo ao lado e clique em Salvar.
            </p>
          ) : (
            <ul className="divide-y divide-[#0B0B0B]/10 max-h-[300px] xl:max-h-[560px] overflow-y-auto">
              {projects.map((p) => {
                const isSelected = p.id === activeId;
                return (
                  <li key={p.id} className="py-2.5 flex items-start justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => handleSelectProject(p)}
                      className="text-left min-w-0 flex-1 cursor-pointer"
                    >
                      <p
                        className={`text-sm truncate ${
                          isSelected
                            ? 'font-semibold text-[#967B4F]'
                            : 'text-[#0B0B0B]'
                        }`}
                      >
                        {p.name}
                      </p>
                      <p className="text-[11px] text-[#66645E]">
                        {INSTAGRAM_FORMAT_SPECS[p.format].label} · {p.slides.length}{' '}
                        slide(s)
                      </p>
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(p)}
                      aria-label={`Excluir ${p.name}`}
                      className="w-9 h-9 inline-flex items-center justify-center text-[#66645E] hover:text-[#7A3528] cursor-pointer shrink-0"
                    >
                      <Trash2 className="w-3.5 h-3.5" strokeWidth={1.5} />
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </aside>

        {/* Workspace Column */}
        <section className="xl:col-span-9 space-y-6">
          {/* Sub-tab: Cover & Editorial Promo */}
          {subTab === 'promo' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div className="bg-[#FFFFFF] border border-[#0B0B0B]/12 p-5 space-y-4">
                <div className="space-y-1">
                  <p className="text-[10px] uppercase tracking-[0.16em] text-[#967B4F]">
                    Subferramenta
                  </p>
                  <h2 className="font-serif text-2xl">MONARCH Cover Promotion</h2>
                  <p className="text-xs text-[#66645E] leading-relaxed">
                    Importa a capa oficial de uma edição para divulgação no Instagram
                    sem alterar a capa original.
                  </p>
                </div>
                <label className="block space-y-1.5">
                  <span className="text-[11px] uppercase tracking-[0.12em] text-[#66645E]">
                    Selecionar edição
                  </span>
                  <select
                    value={promoEditionId}
                    onChange={(e) => setPromoEditionId(e.target.value)}
                    className="w-full min-h-[44px] px-3 bg-[#F7F5F0] border border-[#0B0B0B]/20 text-sm"
                  >
                    {editions.length === 0 && <option value="">Nenhuma edição cadastrada</option>}
                    {editions.map((e) => (
                      <option key={e.id} value={e.id}>
                        Ed. {e.number} — {e.title}
                      </option>
                    ))}
                  </select>
                </label>
                <button
                  type="button"
                  disabled={!promoEditionId}
                  onClick={importCoverPromotion}
                  className="w-full min-h-[44px] bg-[#0B0B0B] text-[#F7F5F0] text-xs uppercase tracking-[0.12em] hover:bg-[#967B4F] disabled:opacity-45 cursor-pointer"
                >
                  Criar Cópia Promocional da Capa
                </button>
              </div>

              <div className="bg-[#FFFFFF] border border-[#0B0B0B]/12 p-5 space-y-4">
                <div className="space-y-1">
                  <p className="text-[10px] uppercase tracking-[0.16em] text-[#967B4F]">
                    Subferramenta
                  </p>
                  <h2 className="font-serif text-2xl">Editorial Promotion</h2>
                  <p className="text-xs text-[#66645E] leading-relaxed">
                    Puxa manchete, subtítulo, editoria e imagem de uma matéria já
                    cadastrada em Articles.
                  </p>
                </div>
                <label className="block space-y-1.5">
                  <span className="text-[11px] uppercase tracking-[0.12em] text-[#66645E]">
                    Selecionar matéria
                  </span>
                  <select
                    value={promoArticleId}
                    onChange={(e) => setPromoArticleId(e.target.value)}
                    className="w-full min-h-[44px] px-3 bg-[#F7F5F0] border border-[#0B0B0B]/20 text-sm"
                  >
                    {articles.length === 0 && <option value="">Nenhuma matéria cadastrada</option>}
                    {articles.map((a) => (
                      <option key={a.id} value={a.id}>
                        [{a.category}] {a.title}
                      </option>
                    ))}
                  </select>
                </label>
                <button
                  type="button"
                  disabled={!promoArticleId}
                  onClick={importEditorialPromotion}
                  className="w-full min-h-[44px] bg-[#0B0B0B] text-[#F7F5F0] text-xs uppercase tracking-[0.12em] hover:bg-[#967B4F] disabled:opacity-45 cursor-pointer"
                >
                  Importar Matéria para o Editor
                </button>
              </div>
            </div>
          )}

          {/* Sub-tab: Caption Studio + Official Bio Link */}
          {subTab === 'caption' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div className="bg-[#FFFFFF] border border-[#0B0B0B]/12 p-5 space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="font-serif text-2xl">Instagram Caption Studio</h2>
                  <button
                    type="button"
                    onClick={() => void handleCopy('caption', draft.caption)}
                    className="inline-flex items-center gap-1.5 min-h-[38px] px-3 border border-[#0B0B0B]/20 text-[11px] uppercase tracking-[0.1em] hover:border-[#0B0B0B] cursor-pointer"
                  >
                    {copiedKey === 'caption' ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-[#967B4F]" /> Copiado
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" /> Copiar
                      </>
                    )}
                  </button>
                </div>
                <textarea
                  rows={8}
                  value={draft.caption}
                  onChange={(e) => {
                    dirtyRef.current = true;
                    setDraft((prev) => ({ ...prev, caption: e.target.value }));
                  }}
                  className="w-full p-3 bg-[#F7F5F0] border border-[#0B0B0B]/20 text-sm leading-relaxed focus:border-[#967B4F] focus:outline-none"
                />
                {!draft.caption.includes(MANDATORY_DISCLAIMER) && (
                  <button
                    type="button"
                    onClick={() => {
                      dirtyRef.current = true;
                      setDraft((prev) => ({
                        ...prev,
                        caption: `${prev.caption.trim()}\n\n${MANDATORY_DISCLAIMER}`,
                      }));
                    }}
                    className="inline-flex items-center gap-2 min-h-[40px] px-3.5 border border-[#967B4F] text-xs uppercase tracking-[0.1em] text-[#967B4F] hover:bg-[#967B4F] hover:text-[#FFFFFF] cursor-pointer"
                  >
                    <ShieldAlert className="w-3.5 h-3.5" /> Inserir aviso obrigatório RPG
                  </button>
                )}
              </div>

              <div className="bg-[#FFFFFF] border border-[#0B0B0B]/12 p-5 space-y-4">
                <div className="space-y-1">
                  <p className="text-[10px] uppercase tracking-[0.16em] text-[#967B4F]">
                    siteSettings/publication
                  </p>
                  <h2 className="font-serif text-2xl">Link Público Oficial da Bio</h2>
                  <p className="text-xs text-[#66645E]">
                    Único documento com leitura pública das configurações. Utilizado
                    também no relatório de auditoria pré-lançamento.
                  </p>
                </div>

                <label className="block space-y-1">
                  <span className="text-[11px] uppercase tracking-[0.12em] text-[#66645E]">
                    URL pública oficial
                  </span>
                  <div className="flex gap-2">
                    <input
                      type="url"
                      placeholder="https://monarch.exemplo.com"
                      value={siteSettings.officialPublicUrl}
                      onChange={(e) =>
                        setSiteSettings((prev) => ({
                          ...prev,
                          officialPublicUrl: e.target.value,
                        }))
                      }
                      className="flex-1 min-h-[44px] px-3 bg-[#F7F5F0] border border-[#0B0B0B]/20 text-sm"
                    />
                    <button
                      type="button"
                      disabled={!siteSettings.officialPublicUrl}
                      onClick={() => void handleCopy('bio-url', siteSettings.officialPublicUrl)}
                      className="w-11 min-h-[44px] border border-[#0B0B0B]/20 inline-flex items-center justify-center cursor-pointer disabled:opacity-40"
                      aria-label="Copiar link oficial"
                    >
                      {copiedKey === 'bio-url' ? (
                        <Check className="w-4 h-4 text-[#967B4F]" />
                      ) : (
                        <Link2 className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                </label>

                <label className="block space-y-1">
                  <span className="text-[11px] uppercase tracking-[0.12em] text-[#66645E]">
                    Perfil @ do Instagram
                  </span>
                  <input
                    type="text"
                    placeholder="@monarch.magazine.rpg"
                    value={siteSettings.instagramHandle}
                    onChange={(e) =>
                      setSiteSettings((prev) => ({
                        ...prev,
                        instagramHandle: e.target.value,
                      }))
                    }
                    className="w-full min-h-[44px] px-3 bg-[#F7F5F0] border border-[#0B0B0B]/20 text-sm"
                  />
                </label>

                <label className="block space-y-1">
                  <span className="text-[11px] uppercase tracking-[0.12em] text-[#66645E]">
                    Chamada da Bio
                  </span>
                  <input
                    type="text"
                    placeholder="Edição atual disponível — Revista digital fictícia (RPG)"
                    value={siteSettings.instagramBioCallout}
                    onChange={(e) =>
                      setSiteSettings((prev) => ({
                        ...prev,
                        instagramBioCallout: e.target.value,
                      }))
                    }
                    className="w-full min-h-[44px] px-3 bg-[#F7F5F0] border border-[#0B0B0B]/20 text-sm"
                  />
                </label>

                <button
                  type="button"
                  disabled={savingSettings}
                  onClick={() => void handleSaveSiteSettings()}
                  className="w-full min-h-[44px] bg-[#0B0B0B] text-[#F7F5F0] text-xs uppercase tracking-[0.12em] hover:bg-[#967B4F] disabled:opacity-50 cursor-pointer"
                >
                  {savingSettings ? 'Salvando...' : 'Salvar Link Público Oficial'}
                </button>
              </div>
            </div>
          )}

          {/* Sub-tab: Realistic Instagram Preview + Manual Guide */}
          {subTab === 'preview' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
              {/* Realistic Phone Frame */}
              <div className="mx-auto w-full max-w-[360px] bg-[#FFFFFF] border border-[#0B0B0B]/20 shadow-sm">
                <div className="px-3.5 py-2.5 flex items-center justify-between border-b border-[#0B0B0B]/10">
                  <div className="flex items-center gap-2">
                    <div className="w-7 h-7 bg-[#0B0B0B] text-[#F7F5F0] font-serif text-xs flex items-center justify-center">
                      M
                    </div>
                    <span className="text-xs font-semibold text-[#0B0B0B]">
                      {siteSettings.instagramHandle || '@monarch.digital'}
                    </span>
                  </div>
                  <span className="text-[10px] uppercase tracking-[0.1em] text-[#66645E]">
                    Prévia {formatSpec.ratioLabel}
                  </span>
                </div>

                {/* Canvas Snapshot */}
                <div
                  ref={previewContainerRef}
                  className="relative w-full overflow-hidden"
                  style={{
                    aspectRatio: `${formatSpec.width} / ${formatSpec.height}`,
                    backgroundColor: currentSlide.backgroundColor || '#F7F5F0',
                  }}
                >
                  {currentSlide.layers
                    .filter((l) => l.visible)
                    .map((layer) => (
                      <div
                        key={layer.id}
                        className="absolute overflow-hidden"
                        style={{
                          left: `${layer.x}%`,
                          top: `${layer.y}%`,
                          width: `${layer.width}%`,
                          height:
                            layer.type === 'image'
                              ? `${layer.height}%`
                              : layer.type === 'line'
                                ? `${Math.max(2, layer.fontSize / 12)}px`
                                : 'auto',
                          opacity: layer.opacity,
                          backgroundColor:
                            layer.type === 'line' ? layer.color : undefined,
                          color: layer.type !== 'line' ? layer.color : undefined,
                          textAlign: layer.align,
                          fontFamily:
                            layer.fontFamily === 'serif'
                              ? '"Cormorant Garamond", Georgia, serif'
                              : '"Plus Jakarta Sans", system-ui, sans-serif',
                          fontStyle: layer.italic ? 'italic' : 'normal',
                          fontSize:
                            layer.type !== 'image' && layer.type !== 'line'
                              ? `${Math.max(8, layer.fontSize * previewScale)}px`
                              : undefined,
                          lineHeight: 1.18,
                        }}
                      >
                        {layer.type === 'image' && layer.imageUrl && isSafeMediaUrl(layer.imageUrl) && (
                          <img
                            src={layer.imageUrl}
                            alt={layer.label}
                            className="w-full h-full object-cover"
                            style={{ transform: `scale(${layer.zoom ?? 1})` }}
                          />
                        )}
                        {layer.type !== 'image' && layer.type !== 'line' && (
                          <span>{layer.text}</span>
                        )}
                      </div>
                    ))}
                  <RpgDisclaimerBadge
                    config={currentSlide.disclaimer}
                    previewScale={previewScale}
                  />
                </div>

                {/* Instagram UI Chrome */}
                <div className="p-3.5 space-y-2">
                  <div className="flex items-center justify-between text-[#0B0B0B]">
                    <div className="flex items-center gap-3.5">
                      <Heart className="w-5 h-5" strokeWidth={1.5} />
                      <MessageCircle className="w-5 h-5" strokeWidth={1.5} />
                      <Send className="w-5 h-5" strokeWidth={1.5} />
                    </div>
                    <Bookmark className="w-5 h-5" strokeWidth={1.5} />
                  </div>
                  <p className="text-xs leading-relaxed text-[#0B0B0B] whitespace-pre-line">
                    <span className="font-semibold mr-1.5">
                      {siteSettings.instagramHandle || 'monarch.digital'}
                    </span>
                    {draft.caption}
                  </p>
                </div>
              </div>

              {/* Manual Posting Guide (NO fake auto-posting or password requests) */}
              <div className="bg-[#FFFFFF] border border-[#0B0B0B]/12 p-5 sm:p-6 space-y-4">
                <div className="flex items-center gap-2 text-[#967B4F]">
                  <Smartphone className="w-4 h-4" strokeWidth={1.5} />
                  <span className="text-[11px] uppercase tracking-[0.16em]">
                    Guia Manual Seguro
                  </span>
                </div>
                <h2 className="font-serif text-2xl">
                  Como publicar manualmente no Instagram
                </h2>
                <p className="text-xs text-[#66645E] leading-relaxed">
                  Por segurança, a MONARCH nunca solicita sua senha do Instagram e
                  não executa postagem automática simulada.
                </p>
                <ol className="space-y-2.5 text-xs text-[#0B0B0B] leading-relaxed list-decimal list-inside">
                  <li>
                    Exporte cada slide no formato exato (1080px) em PNG ou JPG pela
                    aba <strong>Editor em Camadas</strong>.
                  </li>
                  <li>
                    Confirme que o selo{' '}
                    <strong>&ldquo;{MANDATORY_DISCLAIMER}&rdquo;</strong> está legível
                    no celular.
                  </li>
                  <li>
                    Copie a legenda revisada na aba{' '}
                    <strong>Legenda &amp; Link da Bio</strong>.
                  </li>
                  <li>
                    Abra o aplicativo oficial do Instagram, selecione os slides na
                    ordem e publique manualmente.
                  </li>
                  <li>
                    Atualize o link da bio com o endereço salvo em{' '}
                    <code>siteSettings/publication</code>.
                  </li>
                </ol>
                <div className="pt-3 border-t border-[#0B0B0B]/10 flex flex-wrap gap-2">
                  <button
                    type="button"
                    disabled={exporting}
                    onClick={() => void handleExport('image/png')}
                    className="inline-flex items-center gap-1.5 min-h-[42px] px-4 bg-[#0B0B0B] text-[#F7F5F0] text-xs uppercase tracking-[0.12em] hover:bg-[#967B4F] cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" /> Exportar PNG
                  </button>
                  <button
                    type="button"
                    disabled={exporting}
                    onClick={() => void handleExport('image/jpeg')}
                    className="inline-flex items-center gap-1.5 min-h-[42px] px-4 border border-[#0B0B0B] text-xs uppercase tracking-[0.12em] hover:bg-[#EFECE5] cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" /> Exportar JPG
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Sub-tab: Full Layered Editor */}
          {subTab === 'editor' && (
            <div className="space-y-5">
              {/* Top Controls Bar */}
              <div className="bg-[#FFFFFF] border border-[#0B0B0B]/12 p-4 flex flex-col md:flex-row gap-3 md:items-end justify-between">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 flex-1">
                  <label className="space-y-1">
                    <span className="text-[10px] uppercase tracking-[0.14em] text-[#66645E]">
                      Nome do projeto
                    </span>
                    <input
                      type="text"
                      value={draft.name}
                      onChange={(e) => {
                        dirtyRef.current = true;
                        setDraft((prev) => ({ ...prev, name: e.target.value }));
                      }}
                      className="w-full min-h-[42px] px-3 bg-[#F7F5F0] border border-[#0B0B0B]/20 text-sm"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="text-[10px] uppercase tracking-[0.14em] text-[#66645E]">
                      Formato Instagram
                    </span>
                    <select
                      value={draft.format}
                      onChange={(e) => {
                        dirtyRef.current = true;
                        setDraft((prev) => ({
                          ...prev,
                          format: e.target.value as InstagramFormat,
                        }));
                      }}
                      className="w-full min-h-[42px] px-3 bg-[#F7F5F0] border border-[#0B0B0B]/20 text-sm"
                    >
                      {(Object.keys(INSTAGRAM_FORMAT_SPECS) as InstagramFormat[]).map(
                        (fmt) => (
                          <option key={fmt} value={fmt}>
                            {INSTAGRAM_FORMAT_SPECS[fmt].label} (
                            {INSTAGRAM_FORMAT_SPECS[fmt].width}×
                            {INSTAGRAM_FORMAT_SPECS[fmt].height})
                          </option>
                        )
                      )}
                    </select>
                  </label>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={handleUndo}
                    disabled={past.length === 0}
                    aria-label="Desfazer"
                    className="w-10 h-[42px] border border-[#0B0B0B]/20 inline-flex items-center justify-center disabled:opacity-35 cursor-pointer"
                  >
                    <Undo2 className="w-4 h-4" strokeWidth={1.5} />
                  </button>
                  <button
                    type="button"
                    onClick={handleRedo}
                    disabled={future.length === 0}
                    aria-label="Refazer"
                    className="w-10 h-[42px] border border-[#0B0B0B]/20 inline-flex items-center justify-center disabled:opacity-35 cursor-pointer"
                  >
                    <Redo2 className="w-4 h-4" strokeWidth={1.5} />
                  </button>
                  <button
                    type="button"
                    disabled={exporting}
                    onClick={() => void handleExport('image/png')}
                    className="inline-flex items-center gap-1.5 min-h-[42px] px-3.5 bg-[#0B0B0B] text-[#F7F5F0] text-xs uppercase tracking-[0.11em] hover:bg-[#967B4F] cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" /> PNG
                  </button>
                  <button
                    type="button"
                    disabled={exporting}
                    onClick={() => void handleExport('image/jpeg')}
                    className="inline-flex items-center gap-1.5 min-h-[42px] px-3.5 border border-[#0B0B0B] text-xs uppercase tracking-[0.11em] hover:bg-[#EFECE5] cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" /> JPG
                  </button>
                </div>
              </div>

              {/* Validation blockers */}
              {(!liveValidation.valid || exportErrors.length > 0) && (
                <div
                  role="alert"
                  className="p-4 bg-[#EFECE5] border border-[#7A3528]/40 space-y-1.5 text-xs text-[#7A3528]"
                >
                  <p className="font-semibold uppercase tracking-[0.1em]">
                    Exportação bloqueada — corrija os alertas antes de baixar:
                  </p>
                  <ul className="list-disc list-inside space-y-0.5">
                    {(exportErrors.length > 0
                      ? exportErrors
                      : liveValidation.errors
                    ).map((msg, i) => (
                      <li key={i}>{msg}</li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Carousel Slides Bar */}
              <div className="bg-[#FFFFFF] border border-[#0B0B0B]/12 p-3.5 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] uppercase tracking-[0.14em] text-[#66645E]">
                    Slides ({draft.slides.length}/10)
                  </span>
                  <button
                    type="button"
                    onClick={addSlide}
                    disabled={draft.slides.length >= 10}
                    className="inline-flex items-center gap-1 min-h-[36px] px-3 border border-[#0B0B0B]/20 text-[11px] uppercase tracking-[0.1em] hover:border-[#0B0B0B] disabled:opacity-40 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" /> Adicionar slide
                  </button>
                </div>
                <div className="flex flex-wrap gap-2">
                  {draft.slides.map((s, idx) => (
                    <div
                      key={s.id}
                      className={`inline-flex items-center border ${
                        idx === activeSlideIdx
                          ? 'border-[#0B0B0B] bg-[#0B0B0B] text-[#F7F5F0]'
                          : 'border-[#0B0B0B]/15 bg-[#F7F5F0] text-[#0B0B0B]'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => {
                          setActiveSlideIdx(idx);
                          setSelectedLayerId('');
                        }}
                        className="px-3 min-h-[36px] text-xs cursor-pointer"
                      >
                        {idx + 1}. {s.name}
                      </button>
                      {idx === activeSlideIdx && (
                        <div className="flex items-center pr-1 gap-0.5">
                          <button
                            type="button"
                            onClick={() => moveSlide(idx, -1)}
                            disabled={idx === 0}
                            aria-label="Mover slide antes"
                            className="p-1 disabled:opacity-30 cursor-pointer"
                          >
                            <ArrowUp className="w-3 h-3 -rotate-90" />
                          </button>
                          <button
                            type="button"
                            onClick={() => moveSlide(idx, 1)}
                            disabled={idx === draft.slides.length - 1}
                            aria-label="Mover slide depois"
                            className="p-1 disabled:opacity-30 cursor-pointer"
                          >
                            <ArrowDown className="w-3 h-3 -rotate-90" />
                          </button>
                          <button
                            type="button"
                            onClick={() => duplicateSlide(idx)}
                            aria-label="Duplicar slide"
                            className="p-1 cursor-pointer"
                          >
                            <Copy className="w-3 h-3" />
                          </button>
                          {draft.slides.length > 1 && (
                            <button
                              type="button"
                              onClick={() => removeSlide(idx)}
                              aria-label="Remover slide"
                              className="p-1 cursor-pointer"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              {/* Editor Grid: Live Canvas + Layers & Inspector */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
                {/* Live Preview */}
                <div className="lg:col-span-6 space-y-3">
                  <div
                    ref={previewContainerRef}
                    className="relative w-full mx-auto max-w-[420px] border border-[#0B0B0B]/20 overflow-hidden shadow-sm"
                    style={{
                      aspectRatio: `${formatSpec.width} / ${formatSpec.height}`,
                      backgroundColor: currentSlide.backgroundColor || '#F7F5F0',
                    }}
                  >
                    {currentSlide.layers
                      .filter((l) => l.visible)
                      .map((layer) => {
                        const active = layer.id === selectedLayerId;
                        return (
                          <div
                            key={layer.id}
                            onClick={() => setSelectedLayerId(layer.id)}
                            className={`absolute overflow-hidden cursor-pointer ${
                              active ? 'ring-1 ring-[#967B4F] ring-dashed' : ''
                            }`}
                            style={{
                              left: `${layer.x}%`,
                              top: `${layer.y}%`,
                              width: `${layer.width}%`,
                              height:
                                layer.type === 'image'
                                  ? `${layer.height}%`
                                  : layer.type === 'line'
                                    ? `${Math.max(2, layer.fontSize / 12)}px`
                                    : 'auto',
                              opacity: layer.opacity,
                              backgroundColor:
                                layer.type === 'line' ? layer.color : undefined,
                              color:
                                layer.type !== 'line' ? layer.color : undefined,
                              textAlign: layer.align,
                              fontFamily:
                                layer.fontFamily === 'serif'
                                  ? '"Cormorant Garamond", Georgia, serif'
                                  : '"Plus Jakarta Sans", system-ui, sans-serif',
                              fontStyle: layer.italic ? 'italic' : 'normal',
                              fontSize:
                                layer.type !== 'image' && layer.type !== 'line'
                                  ? `${Math.max(8, layer.fontSize * previewScale)}px`
                                  : undefined,
                              lineHeight: 1.18,
                            }}
                          >
                            {layer.type === 'image' &&
                              layer.imageUrl &&
                              isSafeMediaUrl(layer.imageUrl) && (
                                <img
                                  src={layer.imageUrl}
                                  alt={layer.label}
                                  className="w-full h-full object-cover"
                                  style={{ transform: `scale(${layer.zoom ?? 1})` }}
                                />
                              )}
                            {layer.type !== 'image' && layer.type !== 'line' && (
                              <span>{layer.text}</span>
                            )}
                          </div>
                        );
                      })}

                    {/* Non-removable RPG Disclaimer */}
                    <RpgDisclaimerBadge
                      config={currentSlide.disclaimer}
                      previewScale={previewScale}
                    />
                  </div>
                  <p className="text-[11px] text-center text-[#66645E]">
                    Resolução de exportação real: {formatSpec.width}×{formatSpec.height}px ·
                    Toque em qualquer camada para editar.
                  </p>
                </div>

                {/* Right Panel: Layers + Properties + Non-removable Disclaimer */}
                <div className="lg:col-span-6 space-y-4">
                  {/* Slide Background & Add Layer Buttons */}
                  <div className="bg-[#FFFFFF] border border-[#0B0B0B]/12 p-4 space-y-3">
                    <div className="flex items-center justify-between gap-3">
                      <span className="text-[11px] uppercase tracking-[0.14em] text-[#66645E] flex items-center gap-1.5">
                        <Layers className="w-3.5 h-3.5" /> Camadas
                      </span>
                      <label className="flex items-center gap-2 text-[11px] text-[#66645E]">
                        Fundo:
                        <input
                          type="color"
                          value={currentSlide.backgroundColor}
                          onChange={(e) =>
                            updateCurrentSlide((s) => ({
                              ...s,
                              backgroundColor: e.target.value,
                            }))
                          }
                          className="w-7 h-7 border border-[#0B0B0B]/20 cursor-pointer"
                        />
                      </label>
                    </div>

                    <div className="flex flex-wrap gap-1.5">
                      {(
                        [
                          'image',
                          'logo',
                          'headline',
                          'subtitle',
                          'callout',
                          'line',
                        ] as VisualLayerType[]
                      ).map((type) => (
                        <button
                          key={type}
                          type="button"
                          onClick={() => addLayer(type)}
                          className="inline-flex items-center gap-1 min-h-[34px] px-2.5 border border-[#0B0B0B]/20 text-[11px] hover:border-[#0B0B0B] cursor-pointer"
                        >
                          {type === 'image' ? (
                            <ImageIcon className="w-3 h-3" />
                          ) : (
                            <Type className="w-3 h-3" />
                          )}
                          + {LAYER_LABELS[type]}
                        </button>
                      ))}
                    </div>

                    <ul className="divide-y divide-[#0B0B0B]/10 max-h-[210px] overflow-y-auto">
                      {currentSlide.layers.map((layer, idx) => (
                        <li
                          key={layer.id}
                          className={`py-2 flex items-center justify-between gap-2 ${
                            layer.id === selectedLayerId ? 'bg-[#EFECE5] px-2 -mx-2' : ''
                          }`}
                        >
                          <button
                            type="button"
                            onClick={() => setSelectedLayerId(layer.id)}
                            className="text-left text-xs truncate flex-1 cursor-pointer"
                          >
                            <span className="font-medium text-[#0B0B0B]">
                              {layer.label}
                            </span>
                            <span className="ml-1.5 text-[10px] text-[#66645E]">
                              ({LAYER_LABELS[layer.type]})
                            </span>
                          </button>
                          <div className="flex items-center gap-0.5 shrink-0">
                            <button
                              type="button"
                              onClick={() =>
                                updateLayer(layer.id, { visible: !layer.visible })
                              }
                              aria-label="Alternar visibilidade"
                              className="p-1.5 cursor-pointer"
                            >
                              {layer.visible ? (
                                <Eye className="w-3.5 h-3.5" />
                              ) : (
                                <EyeOff className="w-3.5 h-3.5 text-[#66645E]" />
                              )}
                            </button>
                            <button
                              type="button"
                              disabled={idx === 0}
                              onClick={() => moveLayer(idx, -1)}
                              aria-label="Descer ordem da camada"
                              className="p-1.5 disabled:opacity-30 cursor-pointer"
                            >
                              <ArrowUp className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              disabled={idx === currentSlide.layers.length - 1}
                              onClick={() => moveLayer(idx, 1)}
                              aria-label="Subir ordem da camada"
                              className="p-1.5 disabled:opacity-30 cursor-pointer"
                            >
                              <ArrowDown className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => duplicateLayer(layer.id)}
                              aria-label="Duplicar camada"
                              className="p-1.5 cursor-pointer"
                            >
                              <Copy className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => removeLayer(layer.id)}
                              aria-label="Remover camada"
                              className="p-1.5 text-[#7A3528] cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </li>
                      ))}
                    </ul>
                  </div>

                  {/* Selected Layer Properties */}
                  {selectedLayer && (
                    <div className="bg-[#FFFFFF] border border-[#0B0B0B]/12 p-4 space-y-3">
                      <h3 className="text-[11px] uppercase tracking-[0.14em] text-[#967B4F]">
                        Propriedades: {selectedLayer.label}
                      </h3>

                      {selectedLayer.type !== 'image' && selectedLayer.type !== 'line' && (
                        <label className="block space-y-1">
                          <span className="text-[10px] uppercase tracking-[0.1em] text-[#66645E]">
                            Texto
                          </span>
                          <input
                            type="text"
                            value={selectedLayer.text}
                            onChange={(e) =>
                              updateLayer(selectedLayer.id, { text: e.target.value })
                            }
                            className="w-full min-h-[40px] px-3 bg-[#F7F5F0] border border-[#0B0B0B]/20 text-sm"
                          />
                        </label>
                      )}

                      {selectedLayer.type === 'image' && (
                        <div className="space-y-2.5">
                          <button
                            type="button"
                            onClick={() => setMediaModalOpen(true)}
                            className="w-full min-h-[40px] border border-[#0B0B0B] text-xs uppercase tracking-[0.12em] hover:bg-[#EFECE5] cursor-pointer"
                          >
                            Selecionar foto da Media Library
                          </button>
                          <label className="block space-y-1">
                            <span className="text-[10px] uppercase tracking-[0.1em] text-[#66645E]">
                              Zoom / Recorte ({(selectedLayer.zoom ?? 1).toFixed(2)}×)
                            </span>
                            <input
                              type="range"
                              min={1}
                              max={2.4}
                              step={0.05}
                              value={selectedLayer.zoom ?? 1}
                              onChange={(e) =>
                                updateLayer(selectedLayer.id, {
                                  zoom: Number(e.target.value),
                                })
                              }
                              className="w-full accent-[#967B4F]"
                            />
                          </label>
                        </div>
                      )}

                      <div className="grid grid-cols-2 gap-2.5 text-[11px]">
                        <label className="space-y-1">
                          <span className="text-[#66645E]">X ({selectedLayer.x}%)</span>
                          <input
                            type="range"
                            min={0}
                            max={90}
                            value={selectedLayer.x}
                            onChange={(e) =>
                              updateLayer(selectedLayer.id, { x: Number(e.target.value) })
                            }
                            className="w-full accent-[#967B4F]"
                          />
                        </label>
                        <label className="space-y-1">
                          <span className="text-[#66645E]">Y ({selectedLayer.y}%)</span>
                          <input
                            type="range"
                            min={0}
                            max={92}
                            value={selectedLayer.y}
                            onChange={(e) =>
                              updateLayer(selectedLayer.id, { y: Number(e.target.value) })
                            }
                            className="w-full accent-[#967B4F]"
                          />
                        </label>
                        <label className="space-y-1">
                          <span className="text-[#66645E]">
                            Largura ({selectedLayer.width}%)
                          </span>
                          <input
                            type="range"
                            min={10}
                            max={100}
                            value={selectedLayer.width}
                            onChange={(e) =>
                              updateLayer(selectedLayer.id, {
                                width: Number(e.target.value),
                              })
                            }
                            className="w-full accent-[#967B4F]"
                          />
                        </label>
                        {selectedLayer.type === 'image' ? (
                          <label className="space-y-1">
                            <span className="text-[#66645E]">
                              Altura ({selectedLayer.height}%)
                            </span>
                            <input
                              type="range"
                              min={15}
                              max={100}
                              value={selectedLayer.height}
                              onChange={(e) =>
                                updateLayer(selectedLayer.id, {
                                  height: Number(e.target.value),
                                })
                              }
                              className="w-full accent-[#967B4F]"
                            />
                          </label>
                        ) : (
                          <label className="space-y-1">
                            <span className="text-[#66645E]">
                              Tamanho ({selectedLayer.fontSize}px)
                            </span>
                            <input
                              type="range"
                              min={16}
                              max={110}
                              value={selectedLayer.fontSize}
                              onChange={(e) =>
                                updateLayer(selectedLayer.id, {
                                  fontSize: Number(e.target.value),
                                })
                              }
                              className="w-full accent-[#967B4F]"
                            />
                          </label>
                        )}
                      </div>

                      {selectedLayer.type !== 'image' && (
                        <div className="flex flex-wrap items-center gap-2 pt-1">
                          <input
                            type="color"
                            value={selectedLayer.color}
                            onChange={(e) =>
                              updateLayer(selectedLayer.id, { color: e.target.value })
                            }
                            aria-label="Cor da camada"
                            className="w-9 h-9 border border-[#0B0B0B]/20 cursor-pointer"
                          />
                          {selectedLayer.type !== 'line' && (
                            <>
                              <select
                                value={selectedLayer.fontFamily}
                                onChange={(e) =>
                                  updateLayer(selectedLayer.id, {
                                    fontFamily: e.target.value as 'serif' | 'sans',
                                  })
                                }
                                className="min-h-[36px] px-2 bg-[#F7F5F0] border border-[#0B0B0B]/20 text-xs"
                              >
                                <option value="serif">Cormorant (Serif)</option>
                                <option value="sans">Plus Jakarta (Sans)</option>
                              </select>
                              <select
                                value={selectedLayer.align}
                                onChange={(e) =>
                                  updateLayer(selectedLayer.id, {
                                    align: e.target.value as 'left' | 'center' | 'right',
                                  })
                                }
                                className="min-h-[36px] px-2 bg-[#F7F5F0] border border-[#0B0B0B]/20 text-xs"
                              >
                                <option value="left">Esquerda</option>
                                <option value="center">Centro</option>
                                <option value="right">Direita</option>
                              </select>
                              <button
                                type="button"
                                onClick={() =>
                                  updateLayer(selectedLayer.id, {
                                    italic: !selectedLayer.italic,
                                  })
                                }
                                className={`min-h-[36px] px-2.5 border text-xs italic cursor-pointer ${
                                  selectedLayer.italic
                                    ? 'bg-[#0B0B0B] text-[#F7F5F0] border-[#0B0B0B]'
                                    : 'border-[#0B0B0B]/20'
                                }`}
                              >
                                I
                              </button>
                            </>
                          )}
                        </div>
                      )}
                    </div>
                  )}

                  {/* Non-removable RPG Disclaimer Controls */}
                  <div className="bg-[#EFECE5] border border-[#967B4F]/40 p-4 space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-[11px] uppercase tracking-[0.14em] text-[#967B4F] font-medium">
                          RpgDisclaimerBadge (Obrigatório)
                        </p>
                        <p className="text-[11px] text-[#66645E]">
                          Ajustável para legibilidade, porém NÃO removível.
                        </p>
                      </div>
                      <ShieldAlert className="w-4 h-4 text-[#967B4F] shrink-0" />
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px]">
                      <label className="space-y-1 col-span-2">
                        <span className="text-[#66645E]">Posição</span>
                        <select
                          value={currentSlide.disclaimer.position}
                          onChange={(e) =>
                            updateCurrentSlide((s) => ({
                              ...s,
                              disclaimer: {
                                ...s.disclaimer,
                                position: e.target.value as DisclaimerBadgeConfig['position'],
                              },
                            }))
                          }
                          className="w-full min-h-[38px] px-2 bg-[#FFFFFF] border border-[#0B0B0B]/20 text-xs"
                        >
                          <option value="bottom-center">Inferior centro</option>
                          <option value="bottom-left">Inferior esquerda</option>
                          <option value="bottom-right">Inferior direita</option>
                          <option value="top-center">Superior centro</option>
                        </select>
                      </label>
                      <label className="space-y-1">
                        <span className="text-[#66645E]">Texto</span>
                        <input
                          type="color"
                          value={currentSlide.disclaimer.textColor}
                          onChange={(e) =>
                            updateCurrentSlide((s) => ({
                              ...s,
                              disclaimer: {
                                ...s.disclaimer,
                                textColor: e.target.value,
                              },
                            }))
                          }
                          className="w-full h-[38px] border border-[#0B0B0B]/20 cursor-pointer"
                        />
                      </label>
                      <label className="space-y-1">
                        <span className="text-[#66645E]">
                          Fonte ({currentSlide.disclaimer.fontSize}px)
                        </span>
                        <input
                          type="number"
                          min={14}
                          max={32}
                          value={currentSlide.disclaimer.fontSize}
                          onChange={(e) =>
                            updateCurrentSlide((s) => ({
                              ...s,
                              disclaimer: {
                                ...s.disclaimer,
                                fontSize: Math.max(14, Number(e.target.value) || 18),
                              },
                            }))
                          }
                          className="w-full min-h-[38px] px-2 bg-[#FFFFFF] border border-[#0B0B0B]/20 text-xs"
                        />
                      </label>
                    </div>
                    <label className="block space-y-1 text-[11px]">
                      <span className="text-[#66645E]">Fundo do selo (CSS / rgba)</span>
                      <input
                        type="text"
                        value={currentSlide.disclaimer.backgroundColor}
                        onChange={(e) =>
                          updateCurrentSlide((s) => ({
                            ...s,
                            disclaimer: {
                              ...s.disclaimer,
                              backgroundColor: e.target.value,
                            },
                          }))
                        }
                        className="w-full min-h-[36px] px-2.5 bg-[#FFFFFF] border border-[#0B0B0B]/20 text-xs font-mono"
                      />
                    </label>
                  </div>
                </div>
              </div>
            </div>
          )}
        </section>
      </div>

      {/* Media Picker for selected image layer */}
      <MediaPickerModal
        open={mediaModalOpen}
        mediaItems={mediaItems}
        selectedUrl={selectedLayer?.imageUrl}
        onSelect={(item) => {
          if (selectedLayer && selectedLayer.type === 'image') {
            updateLayer(selectedLayer.id, { imageUrl: item.url });
          }
          setMediaModalOpen(false);
        }}
        onClose={() => setMediaModalOpen(false)}
      />

      {/* Delete Project Confirmation */}
      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Excluir projeto visual?"
        description={`O projeto "${deleteTarget?.name ?? ''}" será removido permanentemente do Visual Studio. Capas e matérias originais não são afetadas.`}
        confirmLabel="Excluir projeto"
        danger
        busy={deleting}
        onConfirm={() => void handleConfirmDelete()}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
