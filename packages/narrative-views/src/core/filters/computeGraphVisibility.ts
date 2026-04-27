import type { FilterVisibilityMap, GraphSnapshot, SearchFilterState, TypeFilterState } from "../types";

export function computeGraphVisibility(graph: GraphSnapshot, typeFilter: TypeFilterState, search: SearchFilterState): FilterVisibilityMap {
  const selectedKinds = new Set(typeFilter.nodeKinds);
  const resultIds = new Set(search.resultNodeIds);
  const hasKindFilter = selectedKinds.size > 0;
  const hasSearch = search.query.trim().length > 0;
  const nodes: Record<string, "primary" | "context" | "dimmed" | "hidden"> = {};
  const edges: Record<string, "primary" | "context" | "dimmed" | "hidden"> = {};

  const contextIds = new Set<string>();
  if (hasSearch) {
    for (const e of graph.edges) if (resultIds.has(e.source) || resultIds.has(e.target)) { contextIds.add(e.source); contextIds.add(e.target); }
  }

  for (const n of graph.nodes) {
    const kindOk = !hasKindFilter || selectedKinds.has(n.kind);
    const searchOk = !hasSearch || resultIds.has(n.id);
    if (hasSearch && resultIds.has(n.id)) nodes[n.id] = "primary";
    else if (hasSearch && contextIds.has(n.id)) nodes[n.id] = "context";
    else if (hasKindFilter && kindOk) nodes[n.id] = "primary";
    else if (hasKindFilter || hasSearch) nodes[n.id] = "dimmed";
    else nodes[n.id] = "primary";
    if (!typeFilter.showDraft && n.status === "draft") nodes[n.id] = "hidden";
    if (!typeFilter.showCandidates && n.status === "candidate") nodes[n.id] = "hidden";
    if (!typeFilter.showReview && n.status === "review") nodes[n.id] = "hidden";
  }

  for (const e of graph.edges) {
    const s = nodes[e.source], t = nodes[e.target];
    if (s === "hidden" || t === "hidden") edges[e.id] = "hidden";
    else if (s === "primary" && t === "primary") edges[e.id] = "primary";
    else if (s === "primary" || t === "primary" || s === "context" || t === "context") edges[e.id] = "context";
    else edges[e.id] = "dimmed";
  }
  return { nodes, edges };
}
