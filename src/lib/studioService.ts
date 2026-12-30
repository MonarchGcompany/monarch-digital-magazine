import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import { db } from './firebase';
import {
  EIGHT_PRODUCTION_STAGES,
  type AdminNotificationRead,
  type AiProduction,
  type CalendarEvent,
  type EditorialReviewReport,
  type InstagramCalendarEntry,
  type ProductionTask,
  type SitePublicationSettings,
  type StoryPlan,
  type VisualProject,
} from '../types/studio';
import type { OfficialCategory } from '../types/admin';

function requireDb() {
  if (!db) {
    throw new Error('Firebase Firestore não está configurado neste ambiente.');
  }
  return db;
}

function toIso(value: unknown): string | undefined {
  if (!value) return undefined;
  if (value instanceof Timestamp) return value.toDate().toISOString();
  if (typeof value === 'string') return value;
  return undefined;
}

export const AI_BACKEND_URL =
  import.meta.env.VITE_MONARCH_AI_BACKEND_URL?.trim() ?? '';
export const isAiBackendConfigured = Boolean(AI_BACKEND_URL);

// ---------- Deterministic Free Editorial Review Checker ----------
const PT_STOPWORDS = new Set([
  'para', 'como', 'mais', 'sobre', 'entre', 'pelo', 'pela', 'pelos', 'pelas',
  'isso', 'esta', 'este', 'esse', 'essa', 'aqui', 'onde', 'quando', 'muito',
  'toda', 'todo', 'todos', 'todas', 'anos', 'meses', 'dias', 'ainda', 'depois',
  'antes', 'mesmo', 'tambem', 'também', 'apos', 'após', 'apenas', 'cada', 'seus',
  'suas', 'nosso', 'nossa', 'com', 'uma', 'uns', 'umas', 'que', 'dos', 'das',
  'por', 'sem', 'sob', 'até', 'ate', 'não', 'nao', 'sim', 'foi', 'são', 'sao',
  'ser', 'ter', 'está', 'esta', 'este', 'ela', 'ele', 'eles', 'elas', 'from',
  'with', 'that', 'this', 'have', 'will', 'into', 'your', 'about', 'monarch',
]);

function normalizeToken(token: string): string {
  return token
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

/**
 * Free, zero-cost deterministic editorial audit comparing draft text
 * strictly against the immutable Source Material.
 */
export function runDeterministicEditorialReview(
  draftText: string,
  headlinePt: string,
  sourceMaterial: string
): EditorialReviewReport {
  const combinedDraft = `${headlinePt}\n${draftText}`.trim();
  const normalizedSource = normalizeToken(sourceMaterial);

  // 1. Repeated words (length >= 5, excluding stopwords, count >= 4)
  const wordCounts = new Map<string, number>();
  const words = combinedDraft.match(/[A-Za-zÀ-ÖØ-öø-ÿ]{5,}/g) ?? [];
  words.forEach((raw) => {
    const key = normalizeToken(raw);
    if (PT_STOPWORDS.has(key)) return;
    wordCounts.set(key, (wordCounts.get(key) ?? 0) + 1);
  });
  const repeatedWords = Array.from(wordCounts.entries())
    .filter(([, count]) => count >= 4)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 12)
    .map(([word, count]) => ({ word, count }));

  // 2. Repeated 3-word phrases
  const tokens = combinedDraft
    .toLowerCase()
    .replace(/[^a-zà-öø-ÿ0-9\s]/gi, ' ')
    .split(/\s+/)
    .filter((t) => t.length >= 2);
  const phraseCounts = new Map<string, number>();
  for (let i = 0; i <= tokens.length - 3; i += 1) {
    const phrase = `${tokens[i]} ${tokens[i + 1]} ${tokens[i + 2]}`;
    if (phrase.length < 10) continue;
    phraseCounts.set(phrase, (phraseCounts.get(phrase) ?? 0) + 1);
  }
  const repeatedPhrases = Array.from(phraseCounts.entries())
    .filter(([, c]) => c >= 2)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 8)
    .map(([phrase]) => phrase);

  // 3. Numbers present in draft but absent from source
  const draftNumbers = Array.from(new Set(combinedDraft.match(/\b\d+(?:[.,]\d+)?\b/g) ?? []));
  const unverifiedNumbers = draftNumbers.filter((n) => !sourceMaterial.includes(n));

  // 4. Dates present in draft (dd/mm/yyyy, dd/mm, or months) absent from source
  const dateRegex = /\b\d{1,2}\/\d{1,2}(?:\/\d{2,4})?\b|\b(?:19|20)\d{2}\b/g;
  const draftDates = Array.from(new Set(combinedDraft.match(dateRegex) ?? []));
  const unverifiedDates = draftDates.filter((d) => !sourceMaterial.includes(d));

  // 5. Capitalized proper nouns (mid-sentence heuristic) absent from source
  const properMatches =
    combinedDraft.match(/(?<=[a-zà-öø-ÿ0-9,;:]\s)[A-ZÁÉÍÓÚÂÊÔÃÕÇ][a-zà-öø-ÿ]{2,}/g) ??
    [];
  const unverifiedNames = Array.from(new Set(properMatches))
    .filter((name) => {
      const n = normalizeToken(name);
      if (PT_STOPWORDS.has(n)) return false;
      return !normalizedSource.includes(n);
    })
    .slice(0, 15);

  return {
    repeatedWords,
    repeatedPhrases,
    unverifiedNumbers,
    unverifiedDates,
    unverifiedNames,
    checkedAt: new Date().toISOString(),
  };
}

// ---------- Optional Backend AI Caller (Zero Keys in Frontend) ----------
export async function invokeOptionalAiBackend(payload: {
  task: 'writer' | 'headlines' | 'classify' | 'layout';
  sourceMaterial: string;
  category?: OfficialCategory;
  instructions?: string;
}): Promise<{
  headlinePt?: string;
  headlineEn?: string;
  draftText?: string;
  category?: OfficialCategory;
  layoutSuggestion?: string;
}> {
  if (!isAiBackendConfigured) {
    throw new Error(
      'Backend de IA não configurado (defina VITE_MONARCH_AI_BACKEND_URL com teto de R$ 50/mês). Utilize a redação manual e o Editorial Review gratuito.'
    );
  }
  const response = await fetch(AI_BACKEND_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!response.ok) {
    throw new Error(`Endpoint de IA retornou status ${response.status}.`);
  }
  return (await response.json()) as {
    headlinePt?: string;
    headlineEn?: string;
    draftText?: string;
    category?: OfficialCategory;
    layoutSuggestion?: string;
  };
}

// ---------- AI Productions CRUD ----------
export async function listAiProductions(): Promise<AiProduction[]> {
  const database = requireDb();
  const snap = await getDocs(
    query(collection(database, 'aiProductions'), orderBy('updatedAt', 'desc'), limit(100))
  );
  return snap.docs.map((d) => {
    const data = d.data();
    return {
      id: d.id,
      title: String(data.title ?? ''),
      category: (data.category as OfficialCategory) ?? 'FASHION',
      status: (data.status as AiProduction['status']) ?? 'DRAFT',
      editionId: String(data.editionId ?? ''),
      sourceMaterial: (data.sourceMaterial as AiProduction['sourceMaterial']) ?? {
        rawText: '',
        pressRelease: '',
        quotes: '',
        dates: '',
        names: '',
        documentNotes: '',
        mediaUrls: [],
      },
      originalSourceMaterial: String(data.originalSourceMaterial ?? ''),
      headlinePt: String(data.headlinePt ?? ''),
      headlineEn: String(data.headlineEn ?? ''),
      subtitle: String(data.subtitle ?? ''),
      draftText: String(data.draftText ?? ''),
      suggestedPageType: (data.suggestedPageType as AiProduction['suggestedPageType']) ?? 'REPORTAGEM',
      layoutSuggestion: String(data.layoutSuggestion ?? ''),
      versions: Array.isArray(data.versions) ? data.versions : [],
      createdAt: toIso(data.createdAt),
      updatedAt: toIso(data.updatedAt),
      approvedByEmail: data.approvedByEmail ? String(data.approvedByEmail) : undefined,
      createdBy: String(data.createdBy ?? ''),
    };
  });
}

export async function saveAiProduction(
  payload: Omit<AiProduction, 'id' | 'createdAt' | 'updatedAt'>,
  existing?: AiProduction
): Promise<string> {
  const database = requireDb();
  const data = {
    title: payload.title.trim(),
    category: payload.category,
    status: payload.status,
    editionId: payload.editionId,
    sourceMaterial: payload.sourceMaterial,
    headlinePt: payload.headlinePt,
    headlineEn: payload.headlineEn,
    subtitle: payload.subtitle,
    draftText: payload.draftText,
    suggestedPageType: payload.suggestedPageType,
    layoutSuggestion: payload.layoutSuggestion,
    versions: payload.versions.slice(-30),
    ...(payload.approvedByEmail ? { approvedByEmail: payload.approvedByEmail } : {}),
    updatedAt: serverTimestamp(),
  };

  if (existing) {
    // Strictly preserve originalSourceMaterial and createdBy
    await updateDoc(doc(database, 'aiProductions', existing.id), {
      ...data,
      originalSourceMaterial: existing.originalSourceMaterial,
      createdBy: existing.createdBy,
    });
    return existing.id;
  }

  const ref = await addDoc(collection(database, 'aiProductions'), {
    ...data,
    originalSourceMaterial: payload.originalSourceMaterial,
    createdBy: payload.createdBy,
    createdAt: serverTimestamp(),
  });
  return ref.id;
}

export async function deleteAiProduction(id: string): Promise<void> {
  await deleteDoc(doc(requireDb(), 'aiProductions', id));
}

// ---------- Visual Projects CRUD ----------
export async function listVisualProjects(): Promise<VisualProject[]> {
  const database = requireDb();
  const snap = await getDocs(
    query(collection(database, 'visualProjects'), orderBy('updatedAt', 'desc'), limit(80))
  );
  return snap.docs.map((d) => {
    const data = d.data();
    return {
      id: d.id,
      name: String(data.name ?? ''),
      mode: (data.mode as VisualProject['mode']) ?? 'custom',
      format: (data.format as VisualProject['format']) ?? 'feed-vertical',
      linkedEditionId: data.linkedEditionId ? String(data.linkedEditionId) : undefined,
      linkedArticleId: data.linkedArticleId ? String(data.linkedArticleId) : undefined,
      caption: String(data.caption ?? ''),
      slides: Array.isArray(data.slides) ? data.slides : [],
      createdAt: toIso(data.createdAt),
      updatedAt: toIso(data.updatedAt),
      createdBy: String(data.createdBy ?? ''),
    };
  });
}

export async function saveVisualProject(
  payload: Omit<VisualProject, 'id' | 'createdAt' | 'updatedAt'>,
  existingId?: string
): Promise<string> {
  const database = requireDb();
  const clean = {
    name: payload.name.trim() || 'Projeto sem título',
    mode: payload.mode,
    format: payload.format,
    ...(payload.linkedEditionId ? { linkedEditionId: payload.linkedEditionId } : {}),
    ...(payload.linkedArticleId ? { linkedArticleId: payload.linkedArticleId } : {}),
    caption: payload.caption,
    slides: payload.slides.slice(0, 10),
    updatedAt: serverTimestamp(),
  };

  if (existingId) {
    await updateDoc(doc(database, 'visualProjects', existingId), clean);
    return existingId;
  }

  const ref = await addDoc(collection(database, 'visualProjects'), {
    ...clean,
    createdBy: payload.createdBy,
    createdAt: serverTimestamp(),
  });
  return ref.id;
}

export async function deleteVisualProject(id: string): Promise<void> {
  await deleteDoc(doc(requireDb(), 'visualProjects', id));
}

// ---------- Site Settings: Official Publication Link (Public Read) ----------
export async function getSitePublicationSettings(): Promise<SitePublicationSettings> {
  const database = requireDb();
  const snap = await getDoc(doc(database, 'siteSettings', 'publication'));
  if (!snap.exists()) {
    return {
      officialPublicUrl: '',
      instagramHandle: '',
      instagramBioCallout: '',
    };
  }
  const data = snap.data();
  return {
    officialPublicUrl: String(data.officialPublicUrl ?? ''),
    instagramHandle: String(data.instagramHandle ?? ''),
    instagramBioCallout: String(data.instagramBioCallout ?? ''),
    updatedAt: toIso(data.updatedAt),
  };
}

export async function saveSitePublicationSettings(
  settings: SitePublicationSettings
): Promise<void> {
  const database = requireDb();
  await setDoc(
    doc(database, 'siteSettings', 'publication'),
    {
      officialPublicUrl: settings.officialPublicUrl.trim(),
      instagramHandle: settings.instagramHandle.trim(),
      instagramBioCallout: settings.instagramBioCallout.trim(),
      updatedAt: serverTimestamp(),
    },
    { merge: true }
  );
}

// ---------- Editorial Calendar Collections ----------
export async function listCalendarData(adminUid: string): Promise<{
  storyPlans: StoryPlan[];
  tasks: ProductionTask[];
  instagramEntries: InstagramCalendarEntry[];
  events: CalendarEvent[];
  readReminderIds: string[];
}> {
  const database = requireDb();
  const [plansSnap, tasksSnap, igSnap, eventsSnap, readsSnap] = await Promise.all([
    getDocs(query(collection(database, 'storyPlans'), limit(150))),
    getDocs(query(collection(database, 'productionTasks'), limit(200))),
    getDocs(query(collection(database, 'instagramCalendar'), limit(150))),
    getDocs(query(collection(database, 'calendarEvents'), limit(150))),
    getDocs(query(collection(database, 'adminNotificationReads'), limit(200))),
  ]);

  const storyPlans: StoryPlan[] = plansSnap.docs.map((d) => {
    const data = d.data();
    return {
      id: d.id,
      title: String(data.title ?? ''),
      category: (data.category as OfficialCategory) ?? 'FASHION',
      targetDate: String(data.targetDate ?? ''),
      assignee: String(data.assignee ?? ''),
      notes: String(data.notes ?? ''),
      editionId: String(data.editionId ?? ''),
      status: (data.status as StoryPlan['status']) ?? 'IDEA',
      createdAt: toIso(data.createdAt),
      createdBy: String(data.createdBy ?? ''),
    };
  });

  const tasks: ProductionTask[] = tasksSnap.docs.map((d) => {
    const data = d.data();
    return {
      id: d.id,
      editionId: String(data.editionId ?? ''),
      title: String(data.title ?? ''),
      stage: String(data.stage ?? EIGHT_PRODUCTION_STAGES[0]),
      dueDate: String(data.dueDate ?? ''),
      assignee: String(data.assignee ?? ''),
      completed: Boolean(data.completed),
      isDefaultStage: Boolean(data.isDefaultStage),
      createdAt: toIso(data.createdAt),
      createdBy: String(data.createdBy ?? ''),
    };
  });

  const instagramEntries: InstagramCalendarEntry[] = igSnap.docs.map((d) => {
    const data = d.data();
    return {
      id: d.id,
      title: String(data.title ?? ''),
      format: (data.format as InstagramCalendarEntry['format']) ?? 'feed-vertical',
      scheduledDate: String(data.scheduledDate ?? ''),
      caption: String(data.caption ?? ''),
      projectId: data.projectId ? String(data.projectId) : undefined,
      hasRpgDisclaimer: Boolean(data.hasRpgDisclaimer),
      approved: Boolean(data.approved),
      createdAt: toIso(data.createdAt),
      createdBy: String(data.createdBy ?? ''),
    };
  });

  const events: CalendarEvent[] = eventsSnap.docs.map((d) => {
    const data = d.data();
    return {
      id: d.id,
      title: String(data.title ?? ''),
      eventDate: String(data.eventDate ?? ''),
      type: (data.type as CalendarEvent['type']) ?? 'REMINDER',
      notes: String(data.notes ?? ''),
      editionId: data.editionId ? String(data.editionId) : undefined,
      createdAt: toIso(data.createdAt),
      createdBy: String(data.createdBy ?? ''),
    };
  });

  const readReminderIds = readsSnap.docs
    .map((d) => d.data() as Partial<AdminNotificationRead>)
    .filter((item) => item.adminUid === adminUid && item.reminderId)
    .map((item) => String(item.reminderId));

  return { storyPlans, tasks, instagramEntries, events, readReminderIds };
}

export async function addStoryPlan(payload: Omit<StoryPlan, 'id' | 'createdAt'>): Promise<string> {
  const ref = await addDoc(collection(requireDb(), 'storyPlans'), {
    ...payload,
    createdAt: serverTimestamp(),
  });
  return ref.id;
}

export async function updateStoryPlanStatus(id: string, status: StoryPlan['status']): Promise<void> {
  await updateDoc(doc(requireDb(), 'storyPlans', id), { status });
}

export async function deleteStoryPlan(id: string): Promise<void> {
  await deleteDoc(doc(requireDb(), 'storyPlans', id));
}

export async function addProductionTask(
  payload: Omit<ProductionTask, 'id' | 'createdAt'>
): Promise<string> {
  const ref = await addDoc(collection(requireDb(), 'productionTasks'), {
    ...payload,
    completed: false,
    createdAt: serverTimestamp(),
  });
  return ref.id;
}

export async function seedEightStageTimeline(
  editionId: string,
  baseDate: string,
  createdBy: string
): Promise<void> {
  const database = requireDb();
  const batch = writeBatch(database);
  const start = new Date(`${baseDate}T12:00:00-03:00`);
  EIGHT_PRODUCTION_STAGES.forEach((stage, idx) => {
    const d = new Date(start.getTime() + idx * 2 * 86400000);
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    const ref = doc(collection(database, 'productionTasks'));
    batch.set(ref, {
      editionId,
      title: stage,
      stage,
      dueDate: `${yyyy}-${mm}-${dd}`,
      assignee: '',
      completed: false,
      isDefaultStage: true,
      createdBy,
      createdAt: serverTimestamp(),
    });
  });
  await batch.commit();
}

export async function toggleProductionTask(id: string, completed: boolean): Promise<void> {
  await updateDoc(doc(requireDb(), 'productionTasks', id), { completed });
}

export async function deleteProductionTask(id: string): Promise<void> {
  await deleteDoc(doc(requireDb(), 'productionTasks', id));
}

export async function addInstagramEntry(
  payload: Omit<InstagramCalendarEntry, 'id' | 'createdAt'>
): Promise<string> {
  if (payload.approved && !payload.hasRpgDisclaimer) {
    throw new Error(
      'Bloqueado: não é permitido aprovar peça promocional sem o aviso obrigatório RPG.'
    );
  }
  const ref = await addDoc(collection(requireDb(), 'instagramCalendar'), {
    ...payload,
    createdAt: serverTimestamp(),
  });
  return ref.id;
}

export async function updateInstagramEntryApproval(
  entry: InstagramCalendarEntry,
  approved: boolean
): Promise<void> {
  if (approved && !entry.hasRpgDisclaimer) {
    throw new Error(
      'Bloqueado: inclua o aviso obrigatório RPG antes de aprovar esta peça.'
    );
  }
  await updateDoc(doc(requireDb(), 'instagramCalendar', entry.id), { approved });
}

export async function deleteInstagramEntry(id: string): Promise<void> {
  await deleteDoc(doc(requireDb(), 'instagramCalendar', id));
}

export async function addCalendarEvent(
  payload: Omit<CalendarEvent, 'id' | 'createdAt'>
): Promise<string> {
  const ref = await addDoc(collection(requireDb(), 'calendarEvents'), {
    ...payload,
    createdAt: serverTimestamp(),
  });
  return ref.id;
}

export async function deleteCalendarEvent(id: string): Promise<void> {
  await deleteDoc(doc(requireDb(), 'calendarEvents', id));
}

export async function markReminderAsRead(reminderId: string, adminUid: string): Promise<void> {
  const docId = `${adminUid}_${reminderId}`.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 120);
  await setDoc(doc(requireDb(), 'adminNotificationReads', docId), {
    reminderId,
    adminUid,
    readAt: serverTimestamp(),
  });
}

// ---------- Launch Checklist (16 items, ALL default unchecked) ----------
export async function getLaunchChecklistState(): Promise<Record<string, boolean>> {
  const snap = await getDoc(doc(requireDb(), 'launchChecklists', 'global'));
  if (!snap.exists()) return {};
  const data = snap.data() as { items?: Record<string, boolean> };
  return data.items ?? {};
}

export async function saveLaunchChecklistState(
  items: Record<string, boolean>,
  updatedBy: string
): Promise<void> {
  await setDoc(
    doc(requireDb(), 'launchChecklists', 'global'),
    {
      items,
      updatedBy,
      updatedAt: serverTimestamp(),
    },
    { merge: true }
  );
}
