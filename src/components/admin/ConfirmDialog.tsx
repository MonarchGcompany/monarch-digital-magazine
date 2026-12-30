import { useEffect } from 'react';
import { X } from 'lucide-react';

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  danger?: boolean;
  busy?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel = 'Confirmar',
  cancelLabel = 'Cancelar',
  danger = false,
  busy = false,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !busy) onCancel();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, busy, onCancel]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[70] flex items-end sm:items-center justify-center p-0 sm:p-4"
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="confirm-dialog-title"
    >
      <div
        className="fixed inset-0 bg-[#0B0B0B]/65"
        onClick={() => !busy && onCancel()}
      />
      <div className="relative z-10 w-full sm:max-w-md bg-[#F7F5F0] text-[#0B0B0B] border border-[#0B0B0B]/15 shadow-2xl p-6 space-y-5">
        <div className="flex items-start justify-between gap-3">
          <h3
            id="confirm-dialog-title"
            className="font-serif text-2xl font-medium text-[#0B0B0B]"
          >
            {title}
          </h3>
          <button
            type="button"
            onClick={onCancel}
            disabled={busy}
            aria-label="Fechar"
            className="p-1.5 -mr-1.5 -mt-1 text-[#66645E] hover:text-[#0B0B0B] cursor-pointer"
          >
            <X className="w-4 h-4" strokeWidth={1.5} />
          </button>
        </div>

        <p className="text-sm leading-relaxed text-[#66645E]">{description}</p>

        <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2.5 pt-2">
          <button
            type="button"
            onClick={onCancel}
            disabled={busy}
            className="min-h-[44px] px-5 border border-[#0B0B0B]/25 text-xs uppercase tracking-[0.12em] text-[#0B0B0B] hover:border-[#0B0B0B] transition-colors cursor-pointer"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={busy}
            className={`min-h-[44px] px-5 text-xs uppercase tracking-[0.12em] font-medium transition-colors cursor-pointer disabled:opacity-50 ${
              danger
                ? 'bg-[#7A3528] text-[#F7F5F0] hover:bg-[#5F281E]'
                : 'bg-[#0B0B0B] text-[#F7F5F0] hover:bg-[#967B4F]'
            }`}
          >
            {busy ? 'Processando...' : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
