import type { AgentToolDescriptor } from "../types.js";

/**
 * Tool contract catalog used by the agent layer.
 *
 * These descriptors define high-level tools that the app service can implement by calling
 * @syousetu/narrative-graph APIs. The descriptors do not include handlers.
 */
export const DEFAULT_TOOL_DESCRIPTORS: AgentToolDescriptor[] = [
  {
    name: "story_graph.preview",
    description: "Return a dimension-filtered graph preview with nodes and effective edges.",
    inputSchema: { type: "object" },
    outputSchema: { type: "object" },
    riskLevel: "low",
  },
  {
    name: "story_graph.create_proposal",
    description: "Create a ChangeProposal for story graph modifications. Does not apply changes.",
    inputSchema: { type: "object" },
    outputSchema: { type: "object" },
    riskLevel: "medium",
  },
  {
    name: "story_graph.apply_proposal",
    description: "Apply a previously accepted proposal as ChangeSet and Revision.",
    inputSchema: { type: "object" },
    outputSchema: { type: "object" },
    riskLevel: "high",
  },
  {
    name: "outline.create_proposal",
    description: "Create a ChangeProposal for chapter or scene outline changes.",
    inputSchema: { type: "object" },
    outputSchema: { type: "object" },
    riskLevel: "medium",
  },
  {
    name: "rag.hybrid_recall",
    description: "Run hybrid structural/vector recall and log RAG query results.",
    inputSchema: { type: "object" },
    outputSchema: { type: "object" },
    riskLevel: "low",
  },
  {
    name: "review.run_impact_analysis",
    description: "Run impact analysis for a ChangeSet.",
    inputSchema: { type: "object" },
    outputSchema: { type: "object" },
    riskLevel: "low",
  },
  {
    name: "ui.highlight",
    description: "Ask UI service to highlight UI elements or story graph nodes.",
    inputSchema: { type: "object" },
    outputSchema: { type: "object" },
    riskLevel: "low",
  },
];
