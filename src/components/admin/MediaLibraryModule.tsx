import { useMemo, useState, type ChangeEvent, type FormEvent } from 'react';
import { Plus, Search, Trash2, Upload, X } from 'lucide-react';
import type { CmsMediaItem } from '../../types/admin';
import {
  checkMediaUsage,
  createMediaItem,
  deleteMediaItem,
  uploadMediaFileToStorage,
} from '../../lib/cmsService';
import { isFirebaseStorageEnabled } from '../../lib/firebase';
import { isSafeMediaUrl } from '../../lib/urlSafety';
import { EditorialImage } from '../EditorialImage';
import { ConfirmDialog } from './ConfirmDialog';

interface MediaLibraryModuleProps {
  mediaItems: CmsMediaItem[];
  actor: { uid: string; email: string };
  onReload: () => Promise<void>;
}

export function MediaLibraryModule({
  mediaItems,
  actor,
  onReload,
}: MediaLibraryModuleProps) {
  const [query, setQuery] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [credit, setCredit] = useState('');
  const [url, setUrl] = useState('');
  const [alt, setAlt] = useState('');
  const [storagePath, setStoragePath] = useState<string | undefined>();
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<CmsMediaItem | null>(null);
  const [deleting, setDeleting] = useState(false);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return mediaItems;
    return mediaItems.filter(
      (item) =>
        item.name.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q) ||
        item.credit.toLowerCase().includes(q)
    );
  }, [mediaItems, query]);

  const handleFileUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setError(null);
    try {
      const result = await uploadMediaFileToStorage(file);
      setUrl(result.url);
      setStoragePath(result.storagePath);
      if (!name) setName(file.name.replace(/\.[^.]+$/, ''));
      setFeedback('Upload concluído no Firebase Storage.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Falha no upload.');
    } finally {
      setUploading(false);
    }
  };

  const handleCreate = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setFeedback(null);

    if (!name.trim() || !url.trim()) {
      setError('Informe o nome e a URL autorizada da imagem.');
      return;
    }
    if (!isSafeMediaUrl(url)) {
      setError('URL inválida. Use apenas https://, http:// ou caminhos internos seguros.');
      return;
    }

    setSaving(true);
    try {
      await createMediaItem({
        name,
        description,
        credit,
        url,
        alt: alt || name,
        storagePath,
        tags: [],
        createdBy: actor.uid,
      });
      await onReload();
      setName('');
      setDescription('');
      setCredit('');
      setUrl('');
      setAlt('');
      setStoragePath(undefined);
      setFormOpen(false);
      setFeedback('Fotografia catalogada na Media Library.');
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Erro ao catalogar imagem.'
      );
    } finally {
      setSaving(false);
    }
  };

  const attemptDelete = async (item: CmsMediaItem) => {
    setError(null);
    setFeedback(null);
    try {
      const usages = await checkMediaUsage(item.url);
      if (usages.length > 0) {
        setError(
          `Esta imagem não pode ser excluída porque está em uso em: ${usages.join(', ')}.`
        );
        return;
      }
      setDeleteTarget(item);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Não foi possível verificar o uso da imagem.'
      );
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteMediaItem(deleteTarget.id);
      await onReload();
      setDeleteTarget(null);
      setFeedback('Fotografia removida do acervo.');
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Erro ao excluir imagem.'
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
            Acervo Fotográfico
          </p>
          <h1 className="font-serif text-3xl sm:text-4xl font-medium text-[#0B0B0B]">
            Media Library
          </h1>
          <p className="text-sm text-[#66645E]">
            Catalogue imagens por URL autorizada com proteção contra exclusão de
            arquivos em uso.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setFormOpen((v) => !v)}
          className="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 bg-[#0B0B0B] text-[#F7F5F0] text-xs uppercase tracking-[0.14em] hover:bg-[#967B4F] cursor-pointer whitespace-nowrap self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" strokeWidth={1.5} />
          Adicionar Fotografia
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

      {formOpen && (
        <form
          onSubmit={(e) => void handleCreate(e)}
          className="bg-[#FFFFFF] border border-[#0B0B0B]/15 p-5 sm:p-6 space-y-4"
        >
          <div className="flex items-center justify-between pb-3 border-b border-[#0B0B0B]/10">
            <h2 className="font-serif text-2xl font-medium text-[#0B0B0B]">
              Catalogar Fotografia
            </h2>
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              aria-label="Fechar"
              className="p-1.5 text-[#66645E] hover:text-[#0B0B0B] cursor-pointer"
            >
              <X className="w-5 h-5" strokeWidth={1.5} />
            </button>
          </div>

          {isFirebaseStorageEnabled && (
            <label className="flex items-center justify-center gap-2 min-h-[46px] px-4 border border-dashed border-[#967B4F] bg-[#EFECE5]/60 text-xs uppercase tracking-[0.12em] text-[#0B0B0B] cursor-pointer hover:bg-[#EFECE5]">
              <Upload className="w-4 h-4 text-[#967B4F]" strokeWidth={1.5} />
              {uploading
                ? 'Enviando para Firebase Storage...'
                : 'Enviar arquivo (Firebase Storage)'}
              <input
                type="file"
                accept="image/*"
                onChange={(e) => void handleFileUpload(e)}
                className="sr-only"
                disabled={uploading}
              />
            </label>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="space-y-1.5 block">
              <span className="text-[11px] uppercase tracking-[0.12em] text-[#66645E]">
                Nome *
              </span>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full min-h-[44px] px-3 bg-[#F7F5F0] border border-[#0B0B0B]/20 text-sm focus:border-[#967B4F] focus:outline-none"
              />
            </label>

            <label className="space-y-1.5 block">
              <span className="text-[11px] uppercase tracking-[0.12em] text-[#66645E]">
                Crédito / Fotógrafo
              </span>
              <input
                type="text"
                value={credit}
                onChange={(e) => setCredit(e.target.value)}
                className="w-full min-h-[44px] px-3 bg-[#F7F5F0] border border-[#0B0B0B]/20 text-sm focus:border-[#967B4F] focus:outline-none"
              />
            </label>
          </div>

          <label className="space-y-1.5 block">
            <span className="text-[11px] uppercase tracking-[0.12em] text-[#66645E]">
              URL autorizada (https:// ou caminho interno) *
            </span>
            <input
              type="text"
              required
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://..."
              className="w-full min-h-[44px] px-3 bg-[#F7F5F0] border border-[#0B0B0B]/20 text-sm focus:border-[#967B4F] focus:outline-none"
            />
          </label>

          <label className="space-y-1.5 block">
            <span className="text-[11px] uppercase tracking-[0.12em] text-[#66645E]">
              Descrição
            </span>
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full min-h-[44px] px-3 bg-[#F7F5F0] border border-[#0B0B0B]/20 text-sm focus:border-[#967B4F] focus:outline-none"
            />
          </label>

          <label className="space-y-1.5 block">
            <span className="text-[11px] uppercase tracking-[0.12em] text-[#66645E]">
              Texto alternativo (Alt)
            </span>
            <input
              type="text"
              value={alt}
              onChange={(e) => setAlt(e.target.value)}
              className="w-full min-h-[44px] px-3 bg-[#F7F5F0] border border-[#0B0B0B]/20 text-sm focus:border-[#967B4F] focus:outline-none"
            />
          </label>

          <div className="flex justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              className="min-h-[44px] px-5 border border-[#0B0B0B]/25 text-xs uppercase tracking-[0.12em] cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={saving || uploading}
              className="min-h-[44px] px-6 bg-[#0B0B0B] text-[#F7F5F0] text-xs uppercase tracking-[0.14em] hover:bg-[#967B4F] disabled:opacity-50 cursor-pointer"
            >
              {saving ? 'Salvando...' : 'Catalogar'}
            </button>
          </div>
        </form>
      )}

      {/* Search */}
      <div className="relative">
        <Search
          className="w-4 h-4 text-[#66645E] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
          strokeWidth={1.5}
        />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Buscar por nome, descrição ou crédito..."
          className="w-full min-h-[44px] pl-10 pr-4 bg-[#FFFFFF] border border-[#0B0B0B]/15 text-sm focus:border-[#967B4F] focus:outline-none"
        />
      </div>

      {/* Gallery */}
      {filtered.length === 0 ? (
        <div className="bg-[#FFFFFF] border border-[#0B0B0B]/12 py-14 px-6 text-center space-y-2">
          <p className="font-serif text-2xl text-[#0B0B0B]">
            Nenhuma fotografia no acervo
          </p>
          <p className="text-sm text-[#66645E]">
            {isFirebaseStorageEnabled
              ? 'Adicione por URL autorizada ou envie um arquivo pelo Firebase Storage.'
              : 'Cadastre fotografias por URL autorizada. Upload opcional requer VITE_FIREBASE_STORAGE_ENABLED="true".'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {filtered.map((item) => (
            <article
              key={item.id}
              className="bg-[#FFFFFF] border border-[#0B0B0B]/12 overflow-hidden flex flex-col"
            >
              <EditorialImage
                src={item.url}
                alt={item.alt || item.name}
                className="aspect-[4/3] w-full"
              />
              <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                <div className="space-y-1">
                  <h2 className="font-serif text-xl font-medium text-[#0B0B0B] truncate">
                    {item.name}
                  </h2>
                  {item.description && (
                    <p className="text-xs text-[#66645E] line-clamp-2">
                      {item.description}
                    </p>
                  )}
                  <p className="text-[11px] text-[#967B4F] truncate">
                    {item.credit || 'Sem crédito'}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => void attemptDelete(item)}
                  className="inline-flex items-center justify-center gap-1.5 min-h-[38px] w-full border border-[#7A3528]/30 text-[11px] uppercase tracking-[0.12em] text-[#7A3528] hover:bg-[#7A3528]/10 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" strokeWidth={1.5} />
                  Excluir
                </button>
              </div>
            </article>
          ))}
        </div>
      )}

      <ConfirmDialog
        open={deleteTarget !== null}
        title="Excluir fotografia?"
        description={`"${deleteTarget?.name ?? ''}" não está vinculada a nenhuma edição, matéria ou proposta de capa. Deseja removê-la do acervo?`}
        confirmLabel="Excluir"
        danger
        busy={deleting}
        onConfirm={() => void confirmDelete()}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
