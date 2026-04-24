"use server";

import { getNovelStore } from "@/server/narrative/novelStore";

function fakeEmbedding(dimensions: number, seed = 1): number[] {
  return Array.from({ length: dimensions }, (_, i) => Number(Math.sin((i + 1) * seed).toFixed(6)));
}

export async function upsertTestRagItemAction(input: {
  novelId: string;
  branch?: string;
  collectionKey?: string;
  targetKind?: string;
  targetId: string;
  content: string;
}) {
  const novel = await getNovelStore({ novelId: input.novelId, branch: input.branch });
  const item = await novel.rag.upsertItem({
    collectionKey: input.collectionKey ?? "world_knowledge",
    targetKind: input.targetKind ?? "manual_note",
    targetId: input.targetId,
    content: input.content,
  });

  await novel.rag.upsertEmbedding({
    ragItemId: item.id,
    modelKey: "fake-embedding-1024",
    dimensions: 1024,
    embedding: fakeEmbedding(1024),
    contentHash: item.contentHash,
  });

  return item;
}
