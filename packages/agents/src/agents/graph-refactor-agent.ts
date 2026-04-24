import { StubAgent } from "./base.js";
import type { AgentDefinition, GraphRefactorInput, GraphRefactorOutput } from "../types.js";

/**
 * IDE-refactoring-like agent for story graph operations.
 *
 * It should maintain consistency when performing advanced graph edits:
 * merge, split, delete, rename, edge repair, text reference rewrite.
 * It should normally return ChangeProposal objects and affected impact previews.
 */
export class GraphRefactorAgent extends StubAgent<GraphRefactorInput, GraphRefactorOutput> {
  readonly definition: AgentDefinition = {
    name: "GraphRefactorAgent",
    group: "graph",
    description: "Advanced story graph editing/refactoring agent. Produces graph edit proposals and consistency-aware previews.",
    permissions: [
      "read_full_story_graph",
      "read_chapter_outline",
      "create_proposal",
      "edit_story_graph_via_proposal",
    ],
    defaultModelTier: "balanced",
    writes: "proposal",
    requiresHumanConfirmation: true,
  };
}
