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
  where,
  writeBatch,
} from 'firebase/firestore';
import { ref as storageRef, uploadBytes, getDownloadURL } from 'firebase/storage';
import {
  db,
  storage,
  isFirebaseStorageEnabled,
  handleFirestoreError,
  OperationType,
} from './firebase';
import {
  MANDATORY_DISCLAIMER,
  type Article,
  type MagazineIssue,
  type MagazinePage,
  type MagazineTocItem,
  type SectionCategory,
} from '../types/editorial';
import type {
  ArticleRevision,
  CmsArticle,
  CmsEdition,
  CmsMediaItem,
  CmsPage,
  CmsPageType,
  CoverConfig,
  CoverProposal,
  DashboardMetrics,
  EditionStatus,
  PublicationAction,
  PublicationHistoryEntry,
} from '../types/admin';
import { estimateReadTime, isSafeMediaUrl } from './urlSafety';

function requireDb() {
  if (!db) {
    throw new Error(
      'Firebase Firestore não está configurado neste ambiente.'
    );
  }
  return db;
}

function toIsoString(value: unknown): string | undefined {
  if (!value) return undefined;
  if (value instanceof Timestamp) return value.toDate().toISOString();
  if (typeof value === 'string') return value;
  return undefined;
}

// ---------- Admin Verification ----------
export async function verifyActiveAdmin(uid: string): Promise<{
  isAdmin: boolean;
  name?: string;
  role?: string;
}> {
  const database = requireDb();
  const path = `admins/${uid}`;
  try {
    const snap = await getDoc(doc(database, 'admins', uid));
    if (!snap.exists()) {
      return { isAdmin: false };
    }
    const data = snap.data() as {
      active?: boolean;
      name?: string;
      role?: string;
    };
    return {
      isAdmin: data.active === true,
      name: data.name,
      role: data.role,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

// ---------- Dashboard Live Counters ----------
export async function fetchDashboardMetrics(): Promise<DashboardMetrics> {
  const database = requireDb();
  const [editionsSnap, articlesSnap] = await Promise.all([
    getDocs(query(collection(database, 'editions'), limit(200))),
    getDocs(query(collection(database, 'articles'), limit(400))),
  ]);

  let publishedEditions = 0;
  let inProductionEditions = 0;
  let upcomingPublications = 0;

  editionsSnap.forEach((docSnap) => {
    const status = String(docSnap.data().status ?? '');
    if (status === 'PUBLISHED') publishedEditions += 1;
    if (status === 'DRAFT' || status === 'IN_PRODUCTION') inProductionEditions += 1;
    if (status === 'APPROVED') upcomingPublications += 1;
  });

  let inReviewArticles = 0;
  articlesSnap.forEach((docSnap) => {
    const status = String(docSnap.data().status ?? '');
    if (status === 'IN_REVIEW') inReviewArticles += 1;
  });

  return {
    totalEditions: editionsSnap.size,
    publishedEditions,
    inProductionEditions,
    totalArticles: articlesSnap.size,
    inReviewArticles,
    upcomingPublications,
  };
}

// ---------- Editions CRUD ----------
export async function listAllEditions(): Promise<CmsEdition[]> {
  const database = requireDb();
  const snap = await getDocs(
    query(collection(database, 'editions'), orderBy('order', 'asc'), limit(100))
  );
  return snap.docs.map((docSnap) => {
    const data = docSnap.data();
    return {
      id: docSnap.id,
      number: String(data.number ?? ''),
      title: String(data.title ?? ''),
      theme: String(data.theme ?? ''),
      dateLabel: String(data.dateLabel ?? ''),
      year: Number(data.year ?? new Date().getFullYear()),
      season: String(data.season ?? ''),
      description: String(data.description ?? ''),
      editorNote: String(data.editorNote ?? ''),
      slug: String(data.slug ?? ''),
      coverImage: String(data.coverImage ?? ''),
      backCoverImage: String(data.backCoverImage ?? ''),
      order: Number(data.order ?? 0),
      status: (data.status as EditionStatus) ?? 'DRAFT',
      articleIds: Array.isArray(data.articleIds) ? data.articleIds : [],
      coverConfig: data.coverConfig as CoverConfig | undefined,
      instagramCaption: String(data.instagramCaption ?? ''),
      hasMandatoryDisclaimer: Boolean(data.hasMandatoryDisclaimer),
      isCurrent: Boolean(data.isCurrent),
      createdAt: toIsoString(data.createdAt),
      updatedAt: toIsoString(data.updatedAt),
      publishedAt: toIsoString(data.publishedAt),
      createdBy: String(data.createdBy ?? ''),
    };
  });
}

export async function listPublishedEditions(): Promise<CmsEdition[]> {
  const database = requireDb();
  const snap = await getDocs(
    query(
      collection(database, 'editions'),
      where('status', '==', 'PUBLISHED'),
      limit(50)
    )
  );
  const items = snap.docs.map((docSnap) => {
    const data = docSnap.data();
    return {
      id: docSnap.id,
      number: String(data.number ?? ''),
      title: String(data.title ?? ''),
      theme: String(data.theme ?? ''),
      dateLabel: String(data.dateLabel ?? ''),
      year: Number(data.year ?? new Date().getFullYear()),
      season: String(data.season ?? ''),
      description: String(data.description ?? ''),
      editorNote: String(data.editorNote ?? ''),
      slug: String(data.slug ?? ''),
      coverImage: String(data.coverImage ?? ''),
      backCoverImage: String(data.backCoverImage ?? ''),
      order: Number(data.order ?? 0),
      status: 'PUBLISHED' as EditionStatus,
      articleIds: Array.isArray(data.articleIds) ? data.articleIds : [],
      coverConfig: data.coverConfig as CoverConfig | undefined,
      instagramCaption: String(data.instagramCaption ?? ''),
      hasMandatoryDisclaimer: Boolean(data.hasMandatoryDisclaimer),
      isCurrent: Boolean(data.isCurrent),
      createdAt: toIsoString(data.createdAt),
      updatedAt: toIsoString(data.updatedAt),
      publishedAt: toIsoString(data.publishedAt),
      createdBy: String(data.createdBy ?? ''),
    };
  });
  return items.sort((a, b) => a.order - b.order || b.year - a.year);
}

export async function saveEdition(
  payload: Omit<CmsEdition, 'id' | 'createdAt' | 'updatedAt'>,
  existingId?: string
): Promise<string> {
  const database = requireDb();
  const cleanData = {
    number: payload.number.trim(),
    title: payload.title.trim(),
    theme: payload.theme.trim(),
    dateLabel: payload.dateLabel.trim(),
    year: payload.year,
    season: payload.season.trim(),
    description: payload.description.trim(),
    editorNote: payload.editorNote.trim(),
    slug: payload.slug.trim(),
    coverImage: isSafeMediaUrl(payload.coverImage) ? payload.coverImage.trim() : '',
    backCoverImage: isSafeMediaUrl(payload.backCoverImage)
      ? payload.backCoverImage.trim()
      : '',
    order: Number.isFinite(payload.order) ? payload.order : 0,
    status: payload.status,
    articleIds: payload.articleIds.slice(0, 50),
    instagramCaption: payload.instagramCaption.trim(),
    hasMandatoryDisclaimer: payload.hasMandatoryDisclaimer,
    isCurrent: Boolean(payload.isCurrent),
    ...(payload.coverConfig ? { coverConfig: payload.coverConfig } : {}),
    updatedAt: serverTimestamp(),
  };

  if (existingId) {
    await updateDoc(doc(database, 'editions', existingId), cleanData);
    return existingId;
  }

  const ref = await addDoc(collection(database, 'editions'), {
    ...cleanData,
    createdBy: payload.createdBy,
    createdAt: serverTimestamp(),
  });
  return ref.id;
}

export async function deleteEditionOnly(editionId: string): Promise<void> {
  const database = requireDb();
  // Delete only pages owned by this edition; shared articles and media remain untouched
  const pagesSnap = await getDocs(
    collection(database, 'editions', editionId, 'pages')
  );
  const batch = writeBatch(database);
  pagesSnap.forEach((pageDoc) => batch.delete(pageDoc.ref));
  batch.delete(doc(database, 'editions', editionId));
  await batch.commit();
}

// ---------- Page Manager CRUD ----------
export async function listEditionPages(editionId: string): Promise<CmsPage[]> {
  const database = requireDb();
  const snap = await getDocs(
    query(
      collection(database, 'editions', editionId, 'pages'),
      orderBy('pageNumber', 'asc'),
      limit(120)
    )
  );
  return snap.docs.map((docSnap) => {
    const data = docSnap.data();
    return {
      id: docSnap.id,
      pageNumber: Number(data.pageNumber ?? 1),
      type: (data.type as CmsPageType) ?? 'EDITORIAL',
      kicker: String(data.kicker ?? ''),
      title: String(data.title ?? ''),
      subtitle: String(data.subtitle ?? ''),
      byline: String(data.byline ?? ''),
      image: String(data.image ?? ''),
      imageAlt: String(data.imageAlt ?? ''),
      imageCaption: String(data.imageCaption ?? ''),
      body: Array.isArray(data.body) ? data.body.map(String) : [],
      quote: String(data.quote ?? ''),
      quoteAuthor: String(data.quoteAuthor ?? ''),
      interviewQA: Array.isArray(data.interviewQA) ? data.interviewQA : [],
      highlights: Array.isArray(data.highlights) ? data.highlights : [],
      colophon: Array.isArray(data.colophon) ? data.colophon : [],
      updatedAt: toIsoString(data.updatedAt),
    };
  });
}

export async function saveEditionPage(
  editionId: string,
  page: Omit<CmsPage, 'id' | 'updatedAt'>,
  pageId?: string
): Promise<string> {
  const database = requireDb();
  const cleanPage = {
    pageNumber: Math.max(1, Math.round(page.pageNumber)),
    type: page.type,
    kicker: page.kicker.trim(),
    title: page.title.trim(),
    subtitle: page.subtitle.trim(),
    byline: page.byline.trim(),
    image: isSafeMediaUrl(page.image) ? page.image.trim() : '',
    imageAlt: page.imageAlt.trim(),
    imageCaption: page.imageCaption.trim(),
    body: page.body.map((p) => p.trim()).filter(Boolean).slice(0, 40),
    quote: page.quote.trim(),
    quoteAuthor: page.quoteAuthor.trim(),
    interviewQA: page.interviewQA
      .filter((qa) => qa.question.trim() || qa.answer.trim())
      .slice(0, 20),
    highlights: page.highlights
      .filter((h) => h.label.trim() || h.value.trim())
      .slice(0, 12),
    colophon: page.colophon
      .filter((c) => c.role.trim() || c.name.trim())
      .slice(0, 20),
    updatedAt: serverTimestamp(),
  };

  if (pageId) {
    await setDoc(
      doc(database, 'editions', editionId, 'pages', pageId),
      cleanPage,
      { merge: true }
    );
    return pageId;
  }

  const ref = await addDoc(
    collection(database, 'editions', editionId, 'pages'),
    cleanPage
  );
  return ref.id;
}

export async function deleteEditionPage(
  editionId: string,
  pageId: string
): Promise<void> {
  const database = requireDb();
  await deleteDoc(doc(database, 'editions', editionId, 'pages', pageId));
}

export async function reorderEditionPages(
  editionId: string,
  orderedPages: CmsPage[]
): Promise<void> {
  const database = requireDb();
  const batch = writeBatch(database);
  orderedPages.forEach((page, index) => {
    const ref = doc(database, 'editions', editionId, 'pages', page.id);
    batch.update(ref, {
      pageNumber: index + 1,
      updatedAt: serverTimestamp(),
    });
  });
  await batch.commit();
}

// ---------- Articles & Immutable Revisions ----------
export async function listAllArticles(): Promise<CmsArticle[]> {
  const database = requireDb();
  const snap = await getDocs(
    query(collection(database, 'articles'), orderBy('updatedAt', 'desc'), limit(200))
  );
  return snap.docs.map((docSnap) => mapDocToCmsArticle(docSnap.id, docSnap.data()));
}

export async function listPublishedArticles(): Promise<CmsArticle[]> {
  const database = requireDb();
  const snap = await getDocs(
    query(
      collection(database, 'articles'),
      where('status', '==', 'PUBLISHED'),
      limit(150)
    )
  );
  return snap.docs.map((docSnap) => mapDocToCmsArticle(docSnap.id, docSnap.data()));
}

function mapDocToCmsArticle(
  id: string,
  data: Record<string, unknown>
): CmsArticle {
  return {
    id,
    slug: String(data.slug ?? ''),
    title: String(data.title ?? ''),
    titleEn: String(data.titleEn ?? ''),
    subtitle: String(data.subtitle ?? ''),
    excerpt: String(data.excerpt ?? ''),
    content: String(data.content ?? ''),
    category: (data.category as CmsArticle['category']) ?? 'FASHION',
    author: String(data.author ?? ''),
    credits: Array.isArray(data.credits) ? data.credits : [],
    image: String(data.image ?? ''),
    imageAlt: String(data.imageAlt ?? ''),
    imageCaption: String(data.imageCaption ?? ''),
    editionId: String(data.editionId ?? ''),
    status: (data.status as CmsArticle['status']) ?? 'DRAFT',
    isSpecialFeature: Boolean(data.isSpecialFeature),
    dateLabel: String(data.dateLabel ?? ''),
    readTime: String(data.readTime ?? '4 min de leitura'),
    originalSourceText: String(data.originalSourceText ?? ''),
    createdAt: toIsoString(data.createdAt),
    updatedAt: toIsoString(data.updatedAt),
    publishedAt: toIsoString(data.publishedAt),
    createdBy: String(data.createdBy ?? ''),
  };
}

export async function saveArticle(
  payload: Omit<CmsArticle, 'id' | 'createdAt' | 'updatedAt' | 'readTime'>,
  editor: { uid: string; email: string; revisionNote?: string },
  existingArticle?: CmsArticle
): Promise<string> {
  const database = requireDb();
  const baseData = {
    slug: payload.slug.trim(),
    title: payload.title.trim(),
    titleEn: payload.titleEn.trim(),
    subtitle: payload.subtitle.trim(),
    excerpt: payload.excerpt.trim(),
    content: payload.content,
    category: payload.category,
    author: payload.author.trim(),
    credits: payload.credits.filter((c) => c.role.trim() && c.name.trim()).slice(0, 20),
    image: isSafeMediaUrl(payload.image) ? payload.image.trim() : '',
    imageAlt: payload.imageAlt.trim(),
    imageCaption: payload.imageCaption.trim(),
    editionId: payload.editionId.trim(),
    status: payload.status,
    isSpecialFeature: Boolean(payload.isSpecialFeature),
    dateLabel: payload.dateLabel.trim(),
    readTime: estimateReadTime(payload.content),
    updatedAt: serverTimestamp(),
    ...(payload.status === 'PUBLISHED' && !existingArticle?.publishedAt
      ? { publishedAt: serverTimestamp() }
      : {}),
  };

  if (existingArticle) {
    // Strictly preserve originalSourceText and createdBy (enforced also in firestore.rules)
    await updateDoc(doc(database, 'articles', existingArticle.id), {
      ...baseData,
      originalSourceText: existingArticle.originalSourceText,
      createdBy: existingArticle.createdBy,
    });

    await addDoc(collection(database, 'articles', existingArticle.id, 'revisions'), {
      title: baseData.title,
      titleEn: baseData.titleEn,
      subtitle: baseData.subtitle,
      content: baseData.content,
      note: editor.revisionNote?.trim() || 'Revisão editorial salva',
      editedBy: editor.uid,
      editedByEmail: editor.email,
      createdAt: serverTimestamp(),
    });

    return existingArticle.id;
  }

  const ref = await addDoc(collection(database, 'articles'), {
    ...baseData,
    originalSourceText: payload.originalSourceText || payload.content,
    createdBy: editor.uid,
    createdAt: serverTimestamp(),
  });

  await addDoc(collection(database, 'articles', ref.id, 'revisions'), {
    title: baseData.title,
    titleEn: baseData.titleEn,
    subtitle: baseData.subtitle,
    content: baseData.content,
    note: 'Versão original criada',
    editedBy: editor.uid,
    editedByEmail: editor.email,
    createdAt: serverTimestamp(),
  });

  return ref.id;
}

export async function listArticleRevisions(
  articleId: string
): Promise<ArticleRevision[]> {
  const database = requireDb();
  const snap = await getDocs(
    query(
      collection(database, 'articles', articleId, 'revisions'),
      orderBy('createdAt', 'desc'),
      limit(30)
    )
  );
  return snap.docs.map((docSnap) => {
    const data = docSnap.data();
    return {
      id: docSnap.id,
      title: String(data.title ?? ''),
      titleEn: String(data.titleEn ?? ''),
      subtitle: String(data.subtitle ?? ''),
      content: String(data.content ?? ''),
      note: String(data.note ?? ''),
      editedBy: String(data.editedBy ?? ''),
      editedByEmail: String(data.editedByEmail ?? ''),
      createdAt: toIsoString(data.createdAt),
    };
  });
}

export async function deleteArticle(articleId: string): Promise<void> {
  const database = requireDb();
  await deleteDoc(doc(database, 'articles', articleId));
}

// ---------- Media Library ----------
export async function listMediaItems(): Promise<CmsMediaItem[]> {
  const database = requireDb();
  const snap = await getDocs(
    query(collection(database, 'media'), orderBy('createdAt', 'desc'), limit(200))
  );
  return snap.docs.map((docSnap) => {
    const data = docSnap.data();
    return {
      id: docSnap.id,
      name: String(data.name ?? ''),
      description: String(data.description ?? ''),
      credit: String(data.credit ?? ''),
      url: String(data.url ?? ''),
      alt: String(data.alt ?? ''),
      storagePath: data.storagePath ? String(data.storagePath) : undefined,
      tags: Array.isArray(data.tags) ? data.tags.map(String) : [],
      createdAt: toIsoString(data.createdAt),
      createdBy: String(data.createdBy ?? ''),
    };
  });
}

export async function createMediaItem(
  payload: Omit<CmsMediaItem, 'id' | 'createdAt'>
): Promise<string> {
  const database = requireDb();
  if (!isSafeMediaUrl(payload.url)) {
    throw new Error('URL inválida. Utilize apenas endereços https://, http:// ou caminhos internos seguros.');
  }
  const ref = await addDoc(collection(database, 'media'), {
    name: payload.name.trim(),
    description: payload.description.trim(),
    credit: payload.credit.trim(),
    url: payload.url.trim(),
    alt: payload.alt.trim(),
    ...(payload.storagePath ? { storagePath: payload.storagePath } : {}),
    tags: payload.tags.slice(0, 15),
    createdBy: payload.createdBy,
    createdAt: serverTimestamp(),
  });
  return ref.id;
}

export async function uploadMediaFileToStorage(file: File): Promise<{
  url: string;
  storagePath: string;
}> {
  if (!isFirebaseStorageEnabled || !storage) {
    throw new Error(
      'O upload para Firebase Storage está desativado. Ative VITE_FIREBASE_STORAGE_ENABLED="true" ou cadastre por URL.'
    );
  }
  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
  const storagePath = `monarch-media/${Date.now()}_${safeName}`;
  const fileRef = storageRef(storage, storagePath);
  await uploadBytes(fileRef, file, { contentType: file.type });
  const url = await getDownloadURL(fileRef);
  return { url, storagePath };
}

export async function checkMediaUsage(mediaUrl: string): Promise<string[]> {
  const database = requireDb();
  const usages: string[] = [];

  const [editionsSnap, articlesSnap, proposalsSnap] = await Promise.all([
    getDocs(query(collection(database, 'editions'), limit(100))),
    getDocs(query(collection(database, 'articles'), limit(200))),
    getDocs(query(collection(database, 'coverProposals'), limit(100))),
  ]);

  editionsSnap.forEach((d) => {
    const data = d.data();
    if (
      data.coverImage === mediaUrl ||
      data.backCoverImage === mediaUrl ||
      data.coverConfig?.imageUrl === mediaUrl
    ) {
      usages.push(`Edição: ${String(data.number ?? d.id)}`);
    }
  });

  articlesSnap.forEach((d) => {
    const data = d.data();
    if (data.image === mediaUrl) {
      usages.push(`Matéria: ${String(data.title ?? d.id)}`);
    }
  });

  proposalsSnap.forEach((d) => {
    const data = d.data();
    if (data.config?.imageUrl === mediaUrl) {
      usages.push(`Proposta de Capa: ${String(data.name ?? d.id)}`);
    }
  });

  return usages;
}

export async function deleteMediaItem(mediaId: string): Promise<void> {
  const database = requireDb();
  await deleteDoc(doc(database, 'media', mediaId));
}

// ---------- Cover Studio Proposals ----------
export async function listCoverProposals(
  editionId?: string
): Promise<CoverProposal[]> {
  const database = requireDb();
  const q = editionId
    ? query(
        collection(database, 'coverProposals'),
        where('editionId', '==', editionId),
        limit(40)
      )
    : query(collection(database, 'coverProposals'), limit(60));
  const snap = await getDocs(q);
  return snap.docs
    .map((docSnap) => {
      const data = docSnap.data();
      return {
        id: docSnap.id,
        editionId: String(data.editionId ?? ''),
        name: String(data.name ?? ''),
        config: data.config as CoverConfig,
        approved: Boolean(data.approved),
        createdAt: toIsoString(data.createdAt),
        createdBy: String(data.createdBy ?? ''),
      };
    })
    .sort((a, b) => (b.createdAt ?? '').localeCompare(a.createdAt ?? ''));
}

export async function saveCoverProposal(
  editionId: string,
  name: string,
  config: CoverConfig,
  createdBy: string,
  approved = false
): Promise<string> {
  const database = requireDb();
  const ref = await addDoc(collection(database, 'coverProposals'), {
    editionId,
    name: name.trim(),
    config,
    approved,
    createdBy,
    createdAt: serverTimestamp(),
  });
  return ref.id;
}

export async function approveCoverForEdition(
  editionId: string,
  proposalId: string | null,
  config: CoverConfig
): Promise<void> {
  const database = requireDb();
  const batch = writeBatch(database);
  batch.update(doc(database, 'editions', editionId), {
    coverImage: config.imageUrl,
    coverConfig: config,
    hasMandatoryDisclaimer: config.showDisclaimer,
    updatedAt: serverTimestamp(),
  });

  if (proposalId) {
    batch.update(doc(database, 'coverProposals', proposalId), {
      approved: true,
      config,
    });
  }

  await batch.commit();
}

// ---------- Publishing Center & Immutable History ----------
export async function listPublicationHistory(
  editionId?: string
): Promise<PublicationHistoryEntry[]> {
  const database = requireDb();
  const q = editionId
    ? query(
        collection(database, 'publicationHistory'),
        where('editionId', '==', editionId),
        limit(50)
      )
    : query(
        collection(database, 'publicationHistory'),
        orderBy('createdAt', 'desc'),
        limit(60)
      );
  const snap = await getDocs(q);
  return snap.docs
    .map((docSnap) => {
      const data = docSnap.data();
      return {
        id: docSnap.id,
        editionId: String(data.editionId ?? ''),
        editionSlug: String(data.editionSlug ?? ''),
        editionNumber: String(data.editionNumber ?? ''),
        editionTitle: String(data.editionTitle ?? ''),
        action: data.action as PublicationAction,
        performedBy: String(data.performedBy ?? ''),
        performedByEmail: String(data.performedByEmail ?? ''),
        note: String(data.note ?? ''),
        createdAt: toIsoString(data.createdAt),
      };
    })
    .sort((a, b) => (b.createdAt ?? '').localeCompare(a.createdAt ?? ''));
}

export async function transitionEditionStatus(
  edition: CmsEdition,
  nextStatus: EditionStatus,
  action: PublicationAction,
  actor: { uid: string; email: string },
  note: string
): Promise<void> {
  const database = requireDb();
  const batch = writeBatch(database);
  batch.update(doc(database, 'editions', edition.id), {
    status: nextStatus,
    updatedAt: serverTimestamp(),
    ...(nextStatus === 'PUBLISHED' ? { publishedAt: serverTimestamp() } : {}),
  });

  const historyRef = doc(collection(database, 'publicationHistory'));
  batch.set(historyRef, {
    editionId: edition.id,
    editionSlug: edition.slug,
    editionNumber: edition.number,
    editionTitle: edition.title,
    action,
    performedBy: actor.uid,
    performedByEmail: actor.email,
    note: note.trim(),
    createdAt: serverTimestamp(),
  });

  await batch.commit();
}

// ---------- Adapters to Existing Public & FlipBook Components ----------
const PAGE_TYPE_MAP: Record<CmsPageType, MagazinePage['type']> = {
  CAPA: 'cover',
  APRESENTAÇÃO: 'letter',
  ÍNDICE: 'toc',
  EDITORIAL: 'editorial',
  REPORTAGEM: 'report',
  ENTREVISTA: 'interview',
  EDITORIAL_VISUAL: 'visual',
  ESPECIAL: 'special',
  CONTRACAPA: 'backcover',
};

export function mapCmsEditionToMagazineIssue(
  edition: CmsEdition,
  cmsPages: CmsPage[]
): MagazineIssue {
  const sorted = [...cmsPages].sort((a, b) => a.pageNumber - b.pageNumber);

  const toc: MagazineTocItem[] = sorted
    .filter((p) => p.type !== 'CAPA' && p.type !== 'ÍNDICE')
    .map((p) => ({
      pageNumber: p.pageNumber,
      section: p.kicker || p.type,
      title: p.title,
      subtitle: p.subtitle || '',
    }));

  const pages: MagazinePage[] = sorted.map((p) => ({
    pageNumber: p.pageNumber,
    type: PAGE_TYPE_MAP[p.type] ?? 'editorial',
    kicker: p.kicker,
    title: p.title,
    subtitle: p.subtitle,
    byline: p.byline,
    image: p.image || (p.type === 'CAPA' ? edition.coverImage : undefined),
    imageAlt: p.imageAlt || p.title,
    imageCaption: p.imageCaption,
    body: p.body,
    quote: p.quote,
    quoteAuthor: p.quoteAuthor,
    interviewQA: p.interviewQA,
    highlights: p.highlights,
    tocItems: p.type === 'ÍNDICE' ? toc : undefined,
    colophon: p.colophon,
  }));

  return {
    slug: edition.slug,
    number: edition.number,
    title: edition.title,
    subtitle: edition.theme || edition.description,
    season: edition.season || edition.dateLabel,
    year: edition.year,
    published: edition.status === 'PUBLISHED',
    isCurrent: edition.isCurrent,
    coverImage: edition.coverImage || undefined,
    coverAlt: `Capa de ${edition.number} — ${edition.title}`,
    coverTheme: edition.coverImage ? 'photo' : 'obsidian',
    description: edition.description,
    editorNote: edition.editorNote,
    pageCount: pages.length,
    instagramCaption:
      edition.instagramCaption ||
      `MONARCH — ${edition.number}: "${edition.title}".\n\n${MANDATORY_DISCLAIMER}`,
    toc,
    pages,
  };
}

const CATEGORY_LABEL_PT: Record<SectionCategory, string> = {
  fashion: 'Moda',
  luxury: 'Luxo',
  business: 'Negócios',
  society: 'Sociedade',
  lifestyle: 'Estilo de Vida',
  culture: 'Cultura',
  events: 'Eventos',
  people: 'Personalidades',
};

export function mapCmsArticleToPublicArticle(
  cms: CmsArticle,
  editionSlugById: Record<string, string>
): Article {
  const category = cms.category.toLowerCase() as SectionCategory;
  const paragraphs = cms.content
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean);

  return {
    slug: cms.slug,
    title: cms.title,
    subtitle: cms.subtitle || cms.titleEn,
    category,
    categoryLabel: CATEGORY_LABEL_PT[category] ?? cms.category,
    author: cms.author || 'Redação MONARCH',
    date: cms.dateLabel || '',
    readTime: cms.readTime || estimateReadTime(cms.content),
    image: cms.image,
    imageAlt: cms.imageAlt || cms.title,
    imageCaption: cms.imageCaption || '',
    isSpecialFeature: cms.isSpecialFeature,
    excerpt: cms.excerpt || paragraphs[0]?.slice(0, 180) || '',
    paragraphs: paragraphs.length > 0 ? paragraphs : [cms.content],
    credits: cms.credits,
    issueSlug: editionSlugById[cms.editionId] || 'edition-001',
  };
}
