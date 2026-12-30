export const MANDATORY_DISCLAIMER =
  'REVISTA DIGITAL FICTÍCIA — PROJETO DE ENTRETENIMENTO E RPG.';

export const BRAND_SIGNATURE = 'MONARCH — THE WORLD, REDEFINED.';

export type SectionCategory =
  | 'fashion'
  | 'luxury'
  | 'business'
  | 'society'
  | 'lifestyle'
  | 'culture'
  | 'events'
  | 'people';

export interface NavItem {
  label: string;
  path: string;
  category?: SectionCategory;
}

export interface ArticleCredit {
  role: string;
  name: string;
}

export interface Article {
  slug: string;
  title: string;
  subtitle: string;
  category: SectionCategory;
  categoryLabel: string;
  author: string;
  date: string;
  readTime: string;
  image: string;
  imageAlt: string;
  imageCaption: string;
  featured?: boolean;
  isSpecialFeature?: boolean;
  excerpt: string;
  paragraphs: string[];
  pullQuote?: {
    text: string;
    attribution: string;
  };
  credits: ArticleCredit[];
  issueSlug: string;
}

export interface MagazineTocItem {
  pageNumber: number; // 1-indexed (1..10)
  section: string;
  title: string;
  subtitle: string;
}

export interface MagazinePage {
  pageNumber: number; // 1-indexed
  type:
    | 'cover'
    | 'letter'
    | 'toc'
    | 'editorial'
    | 'report'
    | 'interview'
    | 'visual'
    | 'special'
    | 'backcover';
  kicker?: string;
  title: string;
  subtitle?: string;
  byline?: string;
  image?: string;
  imageAlt?: string;
  imageCaption?: string;
  body?: string[];
  quote?: string;
  quoteAuthor?: string;
  interviewQA?: Array<{ question: string; answer: string }>;
  highlights?: Array<{ label: string; value: string }>;
  tocItems?: MagazineTocItem[];
  colophon?: Array<{ role: string; name: string }>;
}

export interface MagazineIssue {
  slug: string;
  number: string;
  title: string;
  subtitle: string;
  season: string;
  year: number;
  published: boolean;
  isCurrent?: boolean;
  coverImage?: string;
  coverAlt?: string;
  coverTheme?: 'photo' | 'obsidian' | 'sand' | 'ivory';
  description: string;
  editorNote: string;
  pageCount: number;
  instagramCaption: string;
  pages: MagazinePage[];
  toc: MagazineTocItem[];
}
