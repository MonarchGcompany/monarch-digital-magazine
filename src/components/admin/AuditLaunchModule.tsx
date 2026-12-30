import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ClipboardCheck,
  RefreshCw,
  Save,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import type { CmsEdition } from '../../types/admin';
import {
  LAUNCH_CHECKLIST_ITEMS,
  type AuditItem,
  type AuditStatus,
  type LaunchReadinessRating,
} from '../../types/studio';
import {
  firebaseInitError,
  firebaseProjectId,
  firestoreDatabaseId,
  isFirebaseConfigured,
  isFirebaseStorageEnabled,
} from '../../lib/firebase';
import {
  getLaunchChecklistState,
  getSitePublicationSettings,
  isAiBackendConfigured,
  saveLaunchChecklistState,
} from '../../lib/studioService';

interface AuditLaunchModuleProps {
  editions: CmsEdition[];
  actor: { uid: string; email: string };
}

const STATUS_STYLE: Record<AuditStatus, string> = {
  PASS: 'text-[#0B0B0B] border-[#967B4F] bg-[#EFECE5]',
  WARNING: 'text-[#7A5418] border-[#967B4F]/60 bg-[#F7F5F0]',
  FAIL: 'text-[#7A3528] border-[#7A3528]/60 bg-[#EFECE5]',
  'NOT TESTED': 'text-[#66645E] border-[#0B0B0B]/25 bg-[#F7F5F0]',
  'NOT CONFIGURED': 'text-[#66645E] border-[#0B0B0B]/25 bg-[#EFECE5]',
};

const RATING_STYLE: Record<LaunchReadinessRating, string> = {
  'READY FOR LAUNCH': 'border-[#967B4F] bg-[#0B0B0B] text-[#F7F5F0]',
  'READY WITH WARNINGS': 'border-[#967B4F] bg-[#EFECE5] text-[#0B0B0B]',
  'NOT READY FOR LAUNCH': 'border-[#7A3528] bg-[#EFECE5] text-[#7A3528]',
};

export function AuditLaunchModule({ editions, actor }: AuditLaunchModuleProps) {
  const [checklist, setChecklist] = useState<Record<string, boolean>>({});
  const [officialUrl, setOfficialUrl] = useState('');
  const [firestoreOk, setFirestoreOk] = useState<boolean | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const runDiagnostics = useCallback(async () => {
    setLoading(true);
    setFeedback(null);
    try {
      const [savedChecklist, pubSettings] = await Promise.all([
        getLaunchChecklistState(),
        getSitePublicationSettings(),
      ]);
      // Start strictly unchecked unless explicitly saved by human admin in Firestore
      const normalized: Record<string, boolean> = {};
      LAUNCH_CHECKLIST_ITEMS.forEach((item) => {
        normalized[item.id] = Boolean(savedChecklist[item.id]);
      });
      setChecklist(normalized);
      setOfficialUrl(pubSettings.officialPublicUrl);
      setFirestoreOk(true);
    } catch (err) {
      setFirestoreOk(false);
      setFeedback({
        type: 'err',
        text:
          err instanceof Error
            ? err.message
            : 'Falha ao consultar Firestore durante o diagnóstico.',
      });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void runDiagnostics();
  }, [runDiagnostics]);

  const publishedCount = useMemo(
    () => editions.filter((e) => e.status === 'PUBLISHED').length,
    [editions]
  );

  const auditItems = useMemo<AuditItem[]>(() => {
    const items: AuditItem[] = [
      {
        id: 'env-firebase',
        area: 'Configuração Firebase (VITE_FIREBASE_*)',
        status: !isFirebaseConfigured
          ? 'NOT CONFIGURED'
          : firebaseInitError
            ? 'FAIL'
            : 'PASS',
        detail: !isFirebaseConfigured
          ? 'Configuração ausente.'
          : firebaseInitError
            ? firebaseInitError
            : `Projeto ${firebaseProjectId} · banco ${firestoreDatabaseId}.`,
      },
      {
        id: 'auth-admin',
        area: 'Firebase Auth & Administrador Ativo',
        status: actor.uid ? 'PASS' : 'FAIL',
        detail: actor.uid
          ? `Sessão verificada em admins/{uid} (${actor.email}).`
          : 'Nenhum administrador autenticado.',
      },
      {
        id: 'firestore-rules',
        area: 'Conectividade Firestore & Regras',
        status:
          firestoreOk === null
            ? 'NOT TESTED'
            : firestoreOk
              ? 'PASS'
              : 'FAIL',
        detail:
          firestoreOk === null
            ? 'Executando leitura de verificação...'
            : firestoreOk
              ? 'Leitura de siteSettings/publication e launchChecklists/global concluída.'
              : 'Falha ao ler coleções protegidas. Publique firestore.rules no Console.',
      },
      {
        id: 'storage',
        area: 'Firebase Storage (Upload Opcional)',
        status: isFirebaseStorageEnabled ? 'PASS' : 'NOT CONFIGURED',
        detail: isFirebaseStorageEnabled
          ? 'Storage habilitado via VITE_FIREBASE_STORAGE_ENABLED.'
          : 'Opcional e desativado. Media Library opera por URL autorizada gratuita.',
      },
      {
        id: 'ai-backend',
        area: 'Backend de IA Editorial',
        status: isAiBackendConfigured ? 'PASS' : 'NOT CONFIGURED',
        detail: isAiBackendConfigured
          ? 'Endpoint configurado (nenhuma chave exposta no frontend).'
          : 'Desativado. Redação manual e Editorial Review determinístico operam gratuitamente.',
      },
      {
        id: 'published-editions',
        area: 'Edições Publicadas (PUBLISHED)',
        status: publishedCount > 0 ? 'PASS' : 'WARNING',
        detail:
          publishedCount > 0
            ? `${publishedCount} edição(ões) publicada(s) no Firestore.`
            : 'Nenhuma edição publicada no Firestore ainda (área pública exibe demonstração).',
      },
      {
        id: 'official-url',
        area: 'Link Público Oficial (siteSettings/publication)',
        status: officialUrl.trim() ? 'PASS' : 'WARNING',
        detail: officialUrl.trim()
          ? `Configurado: ${officialUrl}`
          : 'Pendente. Defina o link oficial em Visual Studio → Legenda & Link da Bio.',
      },
      {
        id: 'mobile-test',
        area: 'Teste manual em smartphone Android real',
        status: checklist.c11 ? 'PASS' : 'NOT TESTED',
        detail: checklist.c11
          ? 'Confirmado manualmente no checklist abaixo.'
          : 'Aguardando confirmação humana no item 11 do checklist.',
      },
      {
        id: 'incognito-test',
        area: 'Teste manual em janela anônima (sem login)',
        status: checklist.c12 ? 'PASS' : 'NOT TESTED',
        detail: checklist.c12
          ? 'Confirmado manualmente no checklist abaixo.'
          : 'Aguardando confirmação humana no item 12 do checklist.',
      },
    ];
    return items;
  }, [actor.uid, actor.email, firestoreOk, publishedCount, officialUrl, checklist.c11, checklist.c12]);

  const rating = useMemo<LaunchReadinessRating>(() => {
    if (auditItems.some((a) => a.status === 'FAIL')) {
      return 'NOT READY FOR LAUNCH';
    }
    if (
      auditItems.some(
        (a) =>
          a.status === 'WARNING' ||
          a.status === 'NOT CONFIGURED' ||
          a.status === 'NOT TESTED'
      )
    ) {
      return 'READY WITH WARNINGS';
    }
    return 'READY FOR LAUNCH';
  }, [auditItems]);

  const checkedCount = useMemo(
    () => LAUNCH_CHECKLIST_ITEMS.filter((i) => checklist[i.id]).length,
    [checklist]
  );

  const handleSaveChecklist = async () => {
    setSaving(true);
    setFeedback(null);
    try {
      await saveLaunchChecklistState(checklist, actor.email || actor.uid);
      setFeedback({
        type: 'ok',
        text: `Checklist salvo no Firestore (${checkedCount}/16 itens confirmados).`,
      });
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Erro ao salvar checklist.',
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-8">
      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-[#0B0B0B]/12">
        <div className="space-y-1">
          <p className="text-[11px] uppercase tracking-[0.18em] text-[#967B4F]">
            Auditoria Real &amp; Aprovação Humana
          </p>
          <h1 className="font-serif text-3xl sm:text-4xl font-medium text-[#0B0B0B]">
            Final Audit Report &amp; Launch Checklist
          </h1>
          <p className="text-sm text-[#66645E]">
            Diagnóstico técnico sem falsos positivos. Todos os 16 itens iniciam
            desmarcados para validação manual.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void runDiagnostics()}
          disabled={loading}
          className="inline-flex items-center gap-2 min-h-[42px] px-4 border border-[#0B0B0B]/25 text-xs uppercase tracking-[0.12em] hover:border-[#0B0B0B] cursor-pointer self-start sm:self-auto"
        >
          <RefreshCw
            className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`}
            strokeWidth={1.5}
          />
          Reexecutar Auditoria
        </button>
      </header>

      {/* Overall Rating Banner */}
      <section className={`border p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${RATING_STYLE[rating]}`}>
        <div className="flex items-start gap-3">
          {rating === 'READY FOR LAUNCH' ? (
            <ShieldCheck className="w-6 h-6 shrink-0 mt-0.5 text-[#967B4F]" strokeWidth={1.5} />
          ) : rating === 'READY WITH WARNINGS' ? (
            <AlertTriangle className="w-6 h-6 shrink-0 mt-0.5 text-[#967B4F]" strokeWidth={1.5} />
          ) : (
            <ShieldAlert className="w-6 h-6 shrink-0 mt-0.5 text-[#7A3528]" strokeWidth={1.5} />
          )}
          <div>
            <p className="text-[10px] uppercase tracking-[0.18em] opacity-75">
              Classificação Atual do Ambiente
            </p>
            <p className="font-serif text-2xl sm:text-3xl font-medium">{rating}</p>
          </div>
        </div>
        <div className="text-xs uppercase tracking-[0.12em] tabular-nums">
          Checklist: {checkedCount}/{LAUNCH_CHECKLIST_ITEMS.length}
        </div>
      </section>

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
            <CheckCircle2 className="w-4 h-4 text-[#967B4F] shrink-0 mt-0.5" />
          ) : (
            <AlertTriangle className="w-4 h-4 text-[#7A3528] shrink-0 mt-0.5" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      {/* MONARCH FINAL AUDIT REPORT */}
      <section className="space-y-3">
        <h2 className="font-serif text-2xl text-[#0B0B0B]">
          MONARCH Final Audit Report
        </h2>
        <div className="bg-[#FFFFFF] border border-[#0B0B0B]/12 divide-y divide-[#0B0B0B]/10">
          {auditItems.map((item) => (
            <div
              key={item.id}
              className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
            >
              <div className="space-y-0.5 min-w-0">
                <p className="text-sm font-medium text-[#0B0B0B]">{item.area}</p>
                <p className="text-xs text-[#66645E] leading-relaxed">{item.detail}</p>
              </div>
              <span
                className={`inline-flex items-center justify-center px-3 min-h-[28px] border text-[10px] font-semibold uppercase tracking-[0.14em] shrink-0 self-start sm:self-center ${STATUS_STYLE[item.status]}`}
              >
                {item.status}
              </span>
            </div>
          ))}
        </div>
      </section>

      {/* MONARCH LAUNCH CHECKLIST (16 items) */}
      <section className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <ClipboardCheck className="w-5 h-5 text-[#967B4F]" strokeWidth={1.5} />
            <h2 className="font-serif text-2xl text-[#0B0B0B]">
              MONARCH Launch Checklist (16 itens)
            </h2>
          </div>
          <button
            type="button"
            disabled={saving}
            onClick={() => void handleSaveChecklist()}
            className="inline-flex items-center justify-center gap-2 min-h-[42px] px-5 bg-[#0B0B0B] text-[#F7F5F0] text-xs uppercase tracking-[0.12em] hover:bg-[#967B4F] disabled:opacity-50 cursor-pointer"
          >
            <Save className="w-3.5 h-3.5" strokeWidth={1.5} />
            {saving ? 'Salvando...' : 'Salvar Checklist'}
          </button>
        </div>

        <div className="bg-[#FFFFFF] border border-[#0B0B0B]/12 divide-y divide-[#0B0B0B]/10">
          {LAUNCH_CHECKLIST_ITEMS.map((item, idx) => {
            const checked = Boolean(checklist[item.id]);
            return (
              <label
                key={item.id}
                className="p-4 flex items-start gap-3.5 cursor-pointer hover:bg-[#F7F5F0]/70 transition-colors"
              >
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={(e) =>
                    setChecklist((prev) => ({
                      ...prev,
                      [item.id]: e.target.checked,
                    }))
                  }
                  className="mt-1 w-4 h-4 accent-[#967B4F] shrink-0"
                />
                <div className="min-w-0 space-y-0.5">
                  <p className="text-[10px] uppercase tracking-[0.14em] text-[#967B4F]">
                    {String(idx + 1).padStart(2, '0')} · {item.category}
                  </p>
                  <p
                    className={`text-sm leading-snug ${
                      checked ? 'text-[#66645E] line-through' : 'text-[#0B0B0B]'
                    }`}
                  >
                    {item.label}
                  </p>
                </div>
              </label>
            );
          })}
        </div>
      </section>
    </div>
  );
}
