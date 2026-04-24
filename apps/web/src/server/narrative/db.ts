import "server-only";
import { Pool } from "pg";

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error("DATABASE_URL is required. Copy .env.example to .env.local and set DATABASE_URL.");
}

const globalForPg = globalThis as unknown as { __musecatPgPool?: Pool };

export const pool =
  globalForPg.__musecatPgPool ??
  new Pool({
    connectionString,
  });

if (process.env.NODE_ENV !== "production") {
  globalForPg.__musecatPgPool = pool;
}
