export interface Article {
  slug: "reliable-scheduling-uis" | "async-csv-imports";
  title: string;
  breadcrumb: string;
  description: string;
  publishedAt: string | null;
  readingMinutes: number;
  topics: string[];
  socialPreview: {
    headline: string;
    example: string;
    result: string;
    topics: string;
  };
}

export const articles: Article[] = [
  {
    slug: "async-csv-imports",
    title: "A CSV upload is not a successful import",
    breadcrumb: "Asynchronous imports",
    description: "What changes when an import moves beyond the browser request: draft validation, server-owned status, polling, and partial failure recovery.",
    publishedAt: "2026-12-28T00:00:00+05:30",
    readingMinutes: 4,
    topics: ["React", "TypeScript", "Asynchronous workflows", "Frontend architecture"],
    socialPreview: {
      headline: "A CSV upload is not a successful import.",
      example: "Accepted → Queued → Processing",
      result: "Final result: 117 accepted · 3 rejected (example)",
      topics: "Async workflows · State · Recovery",
    },
  },
  {
    slug: "reliable-scheduling-uis",
    title: "Why building a reliable calendar UI is harder than it looks",
    breadcrumb: "Scheduling UIs",
    description: "A practical look at date-only events, the boundary around a calendar library, and keeping schedule data responsive without going stale.",
    publishedAt: "2026-10-23T00:00:00+05:30",
    readingMinutes: 4,
    topics: ["React", "TypeScript", "Scheduling", "Frontend architecture"],
    socialPreview: {
      headline: "A calendar can render perfectly and still show the wrong day.",
      example: 'new Date("2026-10-23");',
      result: "// Los Angeles → October 22",
      topics: "Dates · Timezones · UI correctness",
    },
  },
];

export function getArticle(slug: string) {
  return articles.find((article) => article.slug === slug);
}

export function getPublishedArticles() {
  return articles
    .filter((article): article is Article & { publishedAt: string } => article.publishedAt !== null)
    .sort((a, b) => Date.parse(b.publishedAt) - Date.parse(a.publishedAt));
}
