import type { Pool } from "pg";
export declare const CATALOG_SCHEMA = "ng_catalog";
export declare const PACKAGE_VERSION = "0.2.0";
export declare function makeNovelSchemaName(novelId: string): string;
export declare function initializeCatalog(pool: Pool): Promise<void>;
export declare function migrateNovelSchema(pool: Pool, schemaName: string): Promise<void>;
export declare function seedDefaults(pool: Pool, schemaName: string, mainBranchId: string, assistantThreadId: string): Promise<void>;
