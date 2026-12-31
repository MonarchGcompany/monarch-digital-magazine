import { useEffect, useState, type DragEvent, type FormEvent } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Copy,
  Edit3,
  GripVertical,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import {
  CMS_PAGE_TYPES,
  type CmsEdition,
  type CmsMediaItem,
  type CmsPage,
  type CmsPageType,
} from '../../types/admin';
import {
  deleteEditionPage,
  listEditionPages,
  reorderEditionPages,
  saveEditionPage,
} from '../../lib/cmsService';
import { MANDATORY_DISCLAIMER } from '../../types/editorial';
import { MediaPickerModal } from './MediaPickerModal';
import { ConfirmDialog } from './ConfirmDialog';

interface PageManagerModuleProps {
  editions: CmsEdition[];
  mediaItems: CmsMediaItem[];
  selectedEditionId: string;
  onSelectEdition: (id: string) => void;
}

interface PageFormState {
  type: CmsPageType;
  kicker: string;
  title: string;
  subtitle: string;
  byline: string;
  image: string;
  imageAlt: string;
  imageCaption: string;
  bodyText: string;
  quote: string;
  quoteAuthor: string;
}

function emptyPageForm(type: CmsPageType = 'REPORTAGEM'): PageFormState {
  return {
    type,
    kicker: type,
    title: '',
    subtitle: '',
    byline: '',
    image: '',
    imageAlt: '',
    imageCaption: '',
    bodyText: type === 'CONTRACAPA' ? MANDATORY_DISCLAIMER : '',
    quote: '',
    quoteAuthor: '',
  };
}

export function PageManagerModule({
  editions,
  mediaItems,
  selectedEditionId,
  onSelectEdition,
}: PageManagerModuleProps) {
  const [pages, setPages] = useState<CmsPage[]>([]);
  const [loading, setLoading] = useState(false);
  const [editingPage, setEditingPage] = useState<CmsPage | 'new' | null>(null);
  const [form, setForm] = useState<PageFormState>(emptyPageForm);
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<CmsPage | null>(null);
  const [deleting, setDeleting] = useState(false);

  const activeEditionId = selectedEditionId || editions[0]?.id || '';

  const loadPages = async (editionId: string) => {
    if (!editionId) {
      setPages([]);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const list = await listEditionPages(editionId);
      setPages(list);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Erro ao carregar páginas.'
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadPages(activeEditionId);
  }, [activeEditionId]);

  const startNew = () => {
    setForm(emptyPageForm('REPORTAGEM'));
    setEditingPage('new');
    setFeedback(null);
    setError(null);
  };

  const startEdit = (page: CmsPage) => {
    setForm({
      type: page.type,
      kicker: page.kicker,
      title: page.title,
      subtitle: page.subtitle,
      byline: page.byline,
      image: page.image,
      imageAlt: page.imageAlt,
      imageCaption: page.imageCaption,
      bodyText: page.body.join('\n\n'),
      quote: page.quote,
      quoteAuthor: page.quoteAuthor,
    });
    setEditingPage(page);
    setFeedback(null);
    setError(null);
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    if (!activeEditionId || !form.title.trim()) {
      setError('Selecione uma edição e informe o título da página.');
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const body = form.bodyText
        .split(/\n{2,}/)
        .map((p) => p.trim())
        .filter(Boolean);

      const pageNumber =
        editingPage === 'new' || editingPage === null
          ? pages.length + 1
          : editingPage.pageNumber;

      await saveEditionPage(
        activeEditionId,
        {
          pageNumber,
          type: form.type,
          kicker: form.kicker,
          title: form.title,
          subtitle: form.subtitle,
          byline: form.byline,
          image: form.image,
          imageAlt: form.imageAlt,
          imageCaption: form.imageCaption,
          body,
          quote: form.quote,
          quoteAuthor: form.quoteAuthor,
          interviewQA:
            editingPage !== 'new' && editingPage !== null
              ? editingPage.interviewQA
              : [],
          highlights:
            editingPage !== 'new' && editingPage !== null
              ? editingPage.highlights
              : [],
          colophon:
            editingPage !== 'new' && editingPage !== null
              ? editingPage.colophon
              : [],
        },
        editingPage !== 'new' && editingPage !== null
          ? editingPage.id
          : undefined
      );
      await loadPages(activeEditionId);
      setEditingPage(null);
      setFeedback('Página salva com sucesso.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao salvar página.');
    } finally {
      setSaving(false);
    }
  };

  const handleDuplicate = async (page: CmsPage) => {
    if (!activeEditionId) return;
    setError(null);
    try {
      await saveEditionPage(activeEditionId, {
        pageNumber: pages.length + 1,
        type: page.type,
        kicker: page.kicker,
        title: `${page.title} (Cópia)`,
        subtitle: page.subtitle,
        byline: page.byline,
        image: page.image,
        imageAlt: page.imageAlt,
        imageCaption: page.imageCaption,
        body: page.body,
        quote: page.quote,
        quoteAuthor: page.quoteAuthor,
        interviewQA: page.interviewQA,
        highlights: page.highlights,
        colophon: page.colophon,
      });
      await loadPages(activeEditionId);
      setFeedback('Página duplicada ao final da edição.');
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Erro ao duplicar página.'
      );
    }
  };

  const applyOrder = async (next: CmsPage[]) => {
    if (!activeEditionId) return;
    const renumbered = next.map((p, idx) => ({ ...p, pageNumber: idx + 1 }));
    setPages(renumbered);
    try {
      await reorderEditionPages(activeEditionId, renumbered);
      setFeedback('Numeração atualizada automaticamente.');
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Erro ao reordenar páginas.'
      );
      await loadPages(activeEditionId);
    }
  };

  const movePage = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= pages.length) return;
    const next = [...pages];
    const [item] = next.splice(index, 1);
    next.splice(target, 0, item);
    void applyOrder(next);
  };

  const handleDrop = (dropIndex: number, e: DragEvent<HTMLElement>) => {
    e.preventDefault();
    if (dragIndex === null || dragIndex === dropIndex) {
      setDragIndex(null);
      return;
    }
    const next = [...pages];
    const [item] = next.splice(dragIndex, 1);
    next.splice(dropIndex, 0, item);
    setDragIndex(null);
    void applyOrder(next);
  };

  const confirmDelete = async () => {
    if (!activeEditionId || !deleteTarget) return;
    setDeleting(true);
    try {
      await deleteEditionPage(activeEditionId, deleteTarget.id);
      const remaining = pages
        .filter((p) => p.id !== deleteTarget.id)
        .map((p, idx) => ({ ...p, pageNumber: idx + 1 }));
      if (remaining.length > 0) {
        await reorderEditionPages(activeEditionId, remaining);
      }
      setPages(remaining);
      setDeleteTarget(null);
      setFeedback('Página removida e numeração atualizada.');
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Erro ao remover página.'
      );
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-[#0B0B0B]/12">
        <div className="space-y-1">
          <p className="text-[11px] uppercase tracking-[0.18em] text-[#967B4F]">
            Estrutura Editorial
          </p>
          <h1 className="font-serif text-3xl sm:text-4xl font-medium text-[#0B0B0B]">
            Page Manager
          </h1>
          <p className="text-sm text-[#66645E]">
            Monte os 9 tipos de página e reordene por arrastar e soltar ou pelos
            botões Subir / Descer.
          </p>
        </div>

        <button
          type="button"
          onClick={startNew}
          disabled={!activeEditionId}
          className="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 bg-[#0B0B0B] text-[#F7F5F0] text-xs uppercase tracking-[0.14em] hover:bg-[#967B4F] disabled:opacity-45 cursor-pointer whitespace-nowrap self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" strokeWidth={1.5} />
          Adicionar Página
        </button>
      </header>

      {/* Edition Selector */}
      <div className="flex flex-col sm:flex-row sm:items-center gap-3 bg-[#FFFFFF] border border-[#0B0B0B]/12 p-4">
        <label
          htmlFor="page-mgr-edition"
          className="text-[11px] uppercase tracking-[0.14em] text-[#66645E] shrink-0"
        >
          Edição selecionada
        </label>
        <select
          id="page-mgr-edition"
          value={activeEditionId}
          onChange={(e) => onSelectEdition(e.target.value)}
          className="flex-1 min-h-[42px] px-3 bg-[#F7F5F0] border border-[#0B0B0B]/20 text-sm focus:border-[#967B4F] focus:outline-none"
        >
          {editions.length === 0 ? (
            <option value="">Crie uma edição primeiro</option>
          ) : (
            editions.map((ed) => (
              <option key={ed.id} value={ed.id}>
                {ed.number} — {ed.title}
              </option>
            ))
          )}
        </select>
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

      {/* Page Editor Form */}
      {editingPage !== null && (
        <form
          onSubmit={(e) => void handleSave(e)}
          className="bg-[#FFFFFF] border border-[#0B0B0B]/15 p-5 sm:p-7 space-y-4"
        >
          <div className="flex items-center justify-between pb-3 border-b border-[#0B0B0B]/10">
            <h2 className="font-serif text-2xl font-medium text-[#0B0B0B]">
              {editingPage === 'new'
                ? 'Nova Página'
                : `Editar Página ${String(editingPage.pageNumber).padStart(2, '0')}`}
            </h2>
            <button
              type="button"
              onClick={() => setEditingPage(null)}
              aria-label="Fechar editor"
              className="p-1.5 text-[#66645E] hover:text-[#0B0B0B] cursor-pointer"
            >
              <X className="w-5 h-5" strokeWidth={1.5} />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="space-y-1.5 block">
              <span className="text-[11px] uppercase tracking-[0.12em] text-[#66645E]">
                Tipo da página (9 modelos)
              </span>
              <select
                value={form.type}
                onChange={(e) =>
                  setForm({
                    ...form,
                    type: e.target.value as CmsPageType,
                    kicker: form.kicker || e.target.value,
                  })
                }
                className="w-full min-h-[44px] px-3 bg-[#F7F5F0] border border-[#0B0B0B]/20 text-sm focus:border-[#967B4F] focus:outline-none"
              >
                {CMS_PAGE_TYPES.map((type) => (
                  <option key={type} value={type}>
                    {type}
                  </option>
                ))}
              </select>
            </label>

            <label className="space-y-1.5 block">
              <span className="flex items-center justify-between gap-2 text-[11px] uppercase tracking-[0.12em] text-[#66645E]">
                <span>Etiqueta superior (Kicker)</span>
                <span
                  className={
                    form.kicker.length > 30
                      ? 'text-[#7A3528] font-medium tabular-nums'
                      : 'text-[#66645E] tabular-nums'
                  }
                >
                  {form.kicker.length}/30
                </span>
              </span>
              <input
                type="text"
                value={form.kicker}
                onChange={(e) => setForm({ ...form, kicker: e.target.value })}
                className="w-full min-h-[44px] px-3 bg-[#F7F5F0] border border-[#0B0B0B]/20 text-sm focus:border-[#967B4F] focus:outline-none"
              />
            </label>

            <label className="space-y-1.5 block sm:col-span-2">
              {(() => {
                const maxTitle = form.type === 'EDITORIAL_VISUAL' ? 55 : 70;
                return (
                  <span className="flex items-center justify-between gap-2 text-[11px] uppercase tracking-[0.12em] text-[#66645E]">
                    <span>Título / Manchete *</span>
                    <span
                      className={
                        form.title.length > maxTitle
                          ? 'text-[#7A3528] font-medium tabular-nums'
                          : 'text-[#66645E] tabular-nums'
                      }
                    >
                      {form.title.length}/{maxTitle}
                    </span>
                  </span>
                );
              })()}
              <input
                type="text"
                required
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                className="w-full min-h-[44px] px-3 bg-[#F7F5F0] border border-[#0B0B0B]/20 text-sm focus:border-[#967B4F] focus:outline-none"
              />
            </label>

            <label className="space-y-1.5 block">
              <span className="flex items-center justify-between gap-2 text-[11px] uppercase tracking-[0.12em] text-[#66645E]">
                <span>Subtítulo</span>
                <span
                  className={
                    form.subtitle.length > 110
                      ? 'text-[#7A3528] font-medium tabular-nums'
                      : 'text-[#66645E] tabular-nums'
                  }
                >
                  {form.subtitle.length}/110
                </span>
              </span>
              <input
                type="text"
                value={form.subtitle}
                onChange={(e) => setForm({ ...form, subtitle: e.target.value })}
                className="w-full min-h-[44px] px-3 bg-[#F7F5F0] border border-[#0B0B0B]/20 text-sm focus:border-[#967B4F] focus:outline-none"
              />
            </label>

            <label className="space-y-1.5 block">
              <span className="flex items-center justify-between gap-2 text-[11px] uppercase tracking-[0.12em] text-[#66645E]">
                <span>Assinatura / Autor</span>
                <span
                  className={
                    form.byline.length > 35
                      ? 'text-[#7A3528] font-medium tabular-nums'
                      : 'text-[#66645E] tabular-nums'
                  }
                >
                  {form.byline.length}/35
                </span>
              </span>
              <input
                type="text"
                value={form.byline}
                onChange={(e) => setForm({ ...form, byline: e.target.value })}
                className="w-full min-h-[44px] px-3 bg-[#F7F5F0] border border-[#0B0B0B]/20 text-sm focus:border-[#967B4F] focus:outline-none"
              />
            </label>
          </div>

          <div className="space-y-1.5">
            <span className="text-[11px] uppercase tracking-[0.12em] text-[#66645E] block">
              Imagem da Página (URL)
            </span>
            <div className="flex gap-2">
              <input
                type="text"
                value={form.image}
                onChange={(e) => setForm({ ...form, image: e.target.value })}
                placeholder="https://... ou escolha do acervo"
                className="flex-1 min-h-[44px] px-3 bg-[#F7F5F0] border border-[#0B0B0B]/20 text-sm focus:border-[#967B4F] focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setPickerOpen(true)}
                className="min-h-[44px] px-3.5 border border-[#0B0B0B]/25 text-xs uppercase tracking-[0.1em] hover:border-[#0B0B0B] cursor-pointer whitespace-nowrap"
              >
                Acervo
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="space-y-1.5 block">
              <span className="flex items-center justify-between gap-2 text-[11px] uppercase tracking-[0.12em] text-[#66645E]">
                <span>Texto alternativo (Alt)</span>
                <span
                  className={
                    form.imageAlt.length > 90
                      ? 'text-[#7A3528] font-medium tabular-nums'
                      : 'text-[#66645E] tabular-nums'
                  }
                >
                  {form.imageAlt.length}/90
                </span>
              </span>
              <input
                type="text"
                value={form.imageAlt}
                onChange={(e) => setForm({ ...form, imageAlt: e.target.value })}
                className="w-full min-h-[44px] px-3 bg-[#F7F5F0] border border-[#0B0B0B]/20 text-sm focus:border-[#967B4F] focus:outline-none"
              />
            </label>

            <label className="space-y-1.5 block">
              <span className="flex items-center justify-between gap-2 text-[11px] uppercase tracking-[0.12em] text-[#66645E]">
                <span>Legenda da imagem</span>
                <span
                  className={
                    form.imageCaption.length > 80
                      ? 'text-[#7A3528] font-medium tabular-nums'
                      : 'text-[#66645E] tabular-nums'
                  }
                >
                  {form.imageCaption.length}/80
                </span>
              </span>
              <input
                type="text"
                value={form.imageCaption}
                onChange={(e) =>
                  setForm({ ...form, imageCaption: e.target.value })
                }
                className="w-full min-h-[44px] px-3 bg-[#F7F5F0] border border-[#0B0B0B]/20 text-sm focus:border-[#967B4F] focus:outline-none"
              />
            </label>
          </div>

          <label className="space-y-1.5 block">
            {(() => {
              const charCount = form.bodyText.trim().length;
              const hasImg = form.image.trim().length > 0;
              const recommendedMax =
                form.type === 'EDITORIAL_VISUAL'
                  ? 180
                  : hasImg
                    ? 450
                    : 950;
              const isOver = charCount > recommendedMax;
              return (
                <>
                  <span className="flex items-center justify-between gap-2 text-[11px] uppercase tracking-[0.12em] text-[#66645E]">
                    <span>Texto (linha em branco separa parágrafos)</span>
                    <span
                      className={
                        isOver
                          ? 'text-[#7A3528] font-medium tabular-nums'
                          : 'text-[#66645E] tabular-nums'
                      }
                    >
                      {charCount}/{recommendedMax}
                    </span>
                  </span>
                  <textarea
                    rows={5}
                    value={form.bodyText}
                    onChange={(e) =>
                      setForm({ ...form, bodyText: e.target.value })
                    }
                    className="w-full p-3 bg-[#F7F5F0] border border-[#0B0B0B]/20 text-sm leading-relaxed focus:border-[#967B4F] focus:outline-none"
                  />
                  {isOver && (
                    <p className="text-xs text-[#7A3528] font-medium">
                      Passou do limite ideal desta página ({recommendedMax}{' '}
                      caracteres).
                    </p>
                  )}
                </>
              );
            })()}
          </label>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="space-y-1.5 block">
              <span className="flex items-center justify-between gap-2 text-[11px] uppercase tracking-[0.12em] text-[#66645E]">
                <span>Citação em destaque</span>
                <span
                  className={
                    form.quote.length > 140
                      ? 'text-[#7A3528] font-medium tabular-nums'
                      : 'text-[#66645E] tabular-nums'
                  }
                >
                  {form.quote.length}/140
                </span>
              </span>
              <input
                type="text"
                value={form.quote}
                onChange={(e) => setForm({ ...form, quote: e.target.value })}
                className="w-full min-h-[44px] px-3 bg-[#F7F5F0] border border-[#0B0B0B]/20 text-sm focus:border-[#967B4F] focus:outline-none"
              />
            </label>

            <label className="space-y-1.5 block">
              <span className="flex items-center justify-between gap-2 text-[11px] uppercase tracking-[0.12em] text-[#66645E]">
                <span>Autor da citação</span>
                <span
                  className={
                    form.quoteAuthor.length > 40
                      ? 'text-[#7A3528] font-medium tabular-nums'
                      : 'text-[#66645E] tabular-nums'
                  }
                >
                  {form.quoteAuthor.length}/40
                </span>
              </span>
              <input
                type="text"
                value={form.quoteAuthor}
                onChange={(e) =>
                  setForm({ ...form, quoteAuthor: e.target.value })
                }
                className="w-full min-h-[44px] px-3 bg-[#F7F5F0] border border-[#0B0B0B]/20 text-sm focus:border-[#967B4F] focus:outline-none"
              />
            </label>
          </div>

          <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2.5 pt-3 border-t border-[#0B0B0B]/10">
            <button
              type="button"
              onClick={() => setEditingPage(null)}
              className="min-h-[44px] px-5 border border-[#0B0B0B]/25 text-xs uppercase tracking-[0.12em] cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={saving}
              className="min-h-[44px] px-6 bg-[#0B0B0B] text-[#F7F5F0] text-xs uppercase tracking-[0.14em] font-medium hover:bg-[#967B4F] disabled:opacity-50 cursor-pointer"
            >
              {saving ? 'Salvando...' : 'Salvar Página'}
            </button>
          </div>
        </form>
      )}

      {/* Ordered Pages List with Drag & Drop + Mobile Up/Down Buttons */}
      {loading ? (
        <p className="text-sm text-[#66645E] py-8 text-center">
          Carregando páginas da edição...
        </p>
      ) : pages.length === 0 ? (
        <div className="bg-[#FFFFFF] border border-[#0B0B0B]/12 py-14 px-6 text-center space-y-2">
          <p className="font-serif text-2xl text-[#0B0B0B]">
            Nenhuma página nesta edição
          </p>
          <p className="text-sm text-[#66645E]">
            Toque em “Adicionar Página” para montar Capa, Índice, Reportagens e
            Contracapa.
          </p>
        </div>
      ) : (
        <ul className="space-y-3">
          {pages.map((page, index) => (
            <li
              key={page.id}
              draggable
              onDragStart={() => setDragIndex(index)}
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => handleDrop(index, e)}
              className={`bg-[#FFFFFF] border p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-colors ${
                dragIndex === index
                  ? 'border-[#967B4F] bg-[#EFECE5]'
                  : 'border-[#0B0B0B]/12'
              }`}
            >
              <div className="flex items-start sm:items-center gap-3 min-w-0">
                <GripVertical
                  className="w-4 h-4 text-[#66645E] shrink-0 hidden sm:block cursor-grab"
                  strokeWidth={1.5}
                />
                <span className="font-serif text-2xl text-[#967B4F] tabular-nums w-8 shrink-0">
                  {String(index + 1).padStart(2, '0')}
                </span>
                <div className="min-w-0">
                  <p className="text-[10px] uppercase tracking-[0.14em] text-[#66645E]">
                    {page.type}
                  </p>
                  <p className="font-serif text-xl font-medium text-[#0B0B0B] truncate">
                    {page.title}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => movePage(index, -1)}
                  disabled={index === 0}
                  aria-label="Subir página"
                  className="inline-flex items-center justify-center gap-1 min-h-[40px] px-2.5 border border-[#0B0B0B]/20 text-[11px] uppercase disabled:opacity-35 cursor-pointer disabled:cursor-not-allowed"
                >
                  <ArrowUp className="w-3.5 h-3.5" strokeWidth={1.5} />
                  <span className="sm:hidden">Subir</span>
                </button>
                <button
                  type="button"
                  onClick={() => movePage(index, 1)}
                  disabled={index === pages.length - 1}
                  aria-label="Descer página"
                  className="inline-flex items-center justify-center gap-1 min-h-[40px] px-2.5 border border-[#0B0B0B]/20 text-[11px] uppercase disabled:opacity-35 cursor-pointer disabled:cursor-not-allowed"
                >
                  <ArrowDown className="w-3.5 h-3.5" strokeWidth={1.5} />
                  <span className="sm:hidden">Descer</span>
                </button>
                <button
                  type="button"
                  onClick={() => startEdit(page)}
                  aria-label="Editar página"
                  className="inline-flex items-center justify-center min-h-[40px] px-3 bg-[#0B0B0B] text-[#F7F5F0] text-[11px] uppercase tracking-[0.1em] hover:bg-[#967B4F] cursor-pointer"
                >
                  <Edit3 className="w-3.5 h-3.5" strokeWidth={1.5} />
                </button>
                <button
                  type="button"
                  onClick={() => void handleDuplicate(page)}
                  aria-label="Duplicar página"
                  className="inline-flex items-center justify-center min-h-[40px] px-2.5 border border-[#0B0B0B]/20 hover:bg-[#EFECE5] cursor-pointer"
                >
                  <Copy className="w-3.5 h-3.5" strokeWidth={1.5} />
                </button>
                <button
                  type="button"
                  onClick={() => setDeleteTarget(page)}
                  aria-label="Remover página"
                  className="inline-flex items-center justify-center min-h-[40px] px-2.5 border border-[#7A3528]/30 text-[#7A3528] hover:bg-[#7A3528]/10 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" strokeWidth={1.5} />
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}

      <MediaPickerModal
        open={pickerOpen}
        mediaItems={mediaItems}
        selectedUrl={form.image}
        onSelect={(item) =>
          setForm((prev) => ({
            ...prev,
            image: item.url,
            imageAlt: prev.imageAlt || item.alt || item.name,
            imageCaption: prev.imageCaption || item.credit,
          }))
        }
        onClose={() => setPickerOpen(false)}
      />

      <ConfirmDialog
        open={deleteTarget !== null}
        title="Remover página?"
        description={`A página "${deleteTarget?.title ?? ''}" será excluída e as demais serão renumeradas automaticamente.`}
        confirmLabel="Remover"
        danger
        busy={deleting}
        onConfirm={() => void confirmDelete()}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
