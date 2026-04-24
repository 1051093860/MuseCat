import "server-only";
import {
  createNovelStorage,
  initializeCatalog,
  listNovels,
  openNovel,
} from "@syousetu/narrative-graph";
import { pool } from "./db";

export async function ensureCatalog() {
  await initializeCatalog(pool);
}

export async function listNovelSummaries() {
  await ensureCatalog();
  return listNovels(pool);
}

export async function createNovel(input: {
  title: string;
  novelId?: string;
  metadata?: Record<string, unknown>;
}) {
  await ensureCatalog();
  return createNovelStorage(pool, {
    novelId: input.novelId,
    title: input.title,
    metadata: input.metadata,
  });
}

export async function getNovelStore(input: {
  novelId: string;
  branch?: string;
}) {
  await ensureCatalog();
  return openNovel(pool, {
    novelId: input.novelId,
    branch: input.branch ?? "main",
  });
}
