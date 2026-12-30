import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Bell,
  Calendar as CalendarIcon,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Instagram,
  Plus,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import {
  OFFICIAL_CATEGORIES,
  type CmsEdition,
  type OfficialCategory,
} from '../../types/admin';
import {
  EIGHT_PRODUCTION_STAGES,
  INSTAGRAM_FORMAT_SPECS,
  STORY_PLAN_STATUS_LABELS,
  type CalendarEvent,
  type InstagramCalendarEntry,
  type InstagramFormat,
  type ProductionTask,
  type StoryPlan,
  type StoryPlanStatus,
} from '../../types/studio';
import {
  addCalendarEvent,
  addInstagramEntry,
  addProductionTask,
  addStoryPlan,
  deleteCalendarEvent,
  deleteInstagramEntry,
  deleteProductionTask,
  deleteStoryPlan,
  listCalendarData,
  markReminderAsRead,
  seedEightStageTimeline,
  toggleProductionTask,
  updateInstagramEntryApproval,
  updateStoryPlanStatus,
} from '../../lib/studioService';

interface EditorialCalendarModuleProps {
  editions: CmsEdition[];
  actor: { uid: string; email: string };
}

type CalendarViewMode = 'month' | 'week' | 'list';
type CalendarSubTab = 'calendar' | 'stories' | 'timeline' | 'instagram' | 'reminders';

function todaySaoPaulo(): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Sao_Paulo',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date());
  const y = parts.find((p) => p.type === 'year')?.value ?? '2026';
  const m = parts.find((p) => p.type === 'month')?.value ?? '01';
  const d = parts.find((p) => p.type === 'day')?.value ?? '01';
  return `${y}-${m}-${d}`;
}

function formatDateBrSP(isoDate: string): string {
  if (!isoDate || !/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) return isoDate || '—';
  const dt = new Date(`${isoDate}T12:00:00-03:00`);
  return new Intl.DateTimeFormat('pt-BR', {
    timeZone: 'America/Sao_Paulo',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(dt);
}

function formatMonthLabelSP(year: number, monthIndex: number): string {
  const dt = new Date(Date.UTC(year, monthIndex, 15, 15, 0, 0));
  return new Intl.DateTimeFormat('pt-BR', {
    timeZone: 'America/Sao_Paulo',
    month: 'long',
    year: 'numeric',
  }).format(dt);
}

function toIsoDate(year: number, monthIndex: number, day: number): string {
  const m = String(monthIndex + 1).padStart(2, '0');
  const d = String(day).padStart(2, '0');
  return `${year}-${m}-${d}`;
}

interface UnifiedItem {
  id: string;
  date: string;
  title: string;
  kind: 'Pauta' | 'Tarefa' | 'Instagram' | 'Evento';
  meta: string;
}

export function EditorialCalendarModule({
  editions,
  actor,
}: EditorialCalendarModuleProps) {
  const today = useMemo(() => todaySaoPaulo(), []);
  const [cursorYear, setCursorYear] = useState(() => Number(today.slice(0, 4)));
  const [cursorMonth, setCursorMonth] = useState(() => Number(today.slice(5, 7)) - 1);
  const [weekAnchor, setWeekAnchor] = useState(today);
  const [viewMode, setViewMode] = useState<CalendarViewMode>('month');
  const [subTab, setSubTab] = useState<CalendarSubTab>('calendar');

  // Firestore data
  const [storyPlans, setStoryPlans] = useState<StoryPlan[]>([]);
  const [tasks, setTasks] = useState<ProductionTask[]>([]);
  const [igEntries, setIgEntries] = useState<InstagramCalendarEntry[]>([]);
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [readIds, setReadIds] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  // Forms
  const [planForm, setPlanForm] = useState({
    title: '',
    category: 'FASHION' as OfficialCategory,
    targetDate: today,
    assignee: '',
    notes: '',
    editionId: editions[0]?.id ?? '',
  });
  const [timelineEditionId, setTimelineEditionId] = useState(editions[0]?.id ?? '');
  const [taskForm, setTaskForm] = useState({
    title: '',
    stage: EIGHT_PRODUCTION_STAGES[0] as string,
    dueDate: today,
    assignee: '',
  });
  const [igForm, setIgForm] = useState({
    title: '',
    format: 'feed-vertical' as InstagramFormat,
    scheduledDate: today,
    caption: '',
    hasRpgDisclaimer: false,
  });
  const [eventForm, setEventForm] = useState({
    title: '',
    eventDate: today,
    type: 'REMINDER' as CalendarEvent['type'],
    notes: '',
    editionId: '',
  });

  const loadData = async () => {
    setLoading(true);
    try {
      const data = await listCalendarData(actor.uid);
      setStoryPlans(data.storyPlans);
      setTasks(data.tasks);
      setIgEntries(data.instagramEntries);
      setEvents(data.events);
      setReadIds(data.readReminderIds);
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Erro ao carregar o calendário.',
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [actor.uid]);

  useEffect(() => {
    if (!timelineEditionId && editions[0]?.id) {
      setTimelineEditionId(editions[0].id);
    }
    if (!planForm.editionId && editions[0]?.id) {
      setPlanForm((prev) => ({ ...prev, editionId: editions[0].id }));
    }
  }, [editions, timelineEditionId, planForm.editionId]);

  const unifiedItems = useMemo<UnifiedItem[]>(() => {
    const items: UnifiedItem[] = [];
    storyPlans.forEach((p) =>
      items.push({
        id: `plan-${p.id}`,
        date: p.targetDate,
        title: p.title,
        kind: 'Pauta',
        meta: `${p.category} · ${STORY_PLAN_STATUS_LABELS[p.status]}`,
      })
    );
    tasks.forEach((t) =>
      items.push({
        id: `task-${t.id}`,
        date: t.dueDate,
        title: t.title,
        kind: 'Tarefa',
        meta: t.completed ? 'Concluída' : 'Pendente',
      })
    );
    igEntries.forEach((e) =>
      items.push({
        id: `ig-${e.id}`,
        date: e.scheduledDate,
        title: e.title,
        kind: 'Instagram',
        meta: 'PLANEJADO — NÃO PUBLICADO',
      })
    );
    events.forEach((ev) =>
      items.push({
        id: `ev-${ev.id}`,
        date: ev.eventDate,
        title: ev.title,
        kind: 'Evento',
        meta: ev.type,
      })
    );
    return items.sort((a, b) => a.date.localeCompare(b.date));
  }, [storyPlans, tasks, igEntries, events]);

  const itemsByDate = useMemo(() => {
    const map = new Map<string, UnifiedItem[]>();
    unifiedItems.forEach((item) => {
      const list = map.get(item.date) ?? [];
      list.push(item);
      map.set(item.date, list);
    });
    return map;
  }, [unifiedItems]);

  // Month grid cells
  const monthCells = useMemo(() => {
    const first = new Date(Date.UTC(cursorYear, cursorMonth, 1, 15, 0, 0));
    const startWeekday = first.getUTCDay(); // 0=Sun
    const daysInMonth = new Date(Date.UTC(cursorYear, cursorMonth + 1, 0, 15, 0, 0)).getUTCDate();
    const cells: Array<{ iso: string | null; day: number | null }> = [];
    for (let i = 0; i < startWeekday; i += 1) cells.push({ iso: null, day: null });
    for (let d = 1; d <= daysInMonth; d += 1) {
      cells.push({ iso: toIsoDate(cursorYear, cursorMonth, d), day: d });
    }
    return cells;
  }, [cursorYear, cursorMonth]);

  // Weekly 7-day strip starting at Sunday of weekAnchor
  const weekDays = useMemo(() => {
    const base = new Date(`${weekAnchor}T12:00:00-03:00`);
    const dayOfWeek = base.getDay();
    const sunday = new Date(base.getTime() - dayOfWeek * 86400000);
    return Array.from({ length: 7 }, (_, i) => {
      const dt = new Date(sunday.getTime() + i * 86400000);
      const y = dt.getFullYear();
      const m = String(dt.getMonth() + 1).padStart(2, '0');
      const d = String(dt.getDate()).padStart(2, '0');
      return {
        iso: `${y}-${m}-${d}`,
        label: new Intl.DateTimeFormat('pt-BR', {
          timeZone: 'America/Sao_Paulo',
          weekday: 'short',
          day: '2-digit',
          month: '2-digit',
        }).format(dt),
      };
    });
  }, [weekAnchor]);

  // Real Firestore-computed indicators
  const editionTasks = useMemo(
    () => tasks.filter((t) => t.editionId === timelineEditionId),
    [tasks, timelineEditionId]
  );
  const completedTasksCount = tasks.filter((t) => t.completed).length;
  const unreadRemindersCount = events.filter(
    (ev) => !readIds.includes(ev.id)
  ).length;
  const editionProgressPct =
    editionTasks.length > 0
      ? Math.round(
          (editionTasks.filter((t) => t.completed).length / editionTasks.length) * 100
        )
      : 0;

  const shiftMonth = (delta: -1 | 1) => {
    const next = new Date(Date.UTC(cursorYear, cursorMonth + delta, 1, 15, 0, 0));
    setCursorYear(next.getUTCFullYear());
    setCursorMonth(next.getUTCMonth());
  };

  const shiftWeek = (deltaDays: number) => {
    const dt = new Date(`${weekAnchor}T12:00:00-03:00`);
    dt.setDate(dt.getDate() + deltaDays);
    const y = dt.getFullYear();
    const m = String(dt.getMonth() + 1).padStart(2, '0');
    const d = String(dt.getDate()).padStart(2, '0');
    setWeekAnchor(`${y}-${m}-${d}`);
  };

  // Handlers
  const handleAddStoryPlan = async () => {
    if (!planForm.title.trim()) return;
    setFeedback(null);
    try {
      await addStoryPlan({
        ...planForm,
        title: planForm.title.trim(),
        status: 'IDEA',
        createdBy: actor.uid,
      });
      setPlanForm((prev) => ({ ...prev, title: '', notes: '', assignee: '' }));
      await loadData();
      setFeedback({ type: 'ok', text: 'Pauta registrada no Story Planner.' });
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Erro ao salvar pauta.',
      });
    }
  };

  const handleSeedStages = async () => {
    if (!timelineEditionId) return;
    setFeedback(null);
    try {
      await seedEightStageTimeline(timelineEditionId, today, actor.uid);
      await loadData();
      setFeedback({
        type: 'ok',
        text: 'Linha do tempo de 8 etapas criada (todas pendentes para confirmação humana).',
      });
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Erro ao gerar etapas.',
      });
    }
  };

  const handleAddTask = async () => {
    if (!taskForm.title.trim() || !timelineEditionId) return;
    setFeedback(null);
    try {
      await addProductionTask({
        editionId: timelineEditionId,
        title: taskForm.title.trim(),
        stage: taskForm.stage,
        dueDate: taskForm.dueDate,
        assignee: taskForm.assignee.trim(),
        completed: false,
        createdBy: actor.uid,
      });
      setTaskForm((prev) => ({ ...prev, title: '', assignee: '' }));
      await loadData();
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Erro ao adicionar tarefa.',
      });
    }
  };

  const handleAddIgEntry = async () => {
    if (!igForm.title.trim()) return;
    setFeedback(null);
    try {
      await addInstagramEntry({
        title: igForm.title.trim(),
        format: igForm.format,
        scheduledDate: igForm.scheduledDate,
        caption: igForm.caption.trim(),
        hasRpgDisclaimer: igForm.hasRpgDisclaimer,
        approved: false,
        createdBy: actor.uid,
      });
      setIgForm((prev) => ({ ...prev, title: '', caption: '', hasRpgDisclaimer: false }));
      await loadData();
      setFeedback({
        type: 'ok',
        text: 'Post planejado adicionado (PLANEJADO — NÃO PUBLICADO).',
      });
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Erro ao adicionar post.',
      });
    }
  };

  const handleToggleIgApproval = async (entry: InstagramCalendarEntry) => {
    setFeedback(null);
    try {
      await updateInstagramEntryApproval(entry, !entry.approved);
      await loadData();
    } catch (err) {
      setFeedback({
        type: 'err',
        text:
          err instanceof Error
            ? err.message
            : 'Bloqueado: aviso obrigatório RPG ausente.',
      });
    }
  };

  const handleAddEvent = async () => {
    if (!eventForm.title.trim()) return;
    setFeedback(null);
    try {
      await addCalendarEvent({
        title: eventForm.title.trim(),
        eventDate: eventForm.eventDate,
        type: eventForm.type,
        notes: eventForm.notes.trim(),
        editionId: eventForm.editionId || undefined,
        createdBy: actor.uid,
      });
      setEventForm((prev) => ({ ...prev, title: '', notes: '' }));
      await loadData();
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Erro ao criar evento.',
      });
    }
  };

  const handleMarkRead = async (eventId: string) => {
    try {
      await markReminderAsRead(eventId, actor.uid);
      setReadIds((prev) => (prev.includes(eventId) ? prev : [...prev, eventId]));
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Erro ao marcar como lida.',
      });
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <header className="pb-5 border-b border-[#0B0B0B]/12 space-y-1">
        <p className="text-[11px] uppercase tracking-[0.18em] text-[#967B4F]">
          Fuso horário oficial: America/Sao_Paulo
        </p>
        <h1 className="font-serif text-3xl sm:text-4xl font-medium text-[#0B0B0B]">
          MONARCH Editorial Calendar
        </h1>
        <p className="text-sm text-[#66645E]">
          Planejamento de pautas, cronograma em 8 etapas, calendário de Instagram
          (planejado, nunca publicado automaticamente) e lembretes internos.
        </p>
      </header>

      {/* Real Firestore KPIs */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {[
          { label: 'Pautas no planner', value: storyPlans.length },
          { label: 'Tarefas concluídas', value: `${completedTasksCount}/${tasks.length}` },
          { label: 'Posts planejados', value: igEntries.length },
          { label: 'Lembretes não lidos', value: unreadRemindersCount },
        ].map((kpi) => (
          <div
            key={kpi.label}
            className="bg-[#FFFFFF] border border-[#0B0B0B]/12 p-4 space-y-1"
          >
            <p className="text-[10px] uppercase tracking-[0.14em] text-[#66645E]">
              {kpi.label}
            </p>
            <p className="font-serif text-3xl font-medium text-[#0B0B0B] tabular-nums">
              {loading ? '—' : kpi.value}
            </p>
          </div>
        ))}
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

      {/* Sub-navigation */}
      <nav className="flex flex-wrap gap-1 border-b border-[#0B0B0B]/12 pb-3">
        {(
          [
            { id: 'calendar', label: 'Calendário Geral', icon: CalendarIcon },
            { id: 'stories', label: 'Story Planner', icon: Plus },
            { id: 'timeline', label: 'Cronograma 8 Etapas', icon: Clock },
            { id: 'instagram', label: 'Instagram Calendar', icon: Instagram },
            { id: 'reminders', label: `Lembretes (${unreadRemindersCount})`, icon: Bell },
          ] as Array<{ id: CalendarSubTab; label: string; icon: typeof CalendarIcon }>
        ).map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setSubTab(t.id)}
              className={`inline-flex items-center gap-1.5 min-h-[40px] px-3.5 text-xs uppercase tracking-[0.11em] border cursor-pointer ${
                subTab === t.id
                  ? 'bg-[#0B0B0B] text-[#F7F5F0] border-[#0B0B0B]'
                  : 'bg-[#FFFFFF] text-[#66645E] border-[#0B0B0B]/15 hover:text-[#0B0B0B]'
              }`}
            >
              <Icon className="w-3.5 h-3.5" strokeWidth={1.5} />
              {t.label}
            </button>
          );
        })}
      </nav>

      {/* 1. Unified Calendar (Month / Week / Chronological List) */}
      {subTab === 'calendar' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex flex-wrap gap-1">
              {(
                [
                  { id: 'month', label: 'Mensal' },
                  { id: 'week', label: 'Semanal' },
                  { id: 'list', label: 'Lista Cronológica' },
                ] as Array<{ id: CalendarViewMode; label: string }>
              ).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setViewMode(m.id)}
                  className={`min-h-[38px] px-3.5 text-xs uppercase tracking-[0.11em] border cursor-pointer ${
                    viewMode === m.id
                      ? 'bg-[#967B4F] text-[#FFFFFF] border-[#967B4F]'
                      : 'bg-[#FFFFFF] text-[#0B0B0B] border-[#0B0B0B]/20'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>

            {viewMode === 'month' && (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => shiftMonth(-1)}
                  aria-label="Mês anterior"
                  className="w-10 h-10 border border-[#0B0B0B]/20 inline-flex items-center justify-center cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <span className="font-serif text-xl capitalize min-w-[155px] text-center">
                  {formatMonthLabelSP(cursorYear, cursorMonth)}
                </span>
                <button
                  type="button"
                  onClick={() => shiftMonth(1)}
                  aria-label="Próximo mês"
                  className="w-10 h-10 border border-[#0B0B0B]/20 inline-flex items-center justify-center cursor-pointer"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            )}

            {viewMode === 'week' && (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => shiftWeek(-7)}
                  aria-label="Semana anterior"
                  className="w-10 h-10 border border-[#0B0B0B]/20 inline-flex items-center justify-center cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <span className="text-xs uppercase tracking-[0.1em] text-[#66645E]">
                  {formatDateBrSP(weekDays[0].iso)} – {formatDateBrSP(weekDays[6].iso)}
                </span>
                <button
                  type="button"
                  onClick={() => shiftWeek(7)}
                  aria-label="Próxima semana"
                  className="w-10 h-10 border border-[#0B0B0B]/20 inline-flex items-center justify-center cursor-pointer"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>

          {viewMode === 'month' && (
            <div className="bg-[#FFFFFF] border border-[#0B0B0B]/12 overflow-x-auto">
              <div className="min-w-[600px]">
                <div className="grid grid-cols-7 border-b border-[#0B0B0B]/12 bg-[#EFECE5] text-[10px] uppercase tracking-[0.14em] text-[#66645E]">
                  {['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'].map((d) => (
                    <div key={d} className="p-2 text-center">
                      {d}
                    </div>
                  ))}
                </div>
                <div className="grid grid-cols-7 divide-x divide-y divide-[#0B0B0B]/10">
                  {monthCells.map((cell, idx) => {
                    const dayItems = cell.iso ? itemsByDate.get(cell.iso) ?? [] : [];
                    const isToday = cell.iso === today;
                    return (
                      <div
                        key={idx}
                        className={`min-h-[96px] p-1.5 space-y-1 ${
                          cell.iso ? 'bg-[#FFFFFF]' : 'bg-[#F7F5F0]/60'
                        }`}
                      >
                        {cell.day && (
                          <div
                            className={`text-[11px] font-medium px-1 ${
                              isToday ? 'bg-[#0B0B0B] text-[#F7F5F0] inline-block' : 'text-[#66645E]'
                            }`}
                          >
                            {cell.day}
                          </div>
                        )}
                        {dayItems.slice(0, 3).map((it) => (
                          <div
                            key={it.id}
                            className="text-[10px] leading-tight p-1 bg-[#EFECE5] text-[#0B0B0B] truncate"
                            title={`${it.kind}: ${it.title} (${it.meta})`}
                          >
                            <span className="font-semibold text-[#967B4F]">
                              {it.kind[0]}·
                            </span>{' '}
                            {it.title}
                          </div>
                        ))}
                        {dayItems.length > 3 && (
                          <p className="text-[10px] text-[#66645E]">
                            +{dayItems.length - 3} mais
                          </p>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {viewMode === 'week' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-7 gap-3">
              {weekDays.map((day) => {
                const list = itemsByDate.get(day.iso) ?? [];
                return (
                  <div
                    key={day.iso}
                    className={`bg-[#FFFFFF] border p-3 space-y-2 min-h-[140px] ${
                      day.iso === today ? 'border-[#967B4F]' : 'border-[#0B0B0B]/12'
                    }`}
                  >
                    <p className="text-[11px] uppercase tracking-[0.1em] text-[#66645E] border-b border-[#0B0B0B]/10 pb-1.5">
                      {day.label}
                    </p>
                    {list.length === 0 ? (
                      <p className="text-[11px] text-[#66645E]/70">Sem registros</p>
                    ) : (
                      <ul className="space-y-1.5">
                        {list.map((it) => (
                          <li
                            key={it.id}
                            className="p-2 bg-[#F7F5F0] text-[11px] space-y-0.5"
                          >
                            <p className="font-medium text-[#0B0B0B]">{it.title}</p>
                            <p className="text-[10px] text-[#967B4F] uppercase tracking-[0.08em]">
                              {it.kind} · {it.meta}
                            </p>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {viewMode === 'list' && (
            <div className="bg-[#FFFFFF] border border-[#0B0B0B]/12 divide-y divide-[#0B0B0B]/10">
              {unifiedItems.length === 0 ? (
                <p className="p-6 text-sm text-[#66645E] text-center">
                  Nenhum item agendado no Firestore ainda.
                </p>
              ) : (
                unifiedItems.map((it) => (
                  <div
                    key={it.id}
                    className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                  >
                    <div>
                      <p className="text-sm font-medium text-[#0B0B0B]">{it.title}</p>
                      <p className="text-[11px] uppercase tracking-[0.1em] text-[#66645E]">
                        {it.kind} · {it.meta}
                      </p>
                    </div>
                    <span className="text-xs font-mono text-[#967B4F] shrink-0">
                      {formatDateBrSP(it.date)}
                    </span>
                  </div>
                ))
              )}
            </div>
          )}
        </div>
      )}

      {/* 2. Story Planner */}
      {subTab === 'stories' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-5 bg-[#FFFFFF] border border-[#0B0B0B]/12 p-5 space-y-3 h-fit">
            <h2 className="font-serif text-2xl">Nova Pauta</h2>
            <input
              type="text"
              placeholder="Título da pauta"
              value={planForm.title}
              onChange={(e) => setPlanForm((p) => ({ ...p, title: e.target.value }))}
              className="w-full min-h-[42px] px-3 bg-[#F7F5F0] border border-[#0B0B0B]/20 text-sm"
            />
            <div className="grid grid-cols-2 gap-2.5">
              <select
                value={planForm.category}
                onChange={(e) =>
                  setPlanForm((p) => ({
                    ...p,
                    category: e.target.value as OfficialCategory,
                  }))
                }
                className="min-h-[42px] px-2.5 bg-[#F7F5F0] border border-[#0B0B0B]/20 text-xs"
              >
                {OFFICIAL_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
              <input
                type="date"
                value={planForm.targetDate}
                onChange={(e) =>
                  setPlanForm((p) => ({ ...p, targetDate: e.target.value }))
                }
                className="min-h-[42px] px-2.5 bg-[#F7F5F0] border border-[#0B0B0B]/20 text-xs"
              />
            </div>
            <select
              value={planForm.editionId}
              onChange={(e) => setPlanForm((p) => ({ ...p, editionId: e.target.value }))}
              className="w-full min-h-[42px] px-2.5 bg-[#F7F5F0] border border-[#0B0B0B]/20 text-xs"
            >
              <option value="">Sem edição vinculada</option>
              {editions.map((e) => (
                <option key={e.id} value={e.id}>
                  Ed. {e.number} — {e.title}
                </option>
              ))}
            </select>
            <input
              type="text"
              placeholder="Responsável"
              value={planForm.assignee}
              onChange={(e) => setPlanForm((p) => ({ ...p, assignee: e.target.value }))}
              className="w-full min-h-[42px] px-3 bg-[#F7F5F0] border border-[#0B0B0B]/20 text-sm"
            />
            <textarea
              rows={3}
              placeholder="Notas editoriais"
              value={planForm.notes}
              onChange={(e) => setPlanForm((p) => ({ ...p, notes: e.target.value }))}
              className="w-full p-3 bg-[#F7F5F0] border border-[#0B0B0B]/20 text-sm"
            />
            <button
              type="button"
              onClick={() => void handleAddStoryPlan()}
              className="w-full min-h-[44px] bg-[#0B0B0B] text-[#F7F5F0] text-xs uppercase tracking-[0.12em] hover:bg-[#967B4F] cursor-pointer"
            >
              Adicionar Pauta
            </button>
          </div>

          <div className="lg:col-span-7 bg-[#FFFFFF] border border-[#0B0B0B]/12 divide-y divide-[#0B0B0B]/10">
            {storyPlans.length === 0 ? (
              <p className="p-6 text-sm text-[#66645E]">Nenhuma pauta cadastrada.</p>
            ) : (
              storyPlans.map((p) => (
                <div key={p.id} className="p-4 flex flex-col sm:flex-row gap-3 justify-between">
                  <div className="space-y-1 min-w-0">
                    <p className="text-sm font-medium text-[#0B0B0B]">{p.title}</p>
                    <p className="text-[11px] uppercase tracking-[0.1em] text-[#967B4F]">
                      {p.category} · {formatDateBrSP(p.targetDate)}
                      {p.assignee ? ` · ${p.assignee}` : ''}
                    </p>
                    {p.notes && <p className="text-xs text-[#66645E]">{p.notes}</p>}
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <select
                      value={p.status}
                      onChange={(e) =>
                        void updateStoryPlanStatus(
                          p.id,
                          e.target.value as StoryPlanStatus
                        ).then(loadData)
                      }
                      className="min-h-[38px] px-2 bg-[#F7F5F0] border border-[#0B0B0B]/20 text-xs"
                    >
                      {(Object.keys(STORY_PLAN_STATUS_LABELS) as StoryPlanStatus[]).map(
                        (st) => (
                          <option key={st} value={st}>
                            {STORY_PLAN_STATUS_LABELS[st]}
                          </option>
                        )
                      )}
                    </select>
                    <button
                      type="button"
                      onClick={() => void deleteStoryPlan(p.id).then(loadData)}
                      aria-label={`Excluir ${p.title}`}
                      className="w-9 h-9 inline-flex items-center justify-center text-[#7A3528] cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* 3. Cronograma de Produção + Linha do Tempo 8 Etapas */}
      {subTab === 'timeline' && (
        <div className="space-y-5">
          <div className="bg-[#FFFFFF] border border-[#0B0B0B]/12 p-5 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <label className="space-y-1 flex-1 max-w-md">
              <span className="text-[11px] uppercase tracking-[0.14em] text-[#66645E]">
                Edição para Linha do Tempo (8 Etapas)
              </span>
              <select
                value={timelineEditionId}
                onChange={(e) => setTimelineEditionId(e.target.value)}
                className="w-full min-h-[44px] px-3 bg-[#F7F5F0] border border-[#0B0B0B]/20 text-sm"
              >
                {editions.length === 0 && <option value="">Nenhuma edição criada</option>}
                {editions.map((e) => (
                  <option key={e.id} value={e.id}>
                    Ed. {e.number} — {e.title}
                  </option>
                ))}
              </select>
            </label>
            <button
              type="button"
              disabled={!timelineEditionId || editionTasks.length > 0}
              onClick={() => void handleSeedStages()}
              className="min-h-[44px] px-5 bg-[#0B0B0B] text-[#F7F5F0] text-xs uppercase tracking-[0.12em] hover:bg-[#967B4F] disabled:opacity-45 cursor-pointer"
            >
              Gerar 8 Etapas Padrão
            </button>
          </div>

          {timelineEditionId && (
            <div className="bg-[#FFFFFF] border border-[#0B0B0B]/12 p-5 space-y-2">
              <div className="flex items-center justify-between text-xs uppercase tracking-[0.12em]">
                <span className="text-[#66645E]">Progresso real desta edição</span>
                <span className="font-semibold text-[#0B0B0B] tabular-nums">
                  {editionProgressPct}% ({editionTasks.filter((t) => t.completed).length}/
                  {editionTasks.length})
                </span>
              </div>
              <div className="w-full h-2 bg-[#EFECE5] overflow-hidden">
                <div
                  className="h-full bg-[#967B4F] transition-all"
                  style={{ width: `${editionProgressPct}%` }}
                />
              </div>
              <p className="text-[11px] text-[#66645E]">
                Nenhuma etapa é concluída automaticamente — confirme manualmente cada
                entrega.
              </p>
            </div>
          )}

          {/* Custom Task Form */}
          <div className="bg-[#FFFFFF] border border-[#0B0B0B]/12 p-4 grid grid-cols-1 sm:grid-cols-4 gap-2.5">
            <input
              type="text"
              placeholder="Tarefa personalizada"
              value={taskForm.title}
              onChange={(e) => setTaskForm((p) => ({ ...p, title: e.target.value }))}
              className="min-h-[42px] px-3 bg-[#F7F5F0] border border-[#0B0B0B]/20 text-sm sm:col-span-2"
            />
            <input
              type="date"
              value={taskForm.dueDate}
              onChange={(e) => setTaskForm((p) => ({ ...p, dueDate: e.target.value }))}
              className="min-h-[42px] px-2.5 bg-[#F7F5F0] border border-[#0B0B0B]/20 text-xs"
            />
            <button
              type="button"
              disabled={!timelineEditionId}
              onClick={() => void handleAddTask()}
              className="min-h-[42px] bg-[#0B0B0B] text-[#F7F5F0] text-xs uppercase tracking-[0.12em] hover:bg-[#967B4F] disabled:opacity-40 cursor-pointer"
            >
              + Tarefa
            </button>
          </div>

          <div className="bg-[#FFFFFF] border border-[#0B0B0B]/12 divide-y divide-[#0B0B0B]/10">
            {editionTasks.length === 0 ? (
              <p className="p-6 text-sm text-[#66645E]">
                Clique em &ldquo;Gerar 8 Etapas Padrão&rdquo; ou crie tarefas manuais.
              </p>
            ) : (
              editionTasks
                .slice()
                .sort((a, b) => a.stage.localeCompare(b.stage))
                .map((task) => (
                  <div key={task.id} className="p-4 flex items-center justify-between gap-3">
                    <label className="flex items-start gap-3 cursor-pointer flex-1 min-w-0">
                      <input
                        type="checkbox"
                        checked={task.completed}
                        onChange={() =>
                          void toggleProductionTask(task.id, !task.completed).then(
                            loadData
                          )
                        }
                        className="mt-1 w-4 h-4 accent-[#967B4F]"
                      />
                      <div className="min-w-0">
                        <p
                          className={`text-sm ${
                            task.completed
                              ? 'line-through text-[#66645E]'
                              : 'text-[#0B0B0B] font-medium'
                          }`}
                        >
                          {task.title}
                        </p>
                        <p className="text-[11px] text-[#66645E]">
                          Prazo: {formatDateBrSP(task.dueDate)}
                        </p>
                      </div>
                    </label>
                    <button
                      type="button"
                      onClick={() => void deleteProductionTask(task.id).then(loadData)}
                      aria-label={`Remover ${task.title}`}
                      className="w-9 h-9 inline-flex items-center justify-center text-[#7A3528] cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))
            )}
          </div>
        </div>
      )}

      {/* 4. Instagram Content Calendar */}
      {subTab === 'instagram' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-5 bg-[#FFFFFF] border border-[#0B0B0B]/12 p-5 space-y-3 h-fit">
            <div className="space-y-1">
              <p className="text-[10px] uppercase tracking-[0.16em] text-[#967B4F]">
                PLANEJADO — NÃO PUBLICADO
              </p>
              <h2 className="font-serif text-2xl">Agendar Postagem (Guia)</h2>
            </div>
            <input
              type="text"
              placeholder="Título da peça promocional"
              value={igForm.title}
              onChange={(e) => setIgForm((p) => ({ ...p, title: e.target.value }))}
              className="w-full min-h-[42px] px-3 bg-[#F7F5F0] border border-[#0B0B0B]/20 text-sm"
            />
            <div className="grid grid-cols-2 gap-2.5">
              <select
                value={igForm.format}
                onChange={(e) =>
                  setIgForm((p) => ({
                    ...p,
                    format: e.target.value as InstagramFormat,
                  }))
                }
                className="min-h-[42px] px-2 bg-[#F7F5F0] border border-[#0B0B0B]/20 text-xs"
              >
                {(Object.keys(INSTAGRAM_FORMAT_SPECS) as InstagramFormat[]).map((f) => (
                  <option key={f} value={f}>
                    {INSTAGRAM_FORMAT_SPECS[f].label}
                  </option>
                ))}
              </select>
              <input
                type="date"
                value={igForm.scheduledDate}
                onChange={(e) =>
                  setIgForm((p) => ({ ...p, scheduledDate: e.target.value }))
                }
                className="min-h-[42px] px-2 bg-[#F7F5F0] border border-[#0B0B0B]/20 text-xs"
              />
            </div>
            <textarea
              rows={3}
              placeholder="Legenda planejada"
              value={igForm.caption}
              onChange={(e) => setIgForm((p) => ({ ...p, caption: e.target.value }))}
              className="w-full p-3 bg-[#F7F5F0] border border-[#0B0B0B]/20 text-sm"
            />
            <label className="flex items-start gap-2.5 text-xs text-[#0B0B0B] cursor-pointer">
              <input
                type="checkbox"
                checked={igForm.hasRpgDisclaimer}
                onChange={(e) =>
                  setIgForm((p) => ({ ...p, hasRpgDisclaimer: e.target.checked }))
                }
                className="mt-0.5 w-4 h-4 accent-[#967B4F]"
              />
              <span>Confirmo que a arte e/ou legenda incluem o aviso obrigatório RPG</span>
            </label>
            <button
              type="button"
              onClick={() => void handleAddIgEntry()}
              className="w-full min-h-[44px] bg-[#0B0B0B] text-[#F7F5F0] text-xs uppercase tracking-[0.12em] hover:bg-[#967B4F] cursor-pointer"
            >
              Salvar no Calendário
            </button>
          </div>

          <div className="lg:col-span-7 bg-[#FFFFFF] border border-[#0B0B0B]/12 divide-y divide-[#0B0B0B]/10">
            {igEntries.length === 0 ? (
              <p className="p-6 text-sm text-[#66645E]">
                Nenhum post planejado ainda.
              </p>
            ) : (
              igEntries.map((entry) => (
                <div key={entry.id} className="p-4 space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-[10px] uppercase tracking-[0.14em] text-[#967B4F] font-semibold">
                        PLANEJADO — NÃO PUBLICADO
                      </p>
                      <p className="text-sm font-medium text-[#0B0B0B]">{entry.title}</p>
                      <p className="text-[11px] text-[#66645E]">
                        {INSTAGRAM_FORMAT_SPECS[entry.format].label} ·{' '}
                        {formatDateBrSP(entry.scheduledDate)}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => void deleteInstagramEntry(entry.id).then(loadData)}
                      aria-label={`Remover ${entry.title}`}
                      className="w-9 h-9 inline-flex items-center justify-center text-[#7A3528] cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                    <span className="text-[11px] text-[#66645E]">
                      {entry.hasRpgDisclaimer
                        ? 'Aviso RPG confirmado'
                        : 'Sem aviso RPG — aprovação bloqueada'}
                    </span>
                    <button
                      type="button"
                      onClick={() => void handleToggleIgApproval(entry)}
                      className={`inline-flex items-center gap-1.5 min-h-[36px] px-3 text-[11px] uppercase tracking-[0.1em] border cursor-pointer ${
                        entry.approved
                          ? 'bg-[#0B0B0B] text-[#F7F5F0] border-[#0B0B0B]'
                          : 'border-[#0B0B0B]/25 text-[#0B0B0B] hover:border-[#0B0B0B]'
                      }`}
                    >
                      <ShieldCheck className="w-3.5 h-3.5" />
                      {entry.approved ? 'Aprovada' : 'Aprovar Peça'}
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* 5. Internal Reminders & Events */}
      {subTab === 'reminders' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-5 bg-[#FFFFFF] border border-[#0B0B0B]/12 p-5 space-y-3 h-fit">
            <h2 className="font-serif text-2xl">Novo Lembrete / Evento</h2>
            <input
              type="text"
              placeholder="Título do lembrete"
              value={eventForm.title}
              onChange={(e) => setEventForm((p) => ({ ...p, title: e.target.value }))}
              className="w-full min-h-[42px] px-3 bg-[#F7F5F0] border border-[#0B0B0B]/20 text-sm"
            />
            <div className="grid grid-cols-2 gap-2.5">
              <input
                type="date"
                value={eventForm.eventDate}
                onChange={(e) =>
                  setEventForm((p) => ({ ...p, eventDate: e.target.value }))
                }
                className="min-h-[42px] px-2.5 bg-[#F7F5F0] border border-[#0B0B0B]/20 text-xs"
              />
              <select
                value={eventForm.type}
                onChange={(e) =>
                  setEventForm((p) => ({
                    ...p,
                    type: e.target.value as CalendarEvent['type'],
                  }))
                }
                className="min-h-[42px] px-2.5 bg-[#F7F5F0] border border-[#0B0B0B]/20 text-xs"
              >
                <option value="REMINDER">Lembrete</option>
                <option value="DEADLINE">Prazo</option>
                <option value="LAUNCH">Lançamento</option>
                <option value="MEETING">Reunião</option>
              </select>
            </div>
            <textarea
              rows={2}
              placeholder="Observações internas"
              value={eventForm.notes}
              onChange={(e) => setEventForm((p) => ({ ...p, notes: e.target.value }))}
              className="w-full p-3 bg-[#F7F5F0] border border-[#0B0B0B]/20 text-sm"
            />
            <button
              type="button"
              onClick={() => void handleAddEvent()}
              className="w-full min-h-[44px] bg-[#0B0B0B] text-[#F7F5F0] text-xs uppercase tracking-[0.12em] hover:bg-[#967B4F] cursor-pointer"
            >
              Criar Lembrete
            </button>
          </div>

          <div className="lg:col-span-7 bg-[#FFFFFF] border border-[#0B0B0B]/12 divide-y divide-[#0B0B0B]/10">
            {events.length === 0 ? (
              <p className="p-6 text-sm text-[#66645E]">Nenhum lembrete registrado.</p>
            ) : (
              events.map((ev) => {
                const isRead = readIds.includes(ev.id);
                return (
                  <div
                    key={ev.id}
                    className={`p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                      isRead ? 'opacity-65' : ''
                    }`}
                  >
                    <div className="space-y-0.5 min-w-0">
                      <p className="text-sm font-medium text-[#0B0B0B]">{ev.title}</p>
                      <p className="text-[11px] uppercase tracking-[0.1em] text-[#967B4F]">
                        {ev.type} · {formatDateBrSP(ev.eventDate)}
                      </p>
                      {ev.notes && <p className="text-xs text-[#66645E]">{ev.notes}</p>}
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      {!isRead ? (
                        <button
                          type="button"
                          onClick={() => void handleMarkRead(ev.id)}
                          className="min-h-[36px] px-3 border border-[#0B0B0B]/25 text-[11px] uppercase tracking-[0.1em] hover:border-[#0B0B0B] cursor-pointer"
                        >
                          Marcar como lida
                        </button>
                      ) : (
                        <span className="text-[11px] text-[#66645E]">Lida</span>
                      )}
                      <button
                        type="button"
                        onClick={() => void deleteCalendarEvent(ev.id).then(loadData)}
                        aria-label={`Remover ${ev.title}`}
                        className="w-9 h-9 inline-flex items-center justify-center text-[#7A3528] cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}
