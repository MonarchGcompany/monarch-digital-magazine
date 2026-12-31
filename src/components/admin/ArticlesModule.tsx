import { useState, type FormEvent } from 'react';
import { Check, ClipboardPaste, Copy, Edit3, Eye, History, Plus, Trash2, X } from 'lucide-react';
import {
  ARTICLE_STATUS_LABELS,
  OFFICIAL_CATEGORIES,
  type ArticleRevision,
  type ArticleStatus,
  type CmsArticle,
  type CmsEdition,
  type CmsMediaItem,
  type OfficialCategory,
} from '../../types/admin';
import {
  deleteArticle,
  listArticleRevisions,
  saveArticle,
} from '../../lib/cmsService';
import { formatDatePtBR, isValidSlug, normalizeSlug } from '../../lib/urlSafety';
import { MediaPickerModal } from './MediaPickerModal';
import { ConfirmDialog } from './ConfirmDialog';
import { EditorialImage } from '../EditorialImage';
import { RichTextInline } from '../RichTextInline';

interface ArticlesModuleProps {
  articles: CmsArticle[];
  editions: CmsEdition[];
  mediaItems: CmsMediaItem[];
  actor: { uid: string; email: string };
  onReload: () => Promise<void>;
}

interface ArticleFormState {
  title: string;
  titleEn: string;
  slug: string;
  subtitle: string;
  excerpt: string;
  content: string;
  originalSourceText: string;
  category: OfficialCategory;
  author: string;
  creditsText: string;
  image: string;
  imageAlt: string;
  imageCaption: string;
  editionId: string;
  status: ArticleStatus;
  isSpecialFeature: boolean;
  dateLabel: string;
  revisionNote: string;
}

function emptyArticleForm(): ArticleFormState {
  return {
    title: '',
    titleEn: '',
    slug: '',
    subtitle: '',
    excerpt: '',
    content: '',
    originalSourceText: '',
    category: 'FASHION',
    author: '',
    creditsText: '',
    image: '',
    imageAlt: '',
    imageCaption: '',
    editionId: '',
    status: 'DRAFT',
    isSpecialFeature: false,
    dateLabel: formatDatePtBR(),
    revisionNote: '',
  };
}

function parseCredits(text: string) {
  return text
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const [role, ...rest] = line.split(':');
      return {
        role: (role ?? 'Crédito').trim(),
        name: rest.join(':').trim() || role.trim(),
      };
    });
}

const ARTICLE_PASTE_TEMPLATE = `MANCHETE PT: Título principal da matéria
CHAMADA EN: English Headline Here
SUBTÍTULO: Uma frase curta explicando o destaque da matéria.
RESUMO: Um resumo de 1 ou 2 linhas para aparecer na capa e nas listas.
EDITORIA: Negócios
SLUG: titulo-da-materia
AUTOR: Redação MONARCH
CRÉDITOS:
Texto: Redação MONARCH
Fotografia: Arquivo MONARCH
TEXTO:
Primeiro parágrafo completo da matéria aqui.

Segundo parágrafo completo da matéria aqui.`;

function stripDiacritics(value: string): string {
  return value.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
}

function parseCategoryLabel(raw: string): OfficialCategory {
  const norm = stripDiacritics(raw.toLowerCase()).trim();
  if (norm.includes('moda') || norm.includes('fashion')) return 'FASHION';
  if (norm.includes('luxo') || norm.includes('luxury')) return 'LUXURY';
  if (norm.includes('negocio') || norm.includes('business')) return 'BUSINESS';
  if (norm.includes('sociedade') || norm.includes('society')) return 'SOCIETY';
  if (norm.includes('estilo') || norm.includes('lifestyle')) return 'LIFESTYLE';
  if (norm.includes('cultura') || norm.includes('culture')) return 'CULTURE';
  if (norm.includes('evento') || norm.includes('events')) return 'EVENTS';
  if (
    norm.includes('personalidade') ||
    norm.includes('pessoa') ||
    norm.includes('people')
  )
    return 'PEOPLE';
  return 'FASHION';
}

function parsePastedArticle(raw: string): Partial<ArticleFormState> & { filledCount: number } {
  const lines = raw.replace(/\r\n/g, '\n').split('\n');
  const result: Partial<ArticleFormState> = {};
  let mode: 'none' | 'credits' | 'body' = 'none';
  const creditsLines: string[] = [];
  const bodyLines: string[] = [];
  let matchedAnyLabel = false;

  for (const originalLine of lines) {
    // Strip optional markdown bold/bullet formatting around labels
    const cleaned = originalLine
      .replace(/^\s*[-*•]\s+/, '')
      .replace(/\*\*/g, '')
      .trim();

    if (mode !== 'body' && cleaned.includes(':')) {
      const colonIdx = cleaned.indexOf(':');
      const key = stripDiacritics(cleaned.slice(0, colonIdx)).toUpperCase().trim();
      const val = cleaned.slice(colonIdx + 1).trim();

      if (key === 'MANCHETE PT' || key === 'MANCHETE' || key === 'TITULO' || key === 'TITULO PT') {
        result.title = val;
        mode = 'none';
        matchedAnyLabel = true;
        continue;
      }
      if (key === 'CHAMADA EN' || key === 'TITULO EN' || key === 'CHAMADA') {
        result.titleEn = val;
        mode = 'none';
        matchedAnyLabel = true;
        continue;
      }
      if (key === 'SUBTITULO') {
        result.subtitle = val;
        mode = 'none';
        matchedAnyLabel = true;
        continue;
      }
      if (key === 'RESUMO' || key === 'EXCERPT') {
        result.excerpt = val;
        mode = 'none';
        matchedAnyLabel = true;
        continue;
      }
      if (key === 'EDITORIA' || key === 'CATEGORIA') {
        result.category = parseCategoryLabel(val);
        mode = 'none';
        matchedAnyLabel = true;
        continue;
      }
      if (key === 'SLUG' || key === 'URL') {
        result.slug = normalizeSlug(val);
        mode = 'none';
        matchedAnyLabel = true;
        continue;
      }
      if (key === 'AUTOR' || key === 'AUTORA') {
        result.author = val;
        mode = 'none';
        matchedAnyLabel = true;
        continue;
      }
      if (key === 'CREDITOS' || key === 'CREDITO') {
        mode = 'credits';
        matchedAnyLabel = true;
        if (val) creditsLines.push(val);
        continue;
      }
      if (key === 'TEXTO' || key === 'TEXTO COMPLETO' || key === 'CORPO' || key === 'MATERIA') {
        mode = 'body';
        matchedAnyLabel = true;
        if (val) bodyLines.push(val);
        continue;
      }
    }

    if (mode === 'credits') {
      if (cleaned) creditsLines.push(cleaned);
    } else if (mode === 'body') {
      bodyLines.push(originalLine.trimEnd());
    }
  }

  if (creditsLines.length > 0) {
    result.creditsText = creditsLines.join('\n');
  }
  const joinedBody = bodyLines.join('\n').trim();
  if (joinedBody) {
    result.content = joinedBody;
  } else if (!matchedAnyLabel && raw.trim()) {
    // Fallback if user pasted plain text without template labels
    const nonEmpty = raw.trim().split(/\n+/);
    result.title = nonEmpty[0]?.trim().slice(0, 120) ?? '';
    result.content = raw.trim();
  }

  if (!result.slug && result.title) {
    result.slug = normalizeSlug(result.title);
  }

  const filledCount = Object.values(result).filter(
    (v) => typeof v === 'string' && v.trim().length > 0
  ).length;

  return { ...result, filledCount };
}

export function ArticlesModule({
  articles,
  editions,
  mediaItems,
  actor,
  onReload,
}: ArticlesModuleProps) {
  const [editing, setEditing] = useState<CmsArticle | 'new' | null>(null);
  const [form, setForm] = useState<ArticleFormState>(emptyArticleForm);
  const [revisions, setRevisions] = useState<ArticleRevision[]>([]);
  const [showRevisions, setShowRevisions] = useState(false);
  const [showOriginal, setShowOriginal] = useState(false);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<CmsArticle | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [importerOpen, setImporterOpen] = useState(false);
  const [pasteText, setPasteText] = useState('');
  const [templateCopied, setTemplateCopied] = useState(false);
  const [previewArticle, setPreviewArticle] = useState<CmsArticle | null>(null);

  const handleCopyTemplate = async () => {
    try {
      await navigator.clipboard.writeText(ARTICLE_PASTE_TEMPLATE);
      setTemplateCopied(true);
      window.setTimeout(() => setTemplateCopied(false), 2400);
    } catch {
      setTemplateCopied(false);
    }
  };

  const handleImportPaste = () => {
    if (!pasteText.trim()) {
      setError('Cole o texto da matéria antes de preencher.');
      return;
    }
    const { filledCount, ...parsed } = parsePastedArticle(pasteText);
    if (filledCount === 0) {
      setError('Não foi possível identificar o conteúdo. Use o modelo acima.');
      return;
    }
    setForm({
      ...emptyArticleForm(),
      ...parsed,
      originalSourceText: parsed.content || pasteText.trim(),
    });
    setRevisions([]);
    setShowRevisions(false);
    setShowOriginal(false);
    setEditing('new');
    setImporterOpen(false);
    setPasteText('');
    setError(null);
    setFeedback(
      'Campos preenchidos automaticamente! Confira, escolha a foto no Acervo e toque em Salvar Matéria.'
    );
  };

  const startNew = () => {
    setForm(emptyArticleForm());
    setRevisions([]);
    setShowRevisions(false);
    setShowOriginal(false);
    setEditing('new');
    setFeedback(null);
    setError(null);
  };

  const startEdit = async (article: CmsArticle) => {
    setForm({
      title: article.title,
      titleEn: article.titleEn,
      slug: article.slug,
      subtitle: article.subtitle,
      excerpt: article.excerpt,
      content: article.content,
      originalSourceText: article.originalSourceText,
      category: article.category,
      author: article.author,
      creditsText: article.credits
        .map((c) => `${c.role}: ${c.name}`)
        .join('\n'),
      image: article.image,
      imageAlt: article.imageAlt,
      imageCaption: article.imageCaption,
      editionId: article.editionId,
      status: article.status,
      isSpecialFeature: article.isSpecialFeature,
      dateLabel: article.dateLabel || formatDatePtBR(),
      revisionNote: '',
    });
    setEditing(article);
    setShowRevisions(false);
    setShowOriginal(false);
    setFeedback(null);
    setError(null);
    try {
      const revs = await listArticleRevisions(article.id);
      setRevisions(revs);
    } catch {
      setRevisions([]);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setFeedback(null);

    const slug = normalizeSlug(form.slug || form.title);
    if (!form.title.trim() || !form.content.trim()) {
      setError('Informe ao menos a manchete PT e o texto completo.');
      return;
    }
    if (!isValidSlug(slug)) {
      setError('Slug inválido. Use letras minúsculas, números e hífens.');
      return;
    }

    setSaving(true);
    try {
      const existing = editing !== 'new' && editing !== null ? editing : undefined;
      await saveArticle(
        {
          slug,
          title: form.title,
          titleEn: form.titleEn,
          subtitle: form.subtitle,
          excerpt: form.excerpt,
          content: form.content,
          category: form.category,
          author: form.author,
          credits: parseCredits(form.creditsText),
          image: form.image,
          imageAlt: form.imageAlt,
          imageCaption: form.imageCaption,
          editionId: form.editionId,
          status: form.status,
          isSpecialFeature: form.isSpecialFeature,
          dateLabel: form.dateLabel,
          originalSourceText:
            existing?.originalSourceText ??
            (form.originalSourceText.trim() || form.content),
          createdBy: existing?.createdBy ?? actor.uid,
        },
        {
          uid: actor.uid,
          email: actor.email,
          revisionNote: form.revisionNote,
        },
        existing
      );
      await onReload();
      setEditing(null);
      setFeedback(
        existing
          ? 'Matéria atualizada. Texto original preservado e revisão registrada.'
          : 'Matéria criada com cópia imutável do texto original.'
      );
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Erro ao salvar matéria.'
      );
    } finally {
      setSaving(false);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteArticle(deleteTarget.id);
      await onReload();
      setDeleteTarget(null);
      setFeedback('Matéria excluída.');
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Erro ao excluir matéria.'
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
            Redação Editorial
          </p>
          <h1 className="font-serif text-3xl sm:text-4xl font-medium text-[#0B0B0B]">
            Matérias
          </h1>
          <p className="text-sm text-[#66645E]">
            Editor confortável para celular com importação rápida e cópia
            imutável do texto original.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
          <button
            type="button"
            onClick={() => {
              setImporterOpen((prev) => !prev);
              setError(null);
            }}
            className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 border border-[#967B4F] text-[#0B0B0B] text-xs uppercase tracking-[0.12em] hover:bg-[#EFECE5] cursor-pointer whitespace-nowrap"
          >
            <ClipboardPaste className="w-4 h-4 text-[#967B4F]" strokeWidth={1.5} />
            Colar Matéria Pronta
          </button>
          <button
            type="button"
            onClick={startNew}
            className="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 bg-[#0B0B0B] text-[#F7F5F0] text-xs uppercase tracking-[0.14em] hover:bg-[#967B4F] cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-4 h-4" strokeWidth={1.5} />
            Nova Matéria
          </button>
        </div>
      </header>

      {importerOpen && (
        <section
          aria-label="Importar matéria pronta"
          className="bg-[#FFFFFF] border border-[#967B4F]/55 p-5 sm:p-6 space-y-4"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="space-y-1">
              <p className="text-xs uppercase tracking-[0.14em] text-[#967B4F] font-medium">
                Atalho de 1 toque
              </p>
              <h2 className="font-serif text-2xl font-medium text-[#0B0B0B]">
                Colar Matéria Pronta
              </h2>
              <p className="text-sm text-[#595751] leading-relaxed">
                Copie o modelo abaixo, peça ao Gemini ou ChatGPT para escrever a
                matéria nesse formato, cole aqui e toque em preencher.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setImporterOpen(false)}
              aria-label="Fechar importador"
              className="p-1.5 text-[#66645E] hover:text-[#0B0B0B] cursor-pointer shrink-0"
            >
              <X className="w-5 h-5" strokeWidth={1.5} />
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => void handleCopyTemplate()}
              className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 bg-[#EFECE5] border border-[#0B0B0B]/15 text-xs uppercase tracking-[0.1em] text-[#0B0B0B] hover:border-[#967B4F] cursor-pointer"
            >
              {templateCopied ? (
                <>
                  <Check className="w-3.5 h-3.5 text-[#967B4F]" strokeWidth={1.75} />
                  Modelo copiado!
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" strokeWidth={1.5} />
                  Copiar modelo
                </>
              )}
            </button>
            <span className="text-xs text-[#66645E]">
              Editorias aceitas: Moda, Luxo, Negócios, Sociedade, Estilo de Vida, Cultura, Eventos, Personalidades
            </span>
          </div>

          <label className="block space-y-1.5">
            <span className="text-xs uppercase tracking-[0.12em] text-[#595751]">
              Cole aqui a matéria pronta
            </span>
            <textarea
              rows={8}
              value={pasteText}
              onChange={(e) => setPasteText(e.target.value)}
              placeholder={ARTICLE_PASTE_TEMPLATE}
              className="w-full p-3.5 bg-[#F7F5F0] border border-[#0B0B0B]/20 text-sm leading-relaxed focus:border-[#967B4F] focus:outline-none"
            />
          </label>

          <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2.5">
            <button
              type="button"
              onClick={() => {
                setImporterOpen(false);
                setPasteText('');
              }}
              className="min-h-[44px] px-5 border border-[#0B0B0B]/25 text-xs uppercase tracking-[0.12em] cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="button"
              onClick={handleImportPaste}
              className="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 bg-[#0B0B0B] text-[#F7F5F0] text-xs uppercase tracking-[0.13em] font-medium hover:bg-[#967B4F] cursor-pointer"
            >
              <ClipboardPaste className="w-4 h-4" strokeWidth={1.5} />
              Preencher campos automaticamente
            </button>
          </div>
        </section>
      )}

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

      {editing !== null && (
        <form
          onSubmit={(e) => void handleSubmit(e)}
          className="bg-[#FFFFFF] border border-[#0B0B0B]/15 p-5 sm:p-7 space-y-5"
        >
          <div className="flex items-center justify-between pb-3 border-b border-[#0B0B0B]/10">
            <h2 className="font-serif text-2xl font-medium text-[#0B0B0B]">
              {editing === 'new' ? 'Nova Matéria' : 'Editar Matéria'}
            </h2>
            <div className="flex items-center gap-2">
              {editing !== 'new' && (
                <>
                  <button
                    type="button"
                    onClick={() => setShowOriginal((v) => !v)}
                    className="min-h-[36px] px-3 border border-[#0B0B0B]/20 text-[11px] uppercase tracking-[0.1em] hover:bg-[#EFECE5] cursor-pointer"
                  >
                    Original
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowRevisions((v) => !v)}
                    className="inline-flex items-center gap-1 min-h-[36px] px-3 border border-[#0B0B0B]/20 text-[11px] uppercase tracking-[0.1em] hover:bg-[#EFECE5] cursor-pointer"
                  >
                    <History className="w-3.5 h-3.5" strokeWidth={1.5} />
                    Revisões ({revisions.length})
                  </button>
                </>
              )}
              <button
                type="button"
                onClick={() => setEditing(null)}
                aria-label="Cancelar"
                className="p-1.5 text-[#66645E] hover:text-[#0B0B0B] cursor-pointer"
              >
                <X className="w-5 h-5" strokeWidth={1.5} />
              </button>
            </div>
          </div>

          {showOriginal && editing !== 'new' && (
            <div className="p-4 bg-[#EFECE5] border border-[#967B4F]/40 space-y-2">
              <p className="text-[11px] uppercase tracking-[0.14em] text-[#967B4F] font-medium">
                Texto Original Imutável (originalSourceText)
              </p>
              <pre className="whitespace-pre-wrap font-sans text-xs leading-relaxed text-[#0B0B0B]/85 max-h-56 overflow-y-auto">
                {editing.originalSourceText}
              </pre>
            </div>
          )}

          {showRevisions && editing !== 'new' && (
            <div className="p-4 bg-[#F7F5F0] border border-[#0B0B0B]/12 space-y-3 max-h-64 overflow-y-auto">
              <p className="text-[11px] uppercase tracking-[0.14em] text-[#0B0B0B] font-medium">
                Histórico de Revisões
              </p>
              {revisions.length === 0 ? (
                <p className="text-xs text-[#66645E]">
                  Nenhuma revisão registrada ainda.
                </p>
              ) : (
                <ul className="divide-y divide-[#0B0B0B]/10 space-y-2">
                  {revisions.map((rev) => (
                    <li key={rev.id} className="pt-2 first:pt-0 text-xs space-y-0.5">
                      <p className="font-medium text-[#0B0B0B]">
                        {rev.note || 'Revisão editorial'}
                      </p>
                      <p className="text-[#66645E]">
                        {rev.editedByEmail || rev.editedBy} ·{' '}
                        {rev.createdAt
                          ? new Date(rev.createdAt).toLocaleString('pt-BR')
                          : 'Recente'}
                      </p>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="space-y-1.5 block">
              <span className="text-[11px] uppercase tracking-[0.12em] text-[#66645E]">
                Manchete (PT) *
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
                Chamada (EN)
              </span>
              <input
                type="text"
                value={form.titleEn}
                onChange={(e) => setForm({ ...form, titleEn: e.target.value })}
                className="w-full min-h-[44px] px-3 bg-[#F7F5F0] border border-[#0B0B0B]/20 text-sm focus:border-[#967B4F] focus:outline-none"
              />
            </label>

            <label className="space-y-1.5 block">
              <span className="text-[11px] uppercase tracking-[0.12em] text-[#66645E]">
                Editoria (8 oficiais)
              </span>
              <select
                value={form.category}
                onChange={(e) =>
                  setForm({
                    ...form,
                    category: e.target.value as OfficialCategory,
                  })
                }
                className="w-full min-h-[44px] px-3 bg-[#F7F5F0] border border-[#0B0B0B]/20 text-sm focus:border-[#967B4F] focus:outline-none"
              >
                {OFFICIAL_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </label>

            <label className="space-y-1.5 block">
              <span className="text-[11px] uppercase tracking-[0.12em] text-[#66645E]">
                Status
              </span>
              <select
                value={form.status}
                onChange={(e) =>
                  setForm({ ...form, status: e.target.value as ArticleStatus })
                }
                className="w-full min-h-[44px] px-3 bg-[#F7F5F0] border border-[#0B0B0B]/20 text-sm focus:border-[#967B4F] focus:outline-none"
              >
                {Object.entries(ARTICLE_STATUS_LABELS).map(([val, label]) => (
                  <option key={val} value={val}>
                    {label}
                  </option>
                ))}
              </select>
            </label>

            <label className="space-y-1.5 block">
              <span className="text-[11px] uppercase tracking-[0.12em] text-[#66645E]">
                Slug *
              </span>
              <input
                type="text"
                value={form.slug}
                onChange={(e) =>
                  setForm({ ...form, slug: normalizeSlug(e.target.value) })
                }
                placeholder="gerado-automaticamente-se-vazio"
                className="w-full min-h-[44px] px-3 bg-[#F7F5F0] border border-[#0B0B0B]/20 text-sm font-mono focus:border-[#967B4F] focus:outline-none"
              />
            </label>

            <label className="space-y-1.5 block">
              <span className="text-[11px] uppercase tracking-[0.12em] text-[#66645E]">
                Edição associada
              </span>
              <select
                value={form.editionId}
                onChange={(e) =>
                  setForm({ ...form, editionId: e.target.value })
                }
                className="w-full min-h-[44px] px-3 bg-[#F7F5F0] border border-[#0B0B0B]/20 text-sm focus:border-[#967B4F] focus:outline-none"
              >
                <option value="">Sem edição associada</option>
                {editions.map((ed) => (
                  <option key={ed.id} value={ed.id}>
                    {ed.number} — {ed.title}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <label className="space-y-1.5 block">
            <span className="text-[11px] uppercase tracking-[0.12em] text-[#66645E]">
              Subtítulo
            </span>
            <input
              type="text"
              value={form.subtitle}
              onChange={(e) => setForm({ ...form, subtitle: e.target.value })}
              className="w-full min-h-[44px] px-3 bg-[#F7F5F0] border border-[#0B0B0B]/20 text-sm focus:border-[#967B4F] focus:outline-none"
            />
          </label>

          <label className="space-y-1.5 block">
            <span className="text-[11px] uppercase tracking-[0.12em] text-[#66645E]">
              Resumo (Excerpt)
            </span>
            <textarea
              rows={2}
              value={form.excerpt}
              onChange={(e) => setForm({ ...form, excerpt: e.target.value })}
              className="w-full p-3 bg-[#F7F5F0] border border-[#0B0B0B]/20 text-sm focus:border-[#967B4F] focus:outline-none"
            />
          </label>

          <label className="space-y-1.5 block">
            <span className="text-[11px] uppercase tracking-[0.12em] text-[#66645E]">
              Texto completo (separe parágrafos com linha em branco) *
            </span>
            <textarea
              rows={9}
              required
              value={form.content}
              onChange={(e) => setForm({ ...form, content: e.target.value })}
              className="w-full p-3.5 bg-[#F7F5F0] border border-[#0B0B0B]/20 text-[15px] leading-[1.7] focus:border-[#967B4F] focus:outline-none"
            />
            <span className="block text-[11px] text-[#66645E]">
              Dica: use <strong>**negrito**</strong> ou <em>*itálico*</em> para
              destacar palavras e marcas.
            </span>
          </label>

          {editing === 'new' && (
            <label className="space-y-1.5 block">
              <span className="text-[11px] uppercase tracking-[0.12em] text-[#967B4F]">
                Material original fornecido pela administração (imutável após salvar)
              </span>
              <textarea
                rows={4}
                placeholder="Opcional: se vazio, salva automaticamente uma cópia do texto completo acima."
                value={form.originalSourceText}
                onChange={(e) =>
                  setForm({ ...form, originalSourceText: e.target.value })
                }
                className="w-full p-3 bg-[#EFECE5] border border-[#967B4F]/40 text-xs leading-relaxed focus:border-[#967B4F] focus:outline-none"
              />
            </label>
          )}

          <div className="space-y-1.5">
            <span className="text-[11px] uppercase tracking-[0.12em] text-[#66645E] block">
              Fotografia principal
            </span>
            <div className="flex gap-2">
              <input
                type="text"
                value={form.image}
                onChange={(e) => setForm({ ...form, image: e.target.value })}
                placeholder="https://... ou selecione do acervo"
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
              <span className="text-[11px] uppercase tracking-[0.12em] text-[#66645E]">
                Autor(a)
              </span>
              <input
                type="text"
                value={form.author}
                onChange={(e) => setForm({ ...form, author: e.target.value })}
                className="w-full min-h-[44px] px-3 bg-[#F7F5F0] border border-[#0B0B0B]/20 text-sm focus:border-[#967B4F] focus:outline-none"
              />
            </label>

            <label className="space-y-1.5 block">
              <span className="text-[11px] uppercase tracking-[0.12em] text-[#66645E]">
                Data exibida
              </span>
              <input
                type="text"
                value={form.dateLabel}
                onChange={(e) =>
                  setForm({ ...form, dateLabel: e.target.value })
                }
                className="w-full min-h-[44px] px-3 bg-[#F7F5F0] border border-[#0B0B0B]/20 text-sm focus:border-[#967B4F] focus:outline-none"
              />
            </label>
          </div>

          <label className="space-y-1.5 block">
            <span className="text-[11px] uppercase tracking-[0.12em] text-[#66645E]">
              Créditos (um por linha — ex.: Fotografia: Arquivo MONARCH)
            </span>
            <textarea
              rows={3}
              value={form.creditsText}
              onChange={(e) =>
                setForm({ ...form, creditsText: e.target.value })
              }
              className="w-full p-3 bg-[#F7F5F0] border border-[#0B0B0B]/20 text-sm focus:border-[#967B4F] focus:outline-none"
            />
          </label>

          {editing !== 'new' && (
            <label className="space-y-1.5 block">
              <span className="text-[11px] uppercase tracking-[0.12em] text-[#66645E]">
                Nota desta revisão (opcional)
              </span>
              <input
                type="text"
                placeholder="Ex.: Ajuste de pontuação e legenda"
                value={form.revisionNote}
                onChange={(e) =>
                  setForm({ ...form, revisionNote: e.target.value })
                }
                className="w-full min-h-[44px] px-3 bg-[#F7F5F0] border border-[#0B0B0B]/20 text-sm focus:border-[#967B4F] focus:outline-none"
              />
            </label>
          )}

          <label className="inline-flex items-center gap-2 text-xs text-[#0B0B0B] cursor-pointer">
            <input
              type="checkbox"
              checked={form.isSpecialFeature}
              onChange={(e) =>
                setForm({ ...form, isSpecialFeature: e.target.checked })
              }
              className="accent-[#0B0B0B] w-4 h-4"
            />
            Destacar em Reportagens Especiais (/features)
          </label>

          <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2.5 pt-3 border-t border-[#0B0B0B]/10">
            <button
              type="button"
              onClick={() => setEditing(null)}
              className="min-h-[44px] px-5 border border-[#0B0B0B]/25 text-xs uppercase tracking-[0.12em] cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={saving}
              className="min-h-[44px] px-6 bg-[#0B0B0B] text-[#F7F5F0] text-xs uppercase tracking-[0.14em] font-medium hover:bg-[#967B4F] disabled:opacity-50 cursor-pointer"
            >
              {saving ? 'Salvando...' : 'Salvar Matéria'}
            </button>
          </div>
        </form>
      )}

      {/* Articles List */}
      {articles.length === 0 ? (
        <div className="bg-[#FFFFFF] border border-[#0B0B0B]/12 py-14 px-6 text-center space-y-2">
          <p className="font-serif text-2xl text-[#0B0B0B]">
            Nenhuma matéria cadastrada ainda
          </p>
          <p className="text-sm text-[#66645E]">
            As matérias publicadas aqui aparecem automaticamente nas editorias e
            na página inicial.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {articles.map((article) => (
            <article
              key={article.id}
              className="bg-[#FFFFFF] border border-[#0B0B0B]/12 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div className="space-y-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2 text-[11px] text-[#66645E]">
                  <span className="uppercase tracking-[0.14em] text-[#967B4F] font-medium">
                    {article.category}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{ARTICLE_STATUS_LABELS[article.status]}</span>
                  <span aria-hidden="true">·</span>
                  <span>{article.readTime}</span>
                </div>
                <h2 className="font-serif text-xl sm:text-2xl font-medium text-[#0B0B0B] leading-tight truncate">
                  {article.title}
                </h2>
                {article.titleEn && (
                  <p className="text-xs italic text-[#66645E] truncate">
                    {article.titleEn}
                  </p>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setPreviewArticle(article)}
                  className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 border border-[#0B0B0B]/25 text-[#0B0B0B] text-[11px] uppercase tracking-[0.12em] hover:border-[#967B4F] hover:text-[#967B4F] cursor-pointer"
                >
                  <Eye className="w-3.5 h-3.5" strokeWidth={1.5} />
                  Prévia
                </button>
                <button
                  type="button"
                  onClick={() => void startEdit(article)}
                  className="inline-flex items-center gap-1.5 min-h-[40px] px-4 bg-[#0B0B0B] text-[#F7F5F0] text-[11px] uppercase tracking-[0.12em] hover:bg-[#967B4F] cursor-pointer"
                >
                  <Edit3 className="w-3.5 h-3.5" strokeWidth={1.5} />
                  Editar
                </button>
                <button
                  type="button"
                  onClick={() => setDeleteTarget(article)}
                  aria-label="Excluir matéria"
                  className="inline-flex items-center justify-center min-h-[40px] px-3 border border-[#7A3528]/30 text-[#7A3528] hover:bg-[#7A3528]/10 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" strokeWidth={1.5} />
                </button>
              </div>
            </article>
          ))}
        </div>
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
        title="Excluir matéria?"
        description={`A matéria "${deleteTarget?.title ?? ''}" será removida do Firestore.`}
        confirmLabel="Excluir"
        danger
        busy={deleting}
        onConfirm={() => void confirmDelete()}
        onCancel={() => setDeleteTarget(null)}
      />

      {previewArticle && (
        <div
          className="fixed inset-0 z-[85] flex items-center justify-center p-2 sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-label="Prévia da matéria no site"
        >
          <div
            className="fixed inset-0 bg-[#0B0B0B]/80 backdrop-blur-[2px]"
            onClick={() => setPreviewArticle(null)}
          />
          <div className="relative z-10 w-full max-w-2xl h-[92dvh] sm:h-auto sm:max-h-[92dvh] bg-[#F7F5F0] text-[#0B0B0B] border border-[#0B0B0B]/20 shadow-2xl flex flex-col overflow-hidden">
            <div className="flex items-center justify-between gap-2 px-4 sm:px-6 h-14 border-b border-[#0B0B0B]/12 bg-[#FFFFFF] shrink-0">
              <p className="text-xs uppercase tracking-[0.14em] text-[#967B4F] truncate">
                Prévia do Site · {previewArticle.category}
              </p>
              <button
                type="button"
                onClick={() => setPreviewArticle(null)}
                aria-label="Fechar prévia da matéria"
                className="inline-flex items-center justify-center w-9 h-9 text-[#0B0B0B] hover:text-[#967B4F] cursor-pointer"
              >
                <X className="w-5 h-5" strokeWidth={1.5} />
              </button>
            </div>
            <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain touch-pan-y px-5 sm:px-8 pt-6 pb-12 sm:py-8 space-y-6">
              <header className="space-y-2 pb-5 border-b border-[#0B0B0B]/12">
                <p className="text-xs uppercase tracking-[0.16em] text-[#967B4F]">
                  {previewArticle.category} ·{' '}
                  {ARTICLE_STATUS_LABELS[previewArticle.status]}
                </p>
                <h2 className="font-serif text-3xl sm:text-4xl font-bold tracking-[-0.015em] leading-[1.1] text-[#0B0B0B]">
                  {previewArticle.title}
                </h2>
                {previewArticle.subtitle && (
                  <p className="text-base text-[#595751] leading-relaxed">
                    {previewArticle.subtitle}
                  </p>
                )}
                {(previewArticle.author || previewArticle.dateLabel) && (
                  <p className="text-xs uppercase tracking-[0.12em] text-[#0B0B0B]/75 pt-1">
                    {[previewArticle.author, previewArticle.dateLabel]
                      .filter(Boolean)
                      .join(' · ')}
                  </p>
                )}
              </header>

              {previewArticle.image && (
                <figure className="space-y-2">
                  <EditorialImage
                    src={previewArticle.image}
                    alt={previewArticle.imageAlt || previewArticle.title}
                    fit="contain"
                    className="w-full"
                    imgClassName="max-h-[60dvh]"
                    loading="eager"
                  />
                  {previewArticle.imageCaption && (
                    <figcaption className="font-serif italic text-sm text-[#595751] text-center">
                      {previewArticle.imageCaption}
                    </figcaption>
                  )}
                </figure>
              )}

              <div className="space-y-5 text-[16px] leading-[1.8] text-[#0B0B0B]/92">
                {previewArticle.content
                  .split(/\n{2,}/)
                  .map((p) => p.trim())
                  .filter(Boolean)
                  .map((paragraph, idx) => (
                    <p key={idx}>
                      <RichTextInline text={paragraph} />
                    </p>
                  ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
