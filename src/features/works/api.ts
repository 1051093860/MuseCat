import type {
  BookshelfListResponse,
  BookshelfQueryState,
} from "@/features/works/types";

function toSearchParams(query: BookshelfQueryState): URLSearchParams {
  const params = new URLSearchParams();
  params.set("query", query.query);
  params.set("status", query.status);
  params.set("sort", query.sort);
  params.set("page", String(query.page));
  params.set("pageSize", String(query.pageSize));
  return params;
}

export async function fetchBookshelfWorks(
  query: BookshelfQueryState,
  signal?: AbortSignal
): Promise<BookshelfListResponse> {
  const response = await fetch(`/api/works?${toSearchParams(query).toString()}`, {
    method: "GET",
    signal,
    cache: "no-store",
  });

  if (!response.ok) {
    throw new Error(`Bookshelf request failed with status ${response.status}`);
  }

  return (await response.json()) as BookshelfListResponse;
}
