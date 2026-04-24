import type { Pool, PoolClient, QueryResult, QueryResultRow } from "pg";

export type Db = Pool | PoolClient;

export function quoteIdent(id: string): string {
  if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(id)) {
    throw new Error(`Unsafe SQL identifier: ${id}`);
  }
  return `"${id}"`;
}

export function table(schema: string, name: string): string {
  return `${quoteIdent(schema)}.${quoteIdent(name)}`;
}

export async function q<T extends QueryResultRow = QueryResultRow>(db: Db, text: string, values?: unknown[]): Promise<QueryResult<T>> {
  return db.query<T>(text, values ?? []);
}

export async function withTransaction<T>(pool: Pool, fn: (client: PoolClient) => Promise<T>): Promise<T> {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const result = await fn(client);
    await client.query("COMMIT");
    return result;
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  } finally {
    client.release();
  }
}

export function vectorLiteral(vector: number[]): string {
  if (!Array.isArray(vector) || vector.length === 0) throw new Error("Embedding vector must be a non-empty array");
  for (const n of vector) {
    if (!Number.isFinite(n)) throw new Error("Embedding vector contains non-finite number");
  }
  return `[${vector.join(",")}]`;
}

export function embeddingTableName(dimensions: number): string {
  if (![768, 1024, 1536, 3072].includes(dimensions)) {
    throw new Error(`Unsupported embedding dimensions: ${dimensions}`);
  }
  return `rag_embedding_${dimensions}`;
}
