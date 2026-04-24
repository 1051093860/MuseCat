import { randomUUID, createHash } from "node:crypto";

export function uuid(): string {
  return randomUUID();
}

export function sha256(input: string): string {
  return createHash("sha256").update(input).digest("hex");
}

export function jsonHash(input: unknown): string {
  return sha256(JSON.stringify(input));
}
