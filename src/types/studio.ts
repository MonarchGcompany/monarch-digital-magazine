import type { CmsPageType, OfficialCategory } from './admin';

// ---------- 1. MONARCH AI EDITORIAL STUDIO ----------
export type AiProductionStatus =
  | 'DRAFT'
  | 'GENERATED'
  | 'IN_REVIEW'
  | 'APPROVED'
  | 'PUBLISHED';

export const AI_STATUS_LABELS: Record<AiProductionStatus, string> = {
  DRAFT: 'Rascunho',
  GENERATED: 'Gerado',
  IN_REVIEW: 'Em revisão',
  APPROVED: 'Aprovado',
  PUBLISHED: 'Publicado',
};

export interface AiVersionSnapshot {
  id: string;
  label: string;
  headlinePt: string;
  headlineEn: string;
  draftText: string;
  layoutSuggestion: string;
  savedAt: string;
  savedByEmail: string;
}

export interface SourceMaterialData {
  rawText: string;
  pressRelease: string;
  quotes: string;
  dates: string;
  names: string;
  documentNotes: string;
  mediaUrls: string[];
}

export interface EditorialReviewReport {
  repeatedWords: Array<{ word: string; count: number }>;
  repeatedPhrases: string[];
  unverifiedNumbers: string[];
  unverifiedDates: string[];
  unverifiedNames: string[];
  checkedAt: string;
}

export interface AiProduction {
  id: string;
  title: string;
  category: OfficialCategory;
  status: AiProductionStatus;
  editionId: string;
  sourceMaterial: SourceMaterialData;
  /** Strictly immutable after creation (enforced in UI and firestore.rules) */
  originalSourceMaterial: string;
  headlinePt: string;
  headlineEn: string;
  subtitle: string;
  draftText: string;
  suggestedPageType: CmsPageType;
  layoutSuggestion: string;
  versions: AiVersionSnapshot[];
  createdAt?: string;
  updatedAt?: string;
  approvedByEmail?: string;
  createdBy: string;
}

// ---------- 2. MONARCH VISUAL STUDIO & INSTAGRAM ----------
export type InstagramFormat =
  | 'feed-vertical'
  | 'feed-square'
  | 'story'
  | 'carousel';

export const INSTAGRAM_FORMAT_SPECS: Record<
  InstagramFormat,
  { label: string; width: number; height: number; ratioLabel: string }
> = {
  'feed-vertical': {
    label: 'Feed Vertical 4:5',
    width: 1080,
    height: 1350,
    ratioLabel: '4:5 · 1080×1350',
  },
  'feed-square': {
    label: 'Feed Quadrado 1:1',
    width: 1080,
    height: 1080,
    ratioLabel: '1:1 · 1080×1080',
  },
  story: {
    label: 'Stories 9:16',
    width: 1080,
    height: 1920,
    ratioLabel: '9:16 · 1080×1920',
  },
  carousel: {
    label: 'Carrossel 4:5',
    width: 1080,
    height: 1350,
    ratioLabel: '4:5 · 1080×1350',
  },
};

export type VisualLayerType =
  | 'image'
  | 'logo'
  | 'headline'
  | 'subtitle'
  | 'callout'
  | 'line';

export interface VisualLayer {
  id: string;
  type: VisualLayerType;
  label: string;
  text: string;
  imageUrl?: string;
  /** Position in percentage (0..100) relative to canvas dimensions */
  x: number;
  y: number;
  /** Width in percentage (10..100) */
  width: number;
  /** Height in percentage (for image or line) */
  height: number;
  /** Image zoom factor (1..2.5) */
  zoom?: number;
  /** Font size relative to 1080px canvas width */
  fontSize: number;
  color: string;
  fontFamily: 'serif' | 'sans';
  italic?: boolean;
  align: 'left' | 'center' | 'right';
  opacity: number;
  visible: boolean;
}

export interface DisclaimerBadgeConfig {
  position: 'bottom-center' | 'bottom-left' | 'bottom-right' | 'top-center';
  textColor: string;
  backgroundColor: string;
  fontSize: number; // relative to 1080px canvas (min 18 for mobile legibility)
}

export interface VisualSlide {
  id: string;
  name: string;
  backgroundColor: string;
  layers: VisualLayer[];
  disclaimer: DisclaimerBadgeConfig;
}

export interface VisualProject {
  id: string;
  name: string;
  mode: 'cover-promo' | 'editorial-promo' | 'custom';
  format: InstagramFormat;
  linkedEditionId?: string;
  linkedArticleId?: string;
  caption: string;
  slides: VisualSlide[];
  createdAt?: string;
  updatedAt?: string;
  createdBy: string;
}

export interface SitePublicationSettings {
  officialPublicUrl: string;
  instagramHandle: string;
  instagramBioCallout: string;
  updatedAt?: string;
}

// ---------- 3. MONARCH EDITORIAL CALENDAR ----------
export type StoryPlanStatus = 'IDEA' | 'ASSIGNED' | 'IN_PROGRESS' | 'READY';

export const STORY_PLAN_STATUS_LABELS: Record<StoryPlanStatus, string> = {
  IDEA: 'Ideia',
  ASSIGNED: 'Pautada',
  IN_PROGRESS: 'Em produção',
  READY: 'Pronta',
};

export interface StoryPlan {
  id: string;
  title: string;
  category: OfficialCategory;
  targetDate: string; // YYYY-MM-DD
  assignee: string;
  notes: string;
  editionId: string;
  status: StoryPlanStatus;
  createdAt?: string;
  createdBy: string;
}

export const EIGHT_PRODUCTION_STAGES = [
  '1. Pauta & Conceito',
  '2. Material Base',
  '3. Redação & Revisão',
  '4. Curadoria Fotográfica',
  '5. Diagramação de Páginas',
  '6. Capa no Cover Studio',
  '7. Prévia Privada',
  '8. Aprovação & Lançamento',
] as const;

export interface ProductionTask {
  id: string;
  editionId: string;
  title: string;
  stage: string;
  dueDate: string; // YYYY-MM-DD
  assignee: string;
  completed: boolean;
  isDefaultStage?: boolean;
  createdAt?: string;
  createdBy: string;
}

export interface InstagramCalendarEntry {
  id: string;
  title: string;
  format: InstagramFormat;
  scheduledDate: string; // YYYY-MM-DD
  caption: string;
  projectId?: string;
  hasRpgDisclaimer: boolean;
  approved: boolean;
  createdAt?: string;
  createdBy: string;
}

export interface CalendarEvent {
  id: string;
  title: string;
  eventDate: string; // YYYY-MM-DD
  type: 'DEADLINE' | 'LAUNCH' | 'MEETING' | 'REMINDER';
  notes: string;
  editionId?: string;
  createdAt?: string;
  createdBy: string;
}

export interface AdminNotificationRead {
  id: string;
  reminderId: string;
  adminUid: string;
  readAt?: string;
}

// ---------- 4. AUDIT REPORT & 16-ITEM LAUNCH CHECKLIST ----------
export type AuditStatus =
  | 'PASS'
  | 'WARNING'
  | 'FAIL'
  | 'NOT TESTED'
  | 'NOT CONFIGURED';

export type LaunchReadinessRating =
  | 'READY FOR LAUNCH'
  | 'READY WITH WARNINGS'
  | 'NOT READY FOR LAUNCH';

export interface AuditItem {
  id: string;
  area: string;
  status: AuditStatus;
  detail: string;
}

export const LAUNCH_CHECKLIST_ITEMS: Array<{
  id: string;
  label: string;
  category: string;
}> = [
  { id: 'c01', category: 'Infraestrutura', label: 'Variáveis VITE_FIREBASE_* configuradas no ambiente de produção' },
  { id: 'c02', category: 'Segurança', label: 'Regras firestore.rules publicadas e validadas no console do Firebase' },
  { id: 'c03', category: 'Segurança', label: 'Login E-mail/Senha ativo e documento admins/{uid} com active: true criado' },
  { id: 'c04', category: 'Segurança', label: 'Confirmado que /admin não possui nenhum link no cabeçalho ou rodapé públicos' },
  { id: 'c05', category: 'Conteúdo', label: 'Pelo menos uma edição oficial revisada no módulo Editions' },
  { id: 'c06', category: 'Conteúdo', label: 'Capa e contracapa definitivas aprovadas no MONARCH Cover Studio' },
  { id: 'c07', category: 'Conteúdo', label: 'Todas as páginas ordenadas e revisadas no Page Manager' },
  { id: 'c08', category: 'Compliance RPG', label: 'Aviso obrigatório presente no topo, home, rodapé, contracapa e peças sociais' },
  { id: 'c09', category: 'Mídia', label: 'Todas as imagens da Media Library carregam sem erro e com créditos corretos' },
  { id: 'c10', category: 'Prévia', label: 'Edição folheada do início ao fim no modo Prévia Privada (desktop e celular)' },
  { id: 'c11', category: 'Dispositivos', label: 'Leitura e toque testados em smartphone Android real' },
  { id: 'c12', category: 'Dispositivos', label: 'Área pública testada em janela anônima sem login' },
  { id: 'c13', category: 'Divulgação', label: 'Link público oficial salvo em siteSettings/publication' },
  { id: 'c14', category: 'Divulgação', label: 'Peças do Instagram exportadas em PNG/JPG com aviso RPG legível' },
  { id: 'c15', category: 'Editorial', label: 'Calendário de lançamentos e legendas conferidos no Editorial Calendar' },
  { id: 'c16', category: 'Aprovação', label: 'Aprovação humana final concedida pela direção editorial antes do lançamento' },
];
