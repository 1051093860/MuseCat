import type { EdgeKind, Id, NodeKind, NodeStatus, Point, Severity } from "./common";

export type GraphNode = {
  id: Id;
  kind: NodeKind;
  title: string;
  shortTitle?: string;
  subtitle?: string;
  summary?: string;
  importance: number;
  status: NodeStatus;
  tags: string[];
  x: number;
  y: number;
  props?: Record<string, unknown>;
};

export type GraphEdge = {
  id: Id;
  source: Id;
  target: Id;
  kind: EdgeKind;
  label?: string;
  status?: "active" | "historical" | "hypothetical" | "deprecated" | "contradicted";
  strength?: number;
  visibility?: "graph" | "inspector" | "hidden" | "retrieval_only";
};

export type GraphIssueMarker = {
  id: Id;
  title: string;
  severity: Severity;
  nodeIds: Id[];
  edgeIds: Id[];
};

export type GraphSnapshot = {
  nodes: GraphNode[];
  edges: GraphEdge[];
  issues: GraphIssueMarker[];
};

export type GraphSearchResult = {
  id: Id;
  nodeId: Id;
  score: number;
  reason: string;
};

export type DragPosition = Point & { id: Id };
