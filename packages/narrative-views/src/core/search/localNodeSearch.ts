import { pinyin } from "pinyin-pro";
import type { GraphNode, GraphSearchResult, GraphSnapshot, Id } from "../types";

type SearchField = "title" | "shortTitle" | "subtitle" | "tags" | "summary" | "props" | "pinyin" | "initials" | "id";

type NodeSearchIndexEntry = {
  node: GraphNode;
  title: string;
  titleCompact: string;
  shortTitle: string;
  subtitle: string;
  tags: string;
  summary: string;
  props: string;
  idText: string;
  allText: string;
  allCompact: string;
  pinyinWords: string;
  pinyinCompact: string;
  pinyinInitials: string;
};

type TermMatch = {
  rawScore: number;
  field: SearchField;
  reason: string;
};

type InternalHit = GraphSearchResult & {
  rawScore: number;
  matchedFields: SearchField[];
};

export type LocalNodeSearchOptions = {
  limit?: number;
  includeProps?: boolean;
};

const MAX_PROP_TEXT_LENGTH = 1400;

export function searchGraphNodes(graph: GraphSnapshot, query: string, options: LocalNodeSearchOptions = {}): GraphSearchResult[] {
  return searchNodes(graph.nodes, query, options);
}

export function searchNodes(nodes: GraphNode[], query: string, options: LocalNodeSearchOptions = {}): GraphSearchResult[] {
  const terms = parseQuery(query);
  if (terms.length === 0) return [];

  const limit = options.limit ?? 24;
  const entries = buildNodeSearchIndex(nodes, options);
  const hits: InternalHit[] = [];

  for (const entry of entries) {
    const matches: TermMatch[] = [];
    for (const term of terms) {
      const match = matchTerm(entry, term);
      if (!match) {
        matches.length = 0;
        break;
      }
      matches.push(match);
    }

    if (!matches.length) continue;

    const exactWholeQueryBonus = scoreWholeQuery(entry, query);
    const importanceBonus = Math.min(12, entry.node.importance * 1.8);
    const statusBonus = entry.node.status === "confirmed" ? 4 : entry.node.status === "review" ? 2 : 0;
    const rawScore = matches.reduce((sum, match) => sum + match.rawScore, 0) + exactWholeQueryBonus + importanceBonus + statusBonus;
    const matchedFields = Array.from(new Set(matches.map((match) => match.field)));
    const reason = formatReason(matches, matchedFields);

    hits.push({
      id: `local_search:${entry.node.id}:${terms.join("_")}`,
      nodeId: entry.node.id,
      score: 0,
      reason,
      rawScore,
      matchedFields
    });
  }

  hits.sort((a, b) => b.rawScore - a.rawScore || a.nodeId.localeCompare(b.nodeId));
  const topRaw = Math.max(1, hits[0]?.rawScore ?? 1);
  return hits.slice(0, limit).map((hit, index) => ({
    id: hit.id,
    nodeId: hit.nodeId,
    score: Number(Math.max(0.35, Math.min(0.99, 0.99 - index * 0.015, 0.38 + (hit.rawScore / topRaw) * 0.61)).toFixed(2)),
    reason: hit.reason
  }));
}

export function buildNodeSearchIndex(nodes: GraphNode[], options: LocalNodeSearchOptions = {}): NodeSearchIndexEntry[] {
  return nodes.map((node) => {
    const titleSource = [node.title, node.shortTitle, node.subtitle].filter(Boolean).join(" ");
    const pinyinSource = [node.title, node.shortTitle, node.subtitle, node.tags.join(" ")].filter(Boolean).join(" ");
    const pinyinWords = toPinyinWords(pinyinSource);
    const props = options.includeProps === false ? "" : normalizeText(flattenProps(node.props));
    const title = normalizeText(node.title);
    const shortTitle = normalizeText(node.shortTitle ?? "");
    const subtitle = normalizeText(node.subtitle ?? "");
    const tags = normalizeText(node.tags.join(" "));
    const summary = normalizeText(node.summary ?? "");
    const idText = normalizeText(node.id);
    const allText = normalizeText([titleSource, node.summary, node.kind, node.status, node.tags.join(" "), props, node.id].filter(Boolean).join(" "));

    return {
      node,
      title,
      titleCompact: compact(title),
      shortTitle,
      subtitle,
      tags,
      summary,
      props,
      idText,
      allText,
      allCompact: compact(allText),
      pinyinWords,
      pinyinCompact: compact(pinyinWords),
      pinyinInitials: pinyinWords.split(" ").filter(Boolean).map((word) => word[0] ?? "").join("")
    };
  });
}

function parseQuery(query: string): string[] {
  const normalized = normalizeText(query);
  if (!normalized) return [];
  return normalized
    .split(/\s+/g)
    .map((part) => part.trim())
    .filter(Boolean)
    .slice(0, 8);
}

function matchTerm(entry: NodeSearchIndexEntry, term: string): TermMatch | null {
  const t = normalizeText(term);
  const tc = compact(t);
  if (!t || !tc) return null;

  const checks: Array<TermMatch | null> = [
    matchTextField(entry.title, tc, "title", 120, "名称"),
    matchTextField(entry.titleCompact, tc, "title", 116, "名称"),
    matchTextField(entry.shortTitle, tc, "shortTitle", 102, "简称"),
    matchTextField(entry.subtitle, tc, "subtitle", 82, "副标题"),
    matchTextField(entry.tags, tc, "tags", 78, "标签"),
    matchPinyinField(entry.pinyinInitials, tc, "initials", 84, "拼音首字母"),
    matchPinyinField(entry.pinyinCompact, tc, "pinyin", 80, "拼音"),
    matchPinyinField(entry.pinyinWords, tc, "pinyin", 72, "拼音"),
    matchTextField(entry.summary, tc, "summary", 52, "摘要"),
    matchTextField(entry.props, tc, "props", 46, "结构字段"),
    matchTextField(entry.idText, tc, "id", 38, "ID"),
    subsequenceMatch(entry.pinyinInitials, tc) ? { rawScore: 48, field: "initials", reason: `拼音首字母模糊命中「${term}」` } : null,
    subsequenceMatch(entry.allCompact, tc) ? { rawScore: 30, field: "props", reason: `关键词片段命中「${term}」` } : null
  ];

  return checks.filter(Boolean).sort((a, b) => (b?.rawScore ?? 0) - (a?.rawScore ?? 0))[0] ?? null;
}

function matchTextField(value: string, termCompact: string, field: SearchField, baseScore: number, label: string): TermMatch | null {
  if (!value) return null;
  const valueCompact = compact(value);
  if (valueCompact === termCompact) return { rawScore: baseScore + 28, field, reason: `${label}精确命中「${termCompact}」` };
  if (valueCompact.startsWith(termCompact)) return { rawScore: baseScore + 18, field, reason: `${label}前缀命中「${termCompact}」` };
  if (valueCompact.includes(termCompact)) return { rawScore: baseScore, field, reason: `${label}包含「${termCompact}」` };
  return null;
}

function matchPinyinField(value: string, termCompact: string, field: SearchField, baseScore: number, label: string): TermMatch | null {
  if (!value || !isLikelyLatin(termCompact)) return null;
  const valueCompact = compact(value);
  if (valueCompact === termCompact) return { rawScore: baseScore + 28, field, reason: `${label}精确命中 ${termCompact}` };
  if (valueCompact.startsWith(termCompact)) return { rawScore: baseScore + 18, field, reason: `${label}前缀命中 ${termCompact}` };
  if (valueCompact.includes(termCompact)) return { rawScore: baseScore, field, reason: `${label}包含 ${termCompact}` };
  return null;
}

function scoreWholeQuery(entry: NodeSearchIndexEntry, query: string): number {
  const q = compact(normalizeText(query));
  if (!q) return 0;
  if (entry.titleCompact === q) return 70;
  if (entry.titleCompact.startsWith(q)) return 48;
  if (entry.pinyinInitials === q) return 42;
  if (entry.pinyinCompact.startsWith(q)) return 38;
  if (entry.allCompact.includes(q)) return 24;
  return 0;
}

function formatReason(matches: TermMatch[], fields: SearchField[]): string {
  const fieldLabel: Record<SearchField, string> = {
    title: "名称",
    shortTitle: "简称",
    subtitle: "副标题",
    tags: "标签",
    summary: "摘要",
    props: "字段",
    pinyin: "拼音",
    initials: "首字母",
    id: "ID"
  };
  const labels = fields.map((field) => fieldLabel[field]).filter(Boolean).slice(0, 3).join(" / ");
  const top = matches.sort((a, b) => b.rawScore - a.rawScore)[0];
  if (matches.length === 1) return top.reason;
  return `${labels} 多关键词命中 · ${top.reason}`;
}

function normalizeText(value: unknown): string {
  return String(value ?? "")
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[\u3000\t\r\n]+/g, " ")
    .replace(/[·•・_\-—–,，.。:：;；'"“”‘’\[\]{}（）()【】<>《》!?！？/\\|+*=#@$%^&~`]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function compact(value: string): string {
  return normalizeText(value).replace(/\s+/g, "");
}

function isLikelyLatin(value: string): boolean {
  return /^[a-z0-9]+$/i.test(value);
}

function subsequenceMatch(value: string, term: string): boolean {
  if (!value || !term || term.length < 2) return false;
  let cursor = 0;
  for (const ch of value) {
    if (ch === term[cursor]) cursor += 1;
    if (cursor >= term.length) return true;
  }
  return false;
}

function toPinyinWords(value: string): string {
  try {
    const output = pinyin(value, { toneType: "none", type: "array" }) as unknown as string[];
    return output.map((part) => normalizeText(part)).filter(Boolean).join(" ");
  } catch {
    return "";
  }
}

function flattenProps(value: unknown, depth = 0): string {
  if (value === null || value === undefined || depth > 3) return "";
  if (typeof value === "string" || typeof value === "number" || typeof value === "boolean") return String(value);
  if (Array.isArray(value)) return value.slice(0, 30).map((item) => flattenProps(item, depth + 1)).join(" ").slice(0, MAX_PROP_TEXT_LENGTH);
  if (typeof value === "object") {
    return Object.entries(value as Record<string, unknown>)
      .slice(0, 60)
      .map(([key, item]) => `${key} ${flattenProps(item, depth + 1)}`)
      .join(" ")
      .slice(0, MAX_PROP_TEXT_LENGTH);
  }
  return "";
}
