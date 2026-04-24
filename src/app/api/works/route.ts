import { NextRequest, NextResponse } from "next/server";
import { mockWorks } from "@/features/works/mockData";
import type {
  BookshelfListResponse,
  WorkListItem,
  WorkSortValue,
  WorkStatus,
} from "@/features/works/types";

const availableSorts: WorkSortValue[] = [
  "updatedAt-desc",
  "createdAt-desc",
  "title-asc",
  "wordCount-desc",
  "progress-desc",
];

function normalize(input: string): string {
  return input.trim().toLocaleLowerCase();
}

function sortWorks(works: WorkListItem[], sort: WorkSortValue): WorkListItem[] {
  const cloned = [...works];

  cloned.sort((a, b) => {
    switch (sort) {
      case "createdAt-desc":
        return b.createdAtTs - a.createdAtTs;
      case "title-asc":
        return a.title.localeCompare(b.title, "zh-Hans-CN");
      case "wordCount-desc":
        return b.wordCount - a.wordCount;
      case "progress-desc":
        return b.progress - a.progress;
      case "updatedAt-desc":
      default:
        return b.updatedAtTs - a.updatedAtTs;
    }
  });

  return cloned;
}

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);

  const query = normalize(searchParams.get("query") ?? "");
  const status = (searchParams.get("status") ?? "all") as "all" | WorkStatus;
  const sortParam = searchParams.get("sort") as WorkSortValue | null;
  const sort = availableSorts.includes(sortParam ?? "updatedAt-desc")
    ? (sortParam as WorkSortValue)
    : "updatedAt-desc";

  const page = Math.max(1, Number(searchParams.get("page") ?? "1") || 1);
  const pageSize = Math.min(
    24,
    Math.max(1, Number(searchParams.get("pageSize") ?? "6") || 6)
  );

  const filtered = mockWorks.filter((work) => {
    const matchesStatus = status === "all" || work.status === status;
    const matchesQuery =
      query.length === 0 ||
      normalize(work.title).includes(query) ||
      normalize(work.summary).includes(query) ||
      work.tags.some((tag) => normalize(tag).includes(query));

    return matchesStatus && matchesQuery;
  });

  const sorted = sortWorks(filtered, sort);
  const total = sorted.length;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const safePage = Math.min(page, totalPages);
  const start = (safePage - 1) * pageSize;
  const items = sorted.slice(start, start + pageSize);

  const response: BookshelfListResponse = {
    items,
    total,
    page: safePage,
    pageSize,
    availableSorts,
  };

  return NextResponse.json(response, {
    status: 200,
    headers: {
      "Cache-Control": "no-store",
    },
  });
}
