import type { Id, Severity } from "./common";

export type ReviewIssue = {
  id: Id;
  title: string;
  type: "conflict" | "missing_link" | "timeline" | "logic" | "setting_drift" | "reference";
  severity: Severity;
  status: "new" | "reviewing" | "fixed" | "intentional" | "ignored" | "deferred";
  summary: string;
  involvedNodeIds: Id[];
  involvedEdgeIds: Id[];
};

export type ImpactStep = {
  id: Id;
  issueId: Id;
  title: string;
  severity: Severity;
  description: string;
};

export type FixProposal = {
  id: Id;
  issueId: Id;
  title: string;
  summary: string;
  confidence: number;
  risk: Severity;
  preview: Array<{ target: string; field: string; before: string; after: string }>;
};

export type ReviewSnapshot = {
  issues: ReviewIssue[];
  impacts: ImpactStep[];
  proposals: FixProposal[];
};
