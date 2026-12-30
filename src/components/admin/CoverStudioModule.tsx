import { useEffect, useState } from 'react';
import { Check, Save } from 'lucide-react';
import type {
  CmsEdition,
  CmsMediaItem,
  CoverConfig,
  CoverProposal,
} from '../../types/admin';
import { MANDATORY_DISCLAIMER } from '../../types/editorial';
import {
  approveCoverForEdition,
  listCoverProposals,
  saveCoverProposal,
} from '../../lib/cmsService';
import { EditorialImage } from '../EditorialImage';
import { MediaPickerModal } from './MediaPickerModal';

interface CoverStudioModuleProps {
  editions: CmsEdition[];
  mediaItems: CmsMediaItem[];
  selectedEditionId: string;
  onSelectEdition: (id: string) => void;
  actor: { uid: string; email: string };
  onReload: () => Promise<void>;
}

const DEFAULT_CONFIG: CoverConfig = {
  imageUrl: '',
  issueNumber: 'EDIÇÃO 001',
  dateLabel: 'DEZEMBRO 2026',
  headline: 'The Quiet Architecture of Power',
  secondaryCallouts: ['Alta-Costura em Silêncio', 'Sociedade & Protocolo'],
  fontStyle: 'serif-italic',
  alignment: 'left',
  theme: 'photo-dark',
  showDisclaimer: true,
};

export function CoverStudioModule({
  editions,
  mediaItems,
  selectedEditionId,
  onSelectEdition,
  actor,
  onReload,
}: CoverStudioModuleProps) {
  const activeEdition =
    editions.find((ed) => ed.id === selectedEditionId) ?? editions[0];

  const [config, setConfig] = useState<CoverConfig>(DEFAULT_CONFIG);
  const [calloutsText, setCalloutsText] = useState(
    DEFAULT_CONFIG.secondaryCallouts.join('\n')
  );
  const [proposalName, setProposalName] = useState('');
  const [proposals, setProposals] = useState<CoverProposal[]>([]);
  const [activeProposalId, setActiveProposalId] = useState<string | null>(null);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!activeEdition) return;
    const base: CoverConfig = activeEdition.coverConfig ?? {
      imageUrl: activeEdition.coverImage || '',
      issueNumber: activeEdition.number,
      dateLabel: activeEdition.dateLabel || String(activeEdition.year),
      headline: activeEdition.title,
      secondaryCallouts: activeEdition.theme
        ? [activeEdition.theme]
        : ['Moda · Sociedade · Cultura'],
      fontStyle: 'serif-italic',
      alignment: 'left',
      theme: activeEdition.coverImage ? 'photo-dark' : 'obsidian',
      showDisclaimer: true,
    };
    setConfig(base);
    setCalloutsText(base.secondaryCallouts.join('\n'));
    setActiveProposalId(null);

    void listCoverProposals(activeEdition.id)
      .then(setProposals)
      .catch(() => setProposals([]));
  }, [activeEdition?.id]);

  const syncedConfig: CoverConfig = {
    ...config,
    secondaryCallouts: calloutsText
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean)
      .slice(0, 4),
  };

  const handleSaveProposal = async () => {
    if (!activeEdition) return;
    setError(null);
    setFeedback(null);
    setSaving(true);
    try {
      const label =
        proposalName.trim() || `Proposta ${proposals.length + 1} — ${activeEdition.number}`;
      const newId = await saveCoverProposal(
        activeEdition.id,
        label,
        syncedConfig,
        actor.uid,
        false
      );
      setActiveProposalId(newId);
      setProposalName('');
      const refreshed = await listCoverProposals(activeEdition.id);
      setProposals(refreshed);
      setFeedback(`Proposta "${label}" salva com sucesso.`);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Erro ao salvar proposta.'
      );
    } finally {
      setSaving(false);
    }
  };

  const handleApproveCover = async () => {
    if (!activeEdition) return;
    setError(null);
    setFeedback(null);
    setSaving(true);
    try {
      await approveCoverForEdition(
        activeEdition.id,
        activeProposalId,
        syncedConfig
      );
      await onReload();
      const refreshed = await listCoverProposals(activeEdition.id);
      setProposals(refreshed);
      setFeedback(
        `Capa definitiva aplicada e aprovada para ${activeEdition.number}.`
      );
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Erro ao aprovar capa definitiva.'
      );
    } finally {
      setSaving(false);
    }
  };

  const alignClass =
    syncedConfig.alignment === 'center'
      ? 'text-center items-center'
      : syncedConfig.alignment === 'right'
        ? 'text-right items-end'
        : 'text-left items-start';

  const headlineClass =
    syncedConfig.fontStyle === 'serif-italic'
      ? 'font-serif italic'
      : syncedConfig.fontStyle === 'sans-refined'
        ? 'font-sans font-medium tracking-tight'
        : 'font-serif font-medium';

  const isLightTheme =
    syncedConfig.theme === 'photo-ivory' || syncedConfig.theme === 'sand';

  return (
    <div className="space-y-6">
      <header className="space-y-1 pb-5 border-b border-[#0B0B0B]/12">
        <p className="text-[11px] uppercase tracking-[0.18em] text-[#967B4F]">
          Direção de Arte
        </p>
        <h1 className="font-serif text-3xl sm:text-4xl font-medium text-[#0B0B0B]">
          MONARCH Cover Studio
        </h1>
        <p className="text-sm text-[#66645E]">
          Monte capas em prévia 3:4 ao vivo utilizando fotografias do seu acervo
          e aprove a versão definitiva.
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
            Crie uma edição primeiro
          </p>
          <p className="text-sm text-[#66645E]">
            O Cover Studio precisa de uma edição cadastrada no módulo Editions.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-8 items-start">
          {/* Live 3:4 Cover Preview */}
          <div className="xl:col-span-5 flex flex-col items-center space-y-4">
            <div
              className={`relative w-full max-w-[340px] aspect-[3/4] overflow-hidden shadow-2xl border border-[#0B0B0B]/20 ${
                syncedConfig.theme === 'obsidian'
                  ? 'bg-[#0B0B0B]'
                  : syncedConfig.theme === 'sand'
                    ? 'bg-[#EFECE5]'
                    : 'bg-[#0B0B0B]'
              }`}
            >
              {(syncedConfig.theme === 'photo-dark' ||
                syncedConfig.theme === 'photo-ivory') &&
                syncedConfig.imageUrl && (
                  <EditorialImage
                    src={syncedConfig.imageUrl}
                    alt={syncedConfig.headline || 'Prévia de capa MONARCH'}
                    className="absolute inset-0 w-full h-full"
                    imgClassName="object-top"
                  />
                )}

              <div
                className={`absolute inset-0 flex flex-col justify-between p-6 ${
                  syncedConfig.theme === 'photo-dark'
                    ? 'bg-gradient-to-b from-[#0B0B0B]/65 via-transparent to-[#0B0B0B]/85 text-[#F7F5F0]'
                    : syncedConfig.theme === 'photo-ivory'
                      ? 'bg-gradient-to-b from-[#F7F5F0]/80 via-transparent to-[#F7F5F0]/90 text-[#0B0B0B]'
                      : syncedConfig.theme === 'sand'
                        ? 'text-[#0B0B0B]'
                        : 'text-[#F7F5F0]'
                }`}
              >
                <div className="text-center pt-1">
                  <p className="text-[9px] tracking-[0.2em] uppercase opacity-80">
                    {syncedConfig.issueNumber} · {syncedConfig.dateLabel}
                  </p>
                  <p className="font-serif text-[40px] tracking-[0.22em] pl-[0.22em] leading-none mt-1">
                    MONARCH
                  </p>
                  <p className="text-[8px] tracking-[0.2em] uppercase text-[#967B4F] mt-1">
                    The World, Redefined.
                  </p>
                </div>

                <div
                  className={`flex flex-col gap-2 pt-3 border-t ${
                    isLightTheme ? 'border-[#0B0B0B]/25' : 'border-[#F7F5F0]/35'
                  } ${alignClass}`}
                >
                  <h2
                    className={`${headlineClass} text-2xl sm:text-[26px] leading-tight`}
                  >
                    {syncedConfig.headline || 'Título da Capa'}
                  </h2>

                  {syncedConfig.secondaryCallouts.length > 0 && (
                    <div className="space-y-0.5 text-[10px] tracking-[0.1em] uppercase opacity-85">
                      {syncedConfig.secondaryCallouts.map((line, i) => (
                        <p key={i}>{line}</p>
                      ))}
                    </div>
                  )}

                  {syncedConfig.showDisclaimer && (
                    <p className="text-[8px] tracking-[0.06em] opacity-70 pt-1">
                      {MANDATORY_DISCLAIMER}
                    </p>
                  )}
                </div>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-2.5 w-full max-w-[340px]">
              <button
                type="button"
                onClick={() => void handleSaveProposal()}
                disabled={saving}
                className="flex-1 inline-flex items-center justify-center gap-1.5 min-h-[44px] px-4 border border-[#0B0B0B] text-xs uppercase tracking-[0.12em] hover:bg-[#EFECE5] cursor-pointer"
              >
                <Save className="w-3.5 h-3.5" strokeWidth={1.5} />
                Salvar Proposta
              </button>
              <button
                type="button"
                onClick={() => void handleApproveCover()}
                disabled={saving}
                className="flex-1 inline-flex items-center justify-center gap-1.5 min-h-[44px] px-4 bg-[#0B0B0B] text-[#F7F5F0] text-xs uppercase tracking-[0.12em] hover:bg-[#967B4F] cursor-pointer"
              >
                <Check className="w-3.5 h-3.5" strokeWidth={1.5} />
                Aprovar Capa
              </button>
            </div>
          </div>

          {/* Controls Column */}
          <div className="xl:col-span-7 bg-[#FFFFFF] border border-[#0B0B0B]/12 p-5 sm:p-6 space-y-4">
            <label className="space-y-1.5 block">
              <span className="text-[11px] uppercase tracking-[0.12em] text-[#66645E]">
                Edição
              </span>
              <select
                value={activeEdition.id}
                onChange={(e) => onSelectEdition(e.target.value)}
                className="w-full min-h-[44px] px-3 bg-[#F7F5F0] border border-[#0B0B0B]/20 text-sm focus:border-[#967B4F] focus:outline-none"
              >
                {editions.map((ed) => (
                  <option key={ed.id} value={ed.id}>
                    {ed.number} — {ed.title}
                  </option>
                ))}
              </select>
            </label>

            <div className="space-y-1.5">
              <span className="text-[11px] uppercase tracking-[0.12em] text-[#66645E] block">
                Imagem da capa (do acervo)
              </span>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={config.imageUrl}
                  onChange={(e) =>
                    setConfig({ ...config, imageUrl: e.target.value })
                  }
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
                  Número
                </span>
                <input
                  type="text"
                  value={config.issueNumber}
                  onChange={(e) =>
                    setConfig({ ...config, issueNumber: e.target.value })
                  }
                  className="w-full min-h-[44px] px-3 bg-[#F7F5F0] border border-[#0B0B0B]/20 text-sm focus:border-[#967B4F] focus:outline-none"
                />
              </label>

              <label className="space-y-1.5 block">
                <span className="text-[11px] uppercase tracking-[0.12em] text-[#66645E]">
                  Data
                </span>
                <input
                  type="text"
                  value={config.dateLabel}
                  onChange={(e) =>
                    setConfig({ ...config, dateLabel: e.target.value })
                  }
                  className="w-full min-h-[44px] px-3 bg-[#F7F5F0] border border-[#0B0B0B]/20 text-sm focus:border-[#967B4F] focus:outline-none"
                />
              </label>
            </div>

            <label className="space-y-1.5 block">
              <span className="text-[11px] uppercase tracking-[0.12em] text-[#66645E]">
                Manchete principal
              </span>
              <input
                type="text"
                value={config.headline}
                onChange={(e) =>
                  setConfig({ ...config, headline: e.target.value })
                }
                className="w-full min-h-[44px] px-3 bg-[#F7F5F0] border border-[#0B0B0B]/20 text-sm focus:border-[#967B4F] focus:outline-none"
              />
            </label>

            <label className="space-y-1.5 block">
              <span className="text-[11px] uppercase tracking-[0.12em] text-[#66645E]">
                Chamadas secundárias (uma por linha, máx. 4)
              </span>
              <textarea
                rows={3}
                value={calloutsText}
                onChange={(e) => setCalloutsText(e.target.value)}
                className="w-full p-3 bg-[#F7F5F0] border border-[#0B0B0B]/20 text-sm focus:border-[#967B4F] focus:outline-none"
              />
            </label>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <label className="space-y-1.5 block">
                <span className="text-[11px] uppercase tracking-[0.12em] text-[#66645E]">
                  Tipografia
                </span>
                <select
                  value={config.fontStyle}
                  onChange={(e) =>
                    setConfig({
                      ...config,
                      fontStyle: e.target.value as CoverConfig['fontStyle'],
                    })
                  }
                  className="w-full min-h-[44px] px-2.5 bg-[#F7F5F0] border border-[#0B0B0B]/20 text-sm"
                >
                  <option value="serif-italic">Serif Itálico</option>
                  <option value="serif-classic">Serif Clássico</option>
                  <option value="sans-refined">Sans Refinado</option>
                </select>
              </label>

              <label className="space-y-1.5 block">
                <span className="text-[11px] uppercase tracking-[0.12em] text-[#66645E]">
                  Alinhamento
                </span>
                <select
                  value={config.alignment}
                  onChange={(e) =>
                    setConfig({
                      ...config,
                      alignment: e.target.value as CoverConfig['alignment'],
                    })
                  }
                  className="w-full min-h-[44px] px-2.5 bg-[#F7F5F0] border border-[#0B0B0B]/20 text-sm"
                >
                  <option value="left">Esquerda</option>
                  <option value="center">Centralizado</option>
                  <option value="right">Direita</option>
                </select>
              </label>

              <label className="space-y-1.5 block">
                <span className="text-[11px] uppercase tracking-[0.12em] text-[#66645E]">
                  Fundo / Contraste
                </span>
                <select
                  value={config.theme}
                  onChange={(e) =>
                    setConfig({
                      ...config,
                      theme: e.target.value as CoverConfig['theme'],
                    })
                  }
                  className="w-full min-h-[44px] px-2.5 bg-[#F7F5F0] border border-[#0B0B0B]/20 text-sm"
                >
                  <option value="photo-dark">Foto + Scrim Escuro</option>
                  <option value="photo-ivory">Foto + Scrim Marfim</option>
                  <option value="obsidian">Obsidiana Tipográfica</option>
                  <option value="sand">Areia Tipográfica</option>
                </select>
              </label>
            </div>

            <label className="space-y-1.5 block">
              <span className="text-[11px] uppercase tracking-[0.12em] text-[#66645E]">
                Nome da proposta (ao salvar)
              </span>
              <input
                type="text"
                placeholder="Ex.: Opção B — Minimalista"
                value={proposalName}
                onChange={(e) => setProposalName(e.target.value)}
                className="w-full min-h-[44px] px-3 bg-[#F7F5F0] border border-[#0B0B0B]/20 text-sm focus:border-[#967B4F] focus:outline-none"
              />
            </label>

            <label className="inline-flex items-center gap-2 text-xs text-[#0B0B0B] cursor-pointer">
              <input
                type="checkbox"
                checked={config.showDisclaimer}
                onChange={(e) =>
                  setConfig({ ...config, showDisclaimer: e.target.checked })
                }
                className="accent-[#0B0B0B] w-4 h-4"
              />
              Incluir aviso obrigatório fictício RPG na capa
            </label>

            {/* Saved Proposals */}
            {proposals.length > 0 && (
              <div className="pt-4 border-t border-[#0B0B0B]/10 space-y-2.5">
                <p className="text-[11px] uppercase tracking-[0.14em] text-[#66645E]">
                  Propostas Salvas ({proposals.length})
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {proposals.map((prop) => (
                    <button
                      key={prop.id}
                      type="button"
                      onClick={() => {
                        setConfig(prop.config);
                        setCalloutsText(
                          prop.config.secondaryCallouts.join('\n')
                        );
                        setActiveProposalId(prop.id);
                      }}
                      className={`text-left p-3 border text-xs transition-colors cursor-pointer ${
                        activeProposalId === prop.id
                          ? 'border-[#967B4F] bg-[#EFECE5]'
                          : 'border-[#0B0B0B]/12 hover:border-[#0B0B0B]'
                      }`}
                    >
                      <p className="font-medium text-[#0B0B0B] truncate">
                        {prop.name}
                      </p>
                      <p className="text-[10px] uppercase tracking-[0.12em] text-[#967B4F] mt-0.5">
                        {prop.approved ? 'Capa aprovada' : 'Rascunho salvo'}
                      </p>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      <MediaPickerModal
        open={pickerOpen}
        mediaItems={mediaItems}
        selectedUrl={config.imageUrl}
        onSelect={(item) =>
          setConfig((prev) => ({ ...prev, imageUrl: item.url }))
        }
        onClose={() => setPickerOpen(false)}
      />
    </div>
  );
}
