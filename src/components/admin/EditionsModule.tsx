import { useMemo, useState, type FormEvent } from 'react';
import {
  Archive,
  Check,
  Edit3,
  Eye,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import type {
  CmsArticle,
  CmsEdition,
  CmsMediaItem,
  EditionStatus,
} from '../../types/admin';
import { EDITION_STATUS_LABELS } from '../../types/admin';
import { MANDATORY_DISCLAIMER } from '../../types/editorial';
import {
  deleteEditionOnly,
  saveEdition,
  transitionEditionStatus,
} from '../../lib/cmsService';
import { isValidSlug, normalizeSlug } from '../../lib/urlSafety';
import { MediaPickerModal } from './MediaPickerModal';
import { ConfirmDialog } from './ConfirmDialog';

interface EditionsModuleProps {
  editions: CmsEdition[];
  articles: CmsArticle[];
  mediaItems: CmsMediaItem[];
  actor: { uid: string; email: string };
  onReload: () => Promise<void>;
  onOpenPreview: (editionId: string) => void;
  onOpenPages: (editionId: string) => void;
}

interface EditionFormState {
  number: string;
  title: string;
  theme: string;
  dateLabel: string;
  year: number;
  season: string;
  description: string;
  editorNote: string;
  slug: string;
  coverImage: string;
  backCoverImage: string;
  order: number;
  status: EditionStatus;
  articleIds: string[];
  instagramCaption: string;
  hasMandatoryDisclaimer: boolean;
  isCurrent: boolean;
}

function emptyEditionForm(nextOrder: number): EditionFormState {
  return {
    number: `EDIÇÃO ${String(nextOrder + 1).padStart(3, '0')}`,
    title: '',
    theme: '',
    dateLabel: '',
    year: new Date().getFullYear(),
    season: '',
    description: '',
    editorNote: '',
    slug: '',
    coverImage: '',
    backCoverImage: '',
    order: nextOrder,
    status: 'DRAFT',
    articleIds: [],
    instagramCaption: MANDATORY_DISCLAIMER,
    hasMandatoryDisclaimer: true,
    isCurrent: false,
  };
}

export function EditionsModule({
  editions,
  articles,
  mediaItems,
  actor,
  onReload,
  onOpenPreview,
  onOpenPages,
}: EditionsModuleProps) {
  const [editingId, setEditingId] = useState<string | 'new' | null>(null);
  const [form, setForm] = useState<EditionFormState>(() =>
    emptyEditionForm(editions.length)
  );
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pickerTarget, setPickerTarget] = useState<'cover' | 'backcover' | null>(
    null
  );
  const [deleteTarget, setDeleteTarget] = useState<CmsEdition | null>(null);
  const [deleting, setDeleting] = useState(false);

  const existingSlugs = useMemo(
    () =>
      new Set(
        editions
          .filter((e) => e.id !== editingId)
          .map((e) => e.slug.toLowerCase())
      ),
    [editions, editingId]
  );

  const startNew = () => {
    setError(null);
    setFeedback(null);
    setForm(emptyEditionForm(editions.length));
    setEditingId('new');
  };

  const startEdit = (edition: CmsEdition) => {
    setError(null);
    setFeedback(null);
    setForm({
      number: edition.number,
      title: edition.title,
      theme: edition.theme,
      dateLabel: edition.dateLabel,
      year: edition.year,
      season: edition.season,
      description: edition.description,
      editorNote: edition.editorNote,
      slug: edition.slug,
      coverImage: edition.coverImage,
      backCoverImage: edition.backCoverImage,
      order: edition.order,
      status: edition.status,
      articleIds: edition.articleIds,
      instagramCaption: edition.instagramCaption,
      hasMandatoryDisclaimer: edition.hasMandatoryDisclaimer,
      isCurrent: Boolean(edition.isCurrent),
    });
    setEditingId(edition.id);
  };

  const toggleArticleId = (articleId: string) => {
    setForm((prev) => ({
      ...prev,
      articleIds: prev.articleIds.includes(articleId)
        ? prev.articleIds.filter((id) => id !== articleId)
        : [...prev.articleIds, articleId],
    }));
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setFeedback(null);

    const slug = normalizeSlug(form.slug || `${form.number}-${form.title}`);
    if (!form.number.trim() || !form.title.trim()) {
      setError('Preencha o número e o título da edição.');
      return;
    }
    if (!isValidSlug(slug)) {
      setError('Informe um slug válido (letras minúsculas, números e hífens).');
      return;
    }
    if (existingSlugs.has(slug)) {
      setError(`O slug "${slug}" já está sendo usado por outra edição.`);
      return;
    }

    setSaving(true);
    try {
      await saveEdition(
        {
          ...form,
          slug,
          createdBy: actor.uid,
        },
        editingId === 'new' ? undefined : editingId ?? undefined
      );
      await onReload();
      setFeedback('Edição salva com sucesso no Firestore.');
      setEditingId(null);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Erro ao salvar edição.'
      );
    } finally {
      setSaving(false);
    }
  };

  const handleQuickStatus = async (
    edition: CmsEdition,
    nextStatus: EditionStatus,
    action: 'APPROVED' | 'PUBLISHED' | 'UNPUBLISHED' | 'ARCHIVED' | 'RESTORED',
    note: string
  ) => {
    setError(null);
    setFeedback(null);
    try {
      await transitionEditionStatus(edition, nextStatus, action, actor, note);
      await onReload();
      setFeedback(`${edition.number} atualizada para "${EDITION_STATUS_LABELS[nextStatus]}".`);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Erro ao atualizar status.'
      );
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    setError(null);
    try {
      await deleteEditionOnly(deleteTarget.id);
      await onReload();
      setFeedback(
        `Edição "${deleteTarget.number}" excluída. Matérias e mídia compartilhadas foram preservadas.`
      );
      setDeleteTarget(null);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Erro ao excluir edição.'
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
            Gestão de Publicações
          </p>
          <h1 className="font-serif text-3xl sm:text-4xl font-medium text-[#0B0B0B]">
            Editions
          </h1>
          <p className="text-sm text-[#66645E]">
            Crie, edite, associe matérias, aprove, publique, arquive ou exclua
            edições com proteção.
          </p>
        </div>

        <button
          type="button"
          onClick={startNew}
          className="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 bg-[#0B0B0B] text-[#F7F5F0] text-xs uppercase tracking-[0.14em] hover:bg-[#967B4F] transition-colors cursor-pointer whitespace-nowrap self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" strokeWidth={1.5} />
          Nova Edição
        </button>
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

      {/* Edition Form Drawer/Card */}
      {editingId !== null && (
        <form
          onSubmit={(e) => void handleSubmit(e)}
          className="bg-[#FFFFFF] border border-[#0B0B0B]/15 p-5 sm:p-7 space-y-5"
        >
          <div className="flex items-center justify-between pb-3 border-b border-[#0B0B0B]/10">
            <h2 className="font-serif text-2xl font-medium text-[#0B0B0B]">
              {editingId === 'new' ? 'Nova Edição' : 'Editar Edição'}
            </h2>
            <button
              type="button"
              onClick={() => setEditingId(null)}
              aria-label="Cancelar edição"
              className="p-1.5 text-[#66645E] hover:text-[#0B0B0B] cursor-pointer"
            >
              <X className="w-5 h-5" strokeWidth={1.5} />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <label className="space-y-1.5 block">
              <span className="text-[11px] uppercase tracking-[0.12em] text-[#66645E]">
                Número *
              </span>
              <input
                type="text"
                required
                value={form.number}
                onChange={(e) => setForm({ ...form, number: e.target.value })}
                className="w-full min-h-[44px] px-3 bg-[#F7F5F0] border border-[#0B0B0B]/20 text-sm focus:border-[#967B4F] focus:outline-none"
              />
            </label>

            <label className="space-y-1.5 block sm:col-span-2">
              <span className="text-[11px] uppercase tracking-[0.12em] text-[#66645E]">
                Título *
              </span>
              <input
                type="text"
                required
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                className="w-full min-h-[44px] px-3 bg-[#F7F5F0] border border-[#0B0B0B]/20 text-sm focus:border-[#967B4F] focus:outline-none"
              />
            </label>

            <label className="space-y-1.5 block">
              <span className="text-[11px] uppercase tracking-[0.12em] text-[#66645E]">
                Tema
              </span>
              <input
                type="text"
                value={form.theme}
                onChange={(e) => setForm({ ...form, theme: e.target.value })}
                className="w-full min-h-[44px] px-3 bg-[#F7F5F0] border border-[#0B0B0B]/20 text-sm focus:border-[#967B4F] focus:outline-none"
              />
            </label>

            <label className="space-y-1.5 block">
              <span className="text-[11px] uppercase tracking-[0.12em] text-[#66645E]">
                Data / Temporada
              </span>
              <input
                type="text"
                placeholder="Dezembro 2026"
                value={form.dateLabel}
                onChange={(e) =>
                  setForm({ ...form, dateLabel: e.target.value, season: e.target.value })
                }
                className="w-full min-h-[44px] px-3 bg-[#F7F5F0] border border-[#0B0B0B]/20 text-sm focus:border-[#967B4F] focus:outline-none"
              />
            </label>

            <label className="space-y-1.5 block">
              <span className="text-[11px] uppercase tracking-[0.12em] text-[#66645E]">
                Slug único *
              </span>
              <input
                type="text"
                placeholder="edition-002"
                value={form.slug}
                onChange={(e) =>
                  setForm({ ...form, slug: normalizeSlug(e.target.value) })
                }
                className="w-full min-h-[44px] px-3 bg-[#F7F5F0] border border-[#0B0B0B]/20 text-sm font-mono focus:border-[#967B4F] focus:outline-none"
              />
            </label>

            <label className="space-y-1.5 block">
              <span className="text-[11px] uppercase tracking-[0.12em] text-[#66645E]">
                Ano
              </span>
              <input
                type="number"
                min={2000}
                max={2100}
                value={form.year}
                onChange={(e) =>
                  setForm({ ...form, year: Number(e.target.value) || 2026 })
                }
                className="w-full min-h-[44px] px-3 bg-[#F7F5F0] border border-[#0B0B0B]/20 text-sm tabular-nums focus:border-[#967B4F] focus:outline-none"
              />
            </label>

            <label className="space-y-1.5 block">
              <span className="text-[11px] uppercase tracking-[0.12em] text-[#66645E]">
                Ordem
              </span>
              <input
                type="number"
                min={0}
                value={form.order}
                onChange={(e) =>
                  setForm({ ...form, order: Number(e.target.value) || 0 })
                }
                className="w-full min-h-[44px] px-3 bg-[#F7F5F0] border border-[#0B0B0B]/20 text-sm tabular-nums focus:border-[#967B4F] focus:outline-none"
              />
            </label>

            <label className="space-y-1.5 block">
              <span className="text-[11px] uppercase tracking-[0.12em] text-[#66645E]">
                Status
              </span>
              <select
                value={form.status}
                onChange={(e) =>
                  setForm({ ...form, status: e.target.value as EditionStatus })
                }
                className="w-full min-h-[44px] px-3 bg-[#F7F5F0] border border-[#0B0B0B]/20 text-sm focus:border-[#967B4F] focus:outline-none"
              >
                {Object.entries(EDITION_STATUS_LABELS).map(([val, label]) => (
                  <option key={val} value={val}>
                    {label}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <span className="text-[11px] uppercase tracking-[0.12em] text-[#66645E] block">
                Imagem de Capa (URL)
              </span>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={form.coverImage}
                  onChange={(e) =>
                    setForm({ ...form, coverImage: e.target.value })
                  }
                  placeholder="https://... ou selecione do acervo"
                  className="flex-1 min-h-[44px] px-3 bg-[#F7F5F0] border border-[#0B0B0B]/20 text-sm focus:border-[#967B4F] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setPickerTarget('cover')}
                  className="min-h-[44px] px-3 border border-[#0B0B0B]/25 text-xs uppercase tracking-[0.1em] hover:border-[#0B0B0B] cursor-pointer whitespace-nowrap"
                >
                  Acervo
                </button>
              </div>
            </div>

            <div className="space-y-1.5">
              <span className="text-[11px] uppercase tracking-[0.12em] text-[#66645E] block">
                Imagem de Contracapa (URL)
              </span>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={form.backCoverImage}
                  onChange={(e) =>
                    setForm({ ...form, backCoverImage: e.target.value })
                  }
                  placeholder="https://... ou selecione do acervo"
                  className="flex-1 min-h-[44px] px-3 bg-[#F7F5F0] border border-[#0B0B0B]/20 text-sm focus:border-[#967B4F] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setPickerTarget('backcover')}
                  className="min-h-[44px] px-3 border border-[#0B0B0B]/25 text-xs uppercase tracking-[0.1em] hover:border-[#0B0B0B] cursor-pointer whitespace-nowrap"
                >
                  Acervo
                </button>
              </div>
            </div>
          </div>

          <label className="space-y-1.5 block">
            <span className="text-[11px] uppercase tracking-[0.12em] text-[#66645E]">
              Descrição
            </span>
            <textarea
              rows={3}
              value={form.description}
              onChange={(e) =>
                setForm({ ...form, description: e.target.value })
              }
              className="w-full p-3 bg-[#F7F5F0] border border-[#0B0B0B]/20 text-sm focus:border-[#967B4F] focus:outline-none"
            />
          </label>

          <label className="space-y-1.5 block">
            <span className="text-[11px] uppercase tracking-[0.12em] text-[#66645E]">
              Nota da Redação / Carta
            </span>
            <textarea
              rows={3}
              value={form.editorNote}
              onChange={(e) => setForm({ ...form, editorNote: e.target.value })}
              className="w-full p-3 bg-[#F7F5F0] border border-[#0B0B0B]/20 text-sm focus:border-[#967B4F] focus:outline-none"
            />
          </label>

          {/* Associate shared articles */}
          <div className="space-y-2 pt-2 border-t border-[#0B0B0B]/10">
            <p className="text-[11px] uppercase tracking-[0.12em] text-[#66645E]">
              Associar Matérias ({form.articleIds.length} selecionadas)
            </p>
            {articles.length === 0 ? (
              <p className="text-xs text-[#66645E]">
                Nenhuma matéria cadastrada ainda no módulo Articles.
              </p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-44 overflow-y-auto pr-1">
                {articles.map((article) => {
                  const checked = form.articleIds.includes(article.id);
                  return (
                    <label
                      key={article.id}
                      className={`flex items-center gap-2.5 p-2.5 border text-xs cursor-pointer transition-colors ${
                        checked
                          ? 'bg-[#EFECE5] border-[#967B4F]'
                          : 'bg-[#F7F5F0] border-[#0B0B0B]/12 hover:border-[#0B0B0B]/35'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleArticleId(article.id)}
                        className="accent-[#0B0B0B] w-4 h-4 shrink-0"
                      />
                      <span className="truncate flex-1">{article.title}</span>
                      <span className="text-[10px] text-[#66645E] shrink-0">
                        {article.category}
                      </span>
                    </label>
                  );
                })}
              </div>
            )}
          </div>

          <div className="flex flex-wrap gap-5 pt-1">
            <label className="inline-flex items-center gap-2 text-xs text-[#0B0B0B] cursor-pointer">
              <input
                type="checkbox"
                checked={form.isCurrent}
                onChange={(e) =>
                  setForm({ ...form, isCurrent: e.target.checked })
                }
                className="accent-[#0B0B0B] w-4 h-4"
              />
              Definir como edição atual em destaque
            </label>
            <label className="inline-flex items-center gap-2 text-xs text-[#0B0B0B] cursor-pointer">
              <input
                type="checkbox"
                checked={form.hasMandatoryDisclaimer}
                onChange={(e) =>
                  setForm({
                    ...form,
                    hasMandatoryDisclaimer: e.target.checked,
                  })
                }
                className="accent-[#0B0B0B] w-4 h-4"
              />
              Aviso obrigatório RPG presente
            </label>
          </div>

          <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2.5 pt-3 border-t border-[#0B0B0B]/10">
            <button
              type="button"
              onClick={() => setEditingId(null)}
              className="min-h-[44px] px-5 border border-[#0B0B0B]/25 text-xs uppercase tracking-[0.12em] cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={saving}
              className="min-h-[44px] px-6 bg-[#0B0B0B] text-[#F7F5F0] text-xs uppercase tracking-[0.14em] font-medium hover:bg-[#967B4F] disabled:opacity-50 cursor-pointer"
            >
              {saving ? 'Salvando...' : 'Salvar Edição'}
            </button>
          </div>
        </form>
      )}

      {/* Editions List */}
      {editions.length === 0 ? (
        <div className="bg-[#FFFFFF] border border-[#0B0B0B]/12 py-16 px-6 text-center space-y-3">
          <p className="font-serif text-3xl text-[#0B0B0B]">
            Nenhuma edição no Firestore
          </p>
          <p className="text-sm text-[#66645E]">
            Enquanto não houver edições publicadas, o site público exibe a
            edição demonstrativa RPG.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {editions.map((edition) => (
            <article
              key={edition.id}
              className="bg-[#FFFFFF] border border-[#0B0B0B]/12 p-5 space-y-4"
            >
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-[#66645E] tabular-nums">
                    <span className="uppercase tracking-[0.14em] text-[#967B4F] font-medium">
                      {edition.number}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{EDITION_STATUS_LABELS[edition.status]}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono text-[11px]">/{edition.slug}</span>
                  </div>
                  <h2 className="font-serif text-2xl sm:text-3xl font-medium text-[#0B0B0B] leading-tight">
                    {edition.title}
                  </h2>
                  <p className="text-xs text-[#66645E]">
                    {edition.dateLabel || edition.season} · Ordem {edition.order}{' '}
                    · {edition.articleIds.length} matérias associadas
                  </p>
                </div>

                <div className="flex flex-wrap gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => onOpenPages(edition.id)}
                    className="min-h-[40px] px-3.5 border border-[#0B0B0B]/25 text-[11px] uppercase tracking-[0.12em] hover:border-[#0B0B0B] cursor-pointer"
                  >
                    Páginas
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenPreview(edition.id)}
                    className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 border border-[#0B0B0B]/25 text-[11px] uppercase tracking-[0.12em] hover:border-[#0B0B0B] cursor-pointer"
                  >
                    <Eye className="w-3.5 h-3.5" strokeWidth={1.5} />
                    Prévia
                  </button>
                  <button
                    type="button"
                    onClick={() => startEdit(edition)}
                    aria-label="Editar edição"
                    className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 bg-[#0B0B0B] text-[#F7F5F0] text-[11px] uppercase tracking-[0.12em] hover:bg-[#967B4F] cursor-pointer"
                  >
                    <Edit3 className="w-3.5 h-3.5" strokeWidth={1.5} />
                    Editar
                  </button>
                </div>
              </div>

              {/* Workflow actions */}
              <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-[#0B0B0B]/10">
                {edition.status !== 'APPROVED' && edition.status !== 'PUBLISHED' && (
                  <button
                    type="button"
                    onClick={() =>
                      void handleQuickStatus(
                        edition,
                        'APPROVED',
                        'APPROVED',
                        'Edição aprovada via módulo Editions'
                      )
                    }
                    className="inline-flex items-center gap-1 min-h-[38px] px-3 text-[11px] uppercase tracking-[0.1em] border border-[#0B0B0B]/20 hover:bg-[#EFECE5] cursor-pointer"
                  >
                    <Check className="w-3.5 h-3.5" strokeWidth={1.5} />
                    Aprovar
                  </button>
                )}
                {edition.status === 'PUBLISHED' ? (
                  <button
                    type="button"
                    onClick={() =>
                      void handleQuickStatus(
                        edition,
                        'UNPUBLISHED',
                        'UNPUBLISHED',
                        'Edição retirada do ar'
                      )
                    }
                    className="min-h-[38px] px-3 text-[11px] uppercase tracking-[0.1em] border border-[#7A3528]/40 text-[#7A3528] hover:bg-[#7A3528]/10 cursor-pointer"
                  >
                    Retirar do ar
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() =>
                      void handleQuickStatus(
                        edition,
                        'PUBLISHED',
                        'PUBLISHED',
                        'Edição publicada via módulo Editions'
                      )
                    }
                    className="min-h-[38px] px-3 text-[11px] uppercase tracking-[0.1em] bg-[#967B4F] text-[#0B0B0B] font-medium hover:bg-[#b09260] cursor-pointer"
                  >
                    Publicar
                  </button>
                )}
                {edition.status !== 'ARCHIVED' && (
                  <button
                    type="button"
                    onClick={() =>
                      void handleQuickStatus(
                        edition,
                        'ARCHIVED',
                        'ARCHIVED',
                        'Edição movida para arquivo'
                      )
                    }
                    className="inline-flex items-center gap-1 min-h-[38px] px-3 text-[11px] uppercase tracking-[0.1em] border border-[#0B0B0B]/20 hover:bg-[#EFECE5] cursor-pointer"
                  >
                    <Archive className="w-3.5 h-3.5" strokeWidth={1.5} />
                    Arquivar
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setDeleteTarget(edition)}
                  className="inline-flex items-center gap-1 min-h-[38px] px-3 text-[11px] uppercase tracking-[0.1em] text-[#7A3528] hover:bg-[#7A3528]/10 ml-auto cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" strokeWidth={1.5} />
                  Excluir
                </button>
              </div>
            </article>
          ))}
        </div>
      )}

      <MediaPickerModal
        open={pickerTarget !== null}
        mediaItems={mediaItems}
        selectedUrl={
          pickerTarget === 'cover' ? form.coverImage : form.backCoverImage
        }
        onSelect={(item) => {
          if (pickerTarget === 'cover') {
            setForm((prev) => ({ ...prev, coverImage: item.url }));
          } else if (pickerTarget === 'backcover') {
            setForm((prev) => ({ ...prev, backCoverImage: item.url }));
          }
        }}
        onClose={() => setPickerTarget(null)}
      />

      <ConfirmDialog
        open={deleteTarget !== null}
        title="Excluir edição?"
        description={`A edição "${deleteTarget?.number ?? ''} — ${deleteTarget?.title ?? ''}" e suas páginas serão removidas. Matérias e fotografias compartilhadas na Media Library NÃO serão apagadas.`}
        confirmLabel="Excluir Edição"
        danger
        busy={deleting}
        onConfirm={() => void confirmDelete()}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
