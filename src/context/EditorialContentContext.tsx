import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { isFirebaseConfigured } from '../lib/firebase';
import {
  listEditionPages,
  listPublishedArticles,
  listPublishedEditions,
  mapCmsArticleToPublicArticle,
  mapCmsEditionToMagazineIssue,
} from '../lib/cmsService';
import {
  ARTICLES as DEMO_ARTICLES,
  CURRENT_ISSUE as DEMO_CURRENT_ISSUE,
  MAGAZINE_ISSUES as DEMO_ISSUES,
} from '../data/editorialData';
import type {
  Article,
  MagazineIssue,
  SectionCategory,
} from '../types/editorial';

interface EditorialContentContextValue {
  articles: Article[];
  issues: MagazineIssue[];
  currentIssue: MagazineIssue;
  isUsingFallback: boolean;
  loading: boolean;
  getArticleBySlug: (slug: string) => Article | undefined;
  getArticlesByCategory: (category: SectionCategory) => Article[];
  getRelatedArticles: (article: Article, limit?: number) => Article[];
  getIssueBySlug: (slug: string) => MagazineIssue | undefined;
}

const EditorialContentContext =
  createContext<EditorialContentContextValue | null>(null);

export function EditorialContentProvider({ children }: { children: ReactNode }) {
  const [liveArticles, setLiveArticles] = useState<Article[] | null>(null);
  const [liveIssues, setLiveIssues] = useState<MagazineIssue[] | null>(null);
  const [loading, setLoading] = useState(isFirebaseConfigured);

  useEffect(() => {
    if (!isFirebaseConfigured) {
      setLoading(false);
      return;
    }

    let active = true;
    async function loadPublishedContent() {
      try {
        const [publishedEditions, publishedArticles] = await Promise.all([
          listPublishedEditions(),
          listPublishedArticles(),
        ]);

        if (!active) return;

        const slugMap: Record<string, string> = {};
        publishedEditions.forEach((ed) => {
          slugMap[ed.id] = ed.slug;
        });

        if (publishedEditions.length > 0) {
          const issuesWithPages = await Promise.all(
            publishedEditions.map(async (ed) => {
              try {
                const pages = await listEditionPages(ed.id);
                return mapCmsEditionToMagazineIssue(ed, pages);
              } catch {
                return mapCmsEditionToMagazineIssue(ed, []);
              }
            })
          );
          if (active) setLiveIssues(issuesWithPages);
        }

        if (publishedArticles.length > 0) {
          const mappedArticles = publishedArticles.map((art) =>
            mapCmsArticleToPublicArticle(art, slugMap)
          );
          if (active) setLiveArticles(mappedArticles);
        }
      } catch {
        // Gracefully preserve demo fallback whenever Firestore is empty or rules are pending
      } finally {
        if (active) setLoading(false);
      }
    }

    void loadPublishedContent();
    return () => {
      active = false;
    };
  }, []);

  const value = useMemo<EditorialContentContextValue>(() => {
    const articles =
      liveArticles && liveArticles.length > 0 ? liveArticles : DEMO_ARTICLES;
    const issues =
      liveIssues && liveIssues.length > 0 ? liveIssues : DEMO_ISSUES;
    const currentIssue =
      issues.find((i) => i.isCurrent && i.published) ??
      issues.find((i) => i.published) ??
      DEMO_CURRENT_ISSUE;

    const isUsingFallback =
      !(liveArticles && liveArticles.length > 0) &&
      !(liveIssues && liveIssues.length > 0);

    return {
      articles,
      issues,
      currentIssue,
      isUsingFallback,
      loading,
      getArticleBySlug: (slug: string) =>
        articles.find((item) => item.slug === slug),
      getArticlesByCategory: (category: SectionCategory) =>
        articles.filter((item) => item.category === category),
      getRelatedArticles: (article: Article, limit = 3) => {
        const same = articles.filter(
          (i) => i.category === article.category && i.slug !== article.slug
        );
        const others = articles.filter(
          (i) => i.category !== article.category && i.slug !== article.slug
        );
        return [...same, ...others].slice(0, limit);
      },
      getIssueBySlug: (slug: string) =>
        issues.find((item) => item.slug === slug),
    };
  }, [liveArticles, liveIssues, loading]);

  return (
    <EditorialContentContext.Provider value={value}>
      {children}
    </EditorialContentContext.Provider>
  );
}

export function useEditorialContent(): EditorialContentContextValue {
  const ctx = useContext(EditorialContentContext);
  if (!ctx) {
    throw new Error(
      'useEditorialContent must be used inside EditorialContentProvider'
    );
  }
  return ctx;
}
