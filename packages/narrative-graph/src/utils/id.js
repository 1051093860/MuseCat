import { randomUUID, createHash } from "node:crypto";
export function uuid() {
    return randomUUID();
}
export function sha256(input) {
    return createHash("sha256").update(input).digest("hex");
}
export function jsonHash(input) {
    return sha256(JSON.stringify(input));
}
