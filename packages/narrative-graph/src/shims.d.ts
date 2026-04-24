declare module "pg" {
  export class Pool {
    constructor(config?: any);
    query<T = any>(text: string, values?: any[]): Promise<{ rows: T[]; rowCount?: number }>;
    connect(): Promise<PoolClient>;
    end(): Promise<void>;
  }
  export class PoolClient {
    query<T = any>(text: string, values?: any[]): Promise<{ rows: T[]; rowCount?: number }>;
    release(): void;
  }
  export type QueryResultRow = any;
  export type QueryResult<T = any> = { rows: T[]; rowCount?: number };
}
declare module "node:crypto" { export function randomUUID(): string; export function createHash(algorithm: string): { update(input: string): any; digest(enc: string): string }; }
declare module "node:test" { const test: any; export default test; }
declare module "node:assert/strict" { const assert: any; export default assert; }
declare const process: { env: Record<string, string | undefined> };
