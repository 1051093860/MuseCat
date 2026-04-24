import type { Pool, PoolClient, QueryResult, QueryResultRow } from "pg";
export type Db = Pool | PoolClient;
export declare function quoteIdent(id: string): string;
export declare function table(schema: string, name: string): string;
export declare function q<T extends QueryResultRow = QueryResultRow>(db: Db, text: string, values?: unknown[]): Promise<QueryResult<T>>;
export declare function withTransaction<T>(pool: Pool, fn: (client: PoolClient) => Promise<T>): Promise<T>;
export declare function vectorLiteral(vector: number[]): string;
export declare function embeddingTableName(dimensions: number): string;
