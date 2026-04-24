import { Pool } from "pg";
import { createNovelStorage, openNovel, initializeCatalog } from "../index.js";

export async function createTestNovel(connectionString = process.env.TEST_DATABASE_URL) {
  if (!connectionString) throw new Error("TEST_DATABASE_URL is required");
  const pool = new Pool({ connectionString });
  await initializeCatalog(pool);
  const created = await createNovelStorage(pool, { title: `Test Novel ${Date.now()}` });
  const novel = await openNovel(pool, { novelId: created.id });
  return { pool, created, novel };
}
