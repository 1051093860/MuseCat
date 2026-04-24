"use server";

import { createNovel, listNovelSummaries } from "@/server/narrative/novelStore";

export async function listNovelsAction() {
  return listNovelSummaries();
}

export async function createNovelAction(input: {
  title: string;
  metadata?: Record<string, unknown>;
}) {
  return createNovel({
    title: input.title,
    metadata: input.metadata,
  });
}
