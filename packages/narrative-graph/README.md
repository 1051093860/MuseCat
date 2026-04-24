# @syousetu/narrative-graph

Long-form / interactive novel authoring data kernel.

This package is **server-only**. It provides PostgreSQL schema management, story graph APIs, chapter outline APIs, assistant history, proposal/change-set workflow, play-turn audit logs, and RAG storage/search interfaces.

## Confirmed design decisions

- Package name: `@syousetu/narrative-graph`
- Storage: one PostgreSQL schema per novel
- Writes: proposal-first; applied writes create `ChangeSet + Revision + GraphPatch`
- Unattended mode: can generate plan/preview, but still requires confirmation before applying
- Markdown references: `@[Label](node:uuid)`, with indexed references for refactor/search
- RAG embeddings: dimension-split tables, first version creates `rag_embedding_1024` and `rag_embedding_1536`
- Next.js: call this package from Server Actions or Route Handlers

## Minimal usage

```ts
import { Pool } from "pg";
import { initializeCatalog, createNovelStorage, openNovel } from "@syousetu/narrative-graph";

const pool = new Pool({ connectionString: process.env.DATABASE_URL });
await initializeCatalog(pool);
const created = await createNovelStorage(pool, { title: "雨夜钟楼" });
const novel = await openNovel(pool, { novelId: created.id });

const noah = await novel.graph.createCharacter({ name: "诺亚" });
const tower = await novel.graph.createLocation({ name: "钟楼旧房间" });
await novel.graph.edges.create({ sourceNodeId: noah.id, edgeType: "located_in", targetNodeId: tower.id });
```

## Tests

Set `TEST_DATABASE_URL` and run:

```bash
pnpm build
pnpm test:db
```
