export const AUTHOR_PAGE_TITLES: Array<{
  matcher: RegExp;
  title: string;
}> = [
  { matcher: /^\/bookshelf$/, title: "我的书架" },
  { matcher: /^\/works\/[^/]+$/, title: "小说 Studio" },
  { matcher: /^\/works\/[^/]+\/story-outline$/, title: "故事提纲" },
  { matcher: /^\/works\/[^/]+\/chapter-outlines$/, title: "章节提纲" },
  { matcher: /^\/works\/[^/]+\/chapter-outlines\/[^/]+$/, title: "提纲详情" },
  { matcher: /^\/works\/[^/]+\/drafting\/[^/]+$/, title: "正文写作" },
  { matcher: /^\/works\/[^/]+\/review$/, title: "审阅与整合" },
  { matcher: /^\/works\/[^/]+\/publish$/, title: "发布设置" },
];

export function getAuthorPageTitle(pathname: string): string {
  const hit = AUTHOR_PAGE_TITLES.find((item) => item.matcher.test(pathname));
  return hit?.title ?? "小说 Studio";
}