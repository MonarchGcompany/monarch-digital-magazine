import { useEffect, useMemo, useState } from 'react';
import { Check, Search, X } from 'lucide-react';
import type { CmsMediaItem } from '../../types/admin';
import { EditorialImage } from '../EditorialImage';

interface MediaPickerModalProps {
  open: boolean;
  mediaItems: CmsMediaItem[];
  selectedUrl?: string;
  onSelect: (item: CmsMediaItem) => void;
  onClose: () => void;
}

export function MediaPickerModal({
  open,
  mediaItems,
  selectedUrl,
  onSelect,
  onClose,
}: MediaPickerModalProps) {
  const [query, setQuery] = useState('');

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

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

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[70] flex items-end sm:items-center justify-center p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Selecionar imagem do acervo"
    >
      <div className="fixed inset-0 bg-[#0B0B0B]/65" onClick={onClose} />
      <div className="relative z-10 w-full sm:max-w-3xl max-h-[88vh] flex flex-col bg-[#F7F5F0] text-[#0B0B0B] border border-[#0B0B0B]/15 shadow-2xl">
        <div className="flex items-center justify-between px-5 h-16 border-b border-[#0B0B0B]/12 shrink-0">
          <div>
            <p className="text-[10px] uppercase tracking-[0.16em] text-[#967B4F]">
              Media Library
            </p>
            <h3 className="font-serif text-2xl font-medium leading-none">
              Selecionar Fotografia
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar seletor de mídia"
            className="w-10 h-10 inline-flex items-center justify-center -mr-2 text-[#0B0B0B] hover:text-[#967B4F] cursor-pointer"
          >
            <X className="w-5 h-5" strokeWidth={1.5} />
          </button>
        </div>

        <div className="px-5 py-3.5 border-b border-[#0B0B0B]/10 shrink-0">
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
              className="w-full min-h-[42px] pl-10 pr-4 bg-[#FFFFFF] border border-[#0B0B0B]/15 text-sm focus:border-[#967B4F] focus:outline-none"
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-5">
          {filtered.length === 0 ? (
            <div className="py-12 text-center space-y-2">
              <p className="font-serif text-2xl text-[#0B0B0B]">
                Nenhuma imagem disponível
              </p>
              <p className="text-sm text-[#66645E]">
                Cadastre imagens autorizadas no módulo Media Library primeiro.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
              {filtered.map((item) => {
                const isSelected = selectedUrl === item.url;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      onSelect(item);
                      onClose();
                    }}
                    className={`group text-left bg-[#FFFFFF] border transition-colors cursor-pointer overflow-hidden flex flex-col ${
                      isSelected
                        ? 'border-[#967B4F] ring-1 ring-[#967B4F]'
                        : 'border-[#0B0B0B]/12 hover:border-[#0B0B0B]'
                    }`}
                  >
                    <div className="relative aspect-[4/3] w-full overflow-hidden">
                      <EditorialImage
                        src={item.url}
                        alt={item.alt || item.name}
                        className="w-full h-full"
                      />
                      {isSelected && (
                        <div className="absolute top-2 right-2 w-7 h-7 bg-[#0B0B0B] text-[#F7F5F0] flex items-center justify-center">
                          <Check className="w-4 h-4" strokeWidth={1.75} />
                        </div>
                      )}
                    </div>
                    <div className="p-2.5 space-y-0.5">
                      <p className="text-xs font-medium text-[#0B0B0B] truncate">
                        {item.name}
                      </p>
                      <p className="text-[11px] text-[#66645E] truncate">
                        {item.credit || 'Sem crédito informado'}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
