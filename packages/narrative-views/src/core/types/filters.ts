import type { Id, NodeKind, VisibilityLevel } from "./common";

export type TypeFilterState = {
  nodeKinds: NodeKind[];
  relationshipKinds: string[];
  showDraft: boolean;
  showCandidates: boolean;
  showReview: boolean;
  /** Story graph focus depth. When a node is selected, only this depth of neighbours is expanded. */
  neighborDepth: 1 | 2 | 3;
};

export type SearchFilterState = {
  query: string;
  mode: "keyword" | "semantic" | "hybrid";
  resultNodeIds: Id[];
  scoreByNodeId: Record<Id, number>;
};

export type DimensionFilter = {
  timeline: string;
  space: string;
  eventPhase: string;
  includeHistorical: boolean;
};

export type LayerFilterState = {
  showIssues: boolean;
  showCandidates: boolean;
  showProvenance: boolean;
  activeMapLayerIds: Id[];
};

export type FilterVisibilityMap = {
  nodes: Record<Id, VisibilityLevel>;
  edges: Record<Id, VisibilityLevel>;
};
