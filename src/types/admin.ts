import type { ArticleCredit } from './editorial';

export type EditionStatus =
  | 'DRAFT'
  | 'IN_PRODUCTION'
  | 'APPROVED'
  | 'PUBLISHED'
  | 'UNPUBLISHED'
  | 'ARCHIVED';

export type ArticleStatus =
  | 'DRAFT'
  | 'IN_REVIEW'
  | 'APPROVED'
  | 'PUBLISHED'
  | 'ARCHIVED';

export type CmsPageType =
  | 'CAPA'
  | 'APRESENTAÇÃO'
  | 'ÍNDICE'
  | 'EDITORIAL'
  | 'REPORTAGEM'
  | 'ENTREVISTA'
  | 'EDITORIAL_VISUAL'
  | 'ESPECIAL'
  | 'CONTRACAPA';

export type OfficialCategory =
  | 'FASHION'
  | 'LUXURY'
  | 'BUSINESS'
  | 'SOCIETY'
  | 'LIFESTYLE'
  | 'CULTURE'
  | 'EVENTS'
  | 'PEOPLE';

export const OFFICIAL_CATEGORIES: OfficialCategory[] = [
  'FASHION',
  'LUXURY',
  'BUSINESS',
  'SOCIETY',
  'LIFESTYLE',
  'CULTURE',
  'EVENTS',
  'PEOPLE',
];

export const CMS_PAGE_TYPES: CmsPageType[] = [
  'CAPA',
  'APRESENTAÇÃO',
  'ÍNDICE',
  'EDITORIAL',
  'REPORTAGEM',
  'ENTREVISTA',
  'EDITORIAL_VISUAL',
  'ESPECIAL',
  'CONTRACAPA',
];

export const EDITION_STATUS_LABELS: Record<EditionStatus, string> = {
  DRAFT: 'Rascunho',
  IN_PRODUCTION: 'Em produção',
  APPROVED: 'Aprovada',
  PUBLISHED: 'Publicada',
  UNPUBLISHED: 'Fora do ar',
  ARCHIVED: 'Arquivada',
};

export const ARTICLE_STATUS_LABELS: Record<ArticleStatus, string> = {
  DRAFT: 'Rascunho',
  IN_REVIEW: 'Em revisão',
  APPROVED: 'Aprovada',
  PUBLISHED: 'Publicada',
  ARCHIVED: 'Arquivada',
};

export interface CoverConfig {
  imageUrl: string;
  issueNumber: string;
  dateLabel: string;
  headline: string;
  secondaryCallouts: string[];
  fontStyle: 'serif-classic' | 'serif-italic' | 'sans-refined';
  alignment: 'left' | 'center' | 'right';
  theme: 'photo-dark' | 'photo-ivory' | 'obsidian' | 'sand';
  showDisclaimer: boolean;
}

export interface CmsEdition {
  id: string;
  number: string;
  title: string;
  theme: string;
  dateLabel: string;
  year: number;
  season: string;
  description: string;
  editorNote: string;
  slug: string;
  coverImage: string;
  backCoverImage: string;
  order: number;
  status: EditionStatus;
  articleIds: string[];
  coverConfig?: CoverConfig;
  instagramCaption: string;
  hasMandatoryDisclaimer: boolean;
  isCurrent?: boolean;
  createdAt?: string;
  updatedAt?: string;
  publishedAt?: string;
  createdBy: string;
}

export interface CmsPage {
  id: string;
  pageNumber: number;
  type: CmsPageType;
  kicker: string;
  title: string;
  subtitle: string;
  byline: string;
  image: string;
  imageAlt: string;
  imageCaption: string;
  body: string[];
  quote: string;
  quoteAuthor: string;
  interviewQA: Array<{ question: string; answer: string }>;
  highlights: Array<{ label: string; value: string }>;
  colophon: Array<{ role: string; name: string }>;
  updatedAt?: string;
}

export interface CmsArticle {
  id: string;
  slug: string;
  title: string;
  titleEn: string;
  subtitle: string;
  excerpt: string;
  content: string;
  category: OfficialCategory;
  author: string;
  credits: ArticleCredit[];
  image: string;
  imageAlt: string;
  imageCaption: string;
  editionId: string;
  status: ArticleStatus;
  isSpecialFeature: boolean;
  dateLabel: string;
  readTime: string;
  originalSourceText: string;
  createdAt?: string;
  updatedAt?: string;
  publishedAt?: string;
  createdBy: string;
}

export interface ArticleRevision {
  id: string;
  title: string;
  titleEn: string;
  subtitle: string;
  content: string;
  note: string;
  editedBy: string;
  editedByEmail: string;
  createdAt?: string;
}

export interface CmsMediaItem {
  id: string;
  name: string;
  description: string;
  credit: string;
  url: string;
  alt: string;
  storagePath?: string;
  tags: string[];
  createdAt?: string;
  createdBy: string;
}

export interface CoverProposal {
  id: string;
  editionId: string;
  name: string;
  config: CoverConfig;
  approved: boolean;
  createdAt?: string;
  createdBy: string;
}

export type PublicationAction =
  | 'APPROVED'
  | 'PUBLISHED'
  | 'UNPUBLISHED'
  | 'RESTORED'
  | 'ARCHIVED';

export interface PublicationHistoryEntry {
  id: string;
  editionId: string;
  editionSlug: string;
  editionNumber: string;
  editionTitle: string;
  action: PublicationAction;
  performedBy: string;
  performedByEmail: string;
  note: string;
  createdAt?: string;
}

export interface DashboardMetrics {
  totalEditions: number;
  publishedEditions: number;
  inProductionEditions: number;
  totalArticles: number;
  inReviewArticles: number;
  upcomingPublications: number;
}
