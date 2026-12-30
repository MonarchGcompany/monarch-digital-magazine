import { useEffect, useState } from 'react';
import { Check, Copy, MessageCircle, Share2, X } from 'lucide-react';
import type { MagazineIssue } from '../../types/editorial';
import { MANDATORY_DISCLAIMER } from '../../data/editorialData';

interface ShareModalProps {
  open: boolean;
  onClose: () => void;
  issue: MagazineIssue;
  currentPage: number;
}

export function ShareModal({
  open,
  onClose,
  issue,
  currentPage,
}: ShareModalProps) {
  const [linkCopied, setLinkCopied] = useState(false);
  const [captionCopied, setCaptionCopied] = useState(false);
  const [copyError, setCopyError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const shareUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}/magazine/${issue.slug}${
          currentPage > 1 ? `?page=${currentPage}` : ''
        }`
      : '';

  const whatsappText = encodeURIComponent(
    `MONARCH — ${issue.number}: "${issue.title}"\nFolheie a edição interativa:\n${shareUrl}\n\n${MANDATORY_DISCLAIMER}`
  );
  const whatsappUrl = `https://wa.me/?text=${whatsappText}`;

  const canUseWebShare =
    typeof navigator !== 'undefined' && typeof navigator.share === 'function';

  const copyText = async (
    value: string,
    onSuccess: () => void
  ): Promise<void> => {
    setCopyError(null);
    try {
      await navigator.clipboard.writeText(value);
      onSuccess();
    } catch {
      setCopyError(
        'Não foi possível copiar automaticamente neste navegador. Selecione e copie o texto abaixo.'
      );
    }
  };

  const handleCopyLink = () => {
    void copyText(shareUrl, () => {
      setLinkCopied(true);
      window.setTimeout(() => setLinkCopied(false), 2400);
    });
  };

  const handleCopyCaption = () => {
    const caption = `${issue.instagramCaption}\n\n${shareUrl}`;
    void copyText(caption, () => {
      setCaptionCopied(true);
      window.setTimeout(() => setCaptionCopied(false), 2400);
    });
  };

  const handleWebShare = async () => {
    if (!canUseWebShare) return;
    try {
      await navigator.share({
        title: `MONARCH — ${issue.number}: ${issue.title}`,
        text: `${issue.subtitle} ${MANDATORY_DISCLAIMER}`,
        url: shareUrl,
      });
    } catch {
      // User dismissed native share sheet
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="share-modal-title"
    >
      <div
        className="fixed inset-0 bg-[#0B0B0B]/70 backdrop-blur-[2px]"
        onClick={onClose}
      />

      <div className="relative z-10 w-full sm:max-w-md bg-[#F7F5F0] text-[#0B0B0B] border border-[#0B0B0B]/15 shadow-2xl p-6 space-y-5">
        <div className="flex items-start justify-between gap-4 pb-4 border-b border-[#0B0B0B]/12">
          <div>
            <p className="text-[11px] uppercase tracking-[0.16em] text-[#967B4F]">
              Compartilhar Edição
            </p>
            <h2
              id="share-modal-title"
              className="font-serif text-2xl sm:text-3xl font-medium text-[#0B0B0B] mt-0.5"
            >
              {issue.number} · {issue.title}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar janela de compartilhamento"
            className="inline-flex items-center justify-center w-10 h-10 -mr-2 -mt-1 text-[#0B0B0B] hover:text-[#967B4F] transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" strokeWidth={1.5} />
          </button>
        </div>

        <div className="space-y-2.5">
          {/* WhatsApp */}
          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-between w-full min-h-[48px] px-4 bg-[#0B0B0B] text-[#F7F5F0] text-xs uppercase tracking-[0.14em] font-medium hover:bg-[#967B4F] transition-colors"
          >
            <span className="inline-flex items-center gap-2.5">
              <MessageCircle className="w-4 h-4" strokeWidth={1.5} />
              Enviar pelo WhatsApp
            </span>
          </a>

          {/* Instagram caption */}
          <button
            type="button"
            onClick={handleCopyCaption}
            className="flex items-center justify-between w-full min-h-[48px] px-4 border border-[#0B0B0B] text-[#0B0B0B] text-xs uppercase tracking-[0.14em] font-medium hover:bg-[#EFECE5] transition-colors cursor-pointer"
          >
            <span className="inline-flex items-center gap-2.5">
              {captionCopied ? (
                <Check className="w-4 h-4 text-[#967B4F]" strokeWidth={1.75} />
              ) : (
                <Copy className="w-4 h-4" strokeWidth={1.5} />
              )}
              {captionCopied
                ? 'Legenda copiada'
                : 'Copiar legenda para Instagram'}
            </span>
          </button>

          {/* Direct link */}
          <button
            type="button"
            onClick={handleCopyLink}
            className="flex items-center justify-between w-full min-h-[48px] px-4 border border-[#0B0B0B]/25 text-[#0B0B0B] text-xs uppercase tracking-[0.14em] hover:border-[#0B0B0B] hover:bg-[#EFECE5] transition-colors cursor-pointer"
          >
            <span className="inline-flex items-center gap-2.5">
              {linkCopied ? (
                <Check className="w-4 h-4 text-[#967B4F]" strokeWidth={1.75} />
              ) : (
                <Copy className="w-4 h-4" strokeWidth={1.5} />
              )}
              {linkCopied ? 'Link copiado' : 'Copiar link da edição'}
            </span>
          </button>

          {/* Native Web Share */}
          {canUseWebShare && (
            <button
              type="button"
              onClick={() => void handleWebShare()}
              className="flex items-center justify-between w-full min-h-[48px] px-4 border border-[#0B0B0B]/25 text-[#0B0B0B] text-xs uppercase tracking-[0.14em] hover:border-[#0B0B0B] hover:bg-[#EFECE5] transition-colors cursor-pointer"
            >
              <span className="inline-flex items-center gap-2.5">
                <Share2 className="w-4 h-4" strokeWidth={1.5} />
                Compartilhar no dispositivo
              </span>
            </button>
          )}
        </div>

        {copyError && (
          <p className="text-xs text-[#7A3528] bg-[#EFECE5] p-3 border border-[#7A3528]/25">
            {copyError}
          </p>
        )}

        <div className="pt-2 space-y-1.5">
          <label
            htmlFor="share-direct-url"
            className="block text-[10px] uppercase tracking-[0.14em] text-[#66645E]"
          >
            Endereço direto
          </label>
          <input
            id="share-direct-url"
            type="text"
            readOnly
            value={shareUrl}
            onFocus={(e) => e.currentTarget.select()}
            className="w-full min-h-[40px] px-3 bg-[#FFFFFF] border border-[#0B0B0B]/15 text-xs text-[#66645E] select-all"
          />
        </div>
      </div>
    </div>
  );
}
