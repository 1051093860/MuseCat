import { sha256 } from "./id.js";

export type ParsedReference = {
  refKind: string;
  refId: string;
  label: string;
  syntax: string;
  occurrenceIndex: number;
  contextExcerpt: string;
};

const REF_RE = /@\[([^\]]+)\]\((node|outline|source_chunk|asset):([0-9a-fA-F-]{36})\)/g;

export function markdownToPlainText(markdown: string): string {
  return markdown
    .replace(REF_RE, "$1")
    .replace(/[`*_>#-]/g, "")
    .replace(/\[(.*?)\]\((.*?)\)/g, "$1")
    .trim();
}

export function contentHash(markdown: string): string {
  return sha256(markdown);
}

export function parseMarkdownReferences(markdown: string): ParsedReference[] {
  const refs: ParsedReference[] = [];
  let match: RegExpExecArray | null;
  let i = 0;
  while ((match = REF_RE.exec(markdown))) {
    const syntax = match[0] ?? "";
    const label = match[1] ?? "";
    const refKind = match[2] ?? "";
    const refId = match[3] ?? "";
    const start = Math.max(0, match.index - 48);
    const end = Math.min(markdown.length, match.index + syntax.length + 48);
    refs.push({
      refKind,
      refId,
      label,
      syntax,
      occurrenceIndex: i++,
      contextExcerpt: markdown.slice(start, end),
    });
  }
  return refs;
}
