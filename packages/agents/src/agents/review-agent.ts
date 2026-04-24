import { StubAgent } from "./base.js";
import type { AgentDefinition, ReviewInput, ReviewOutput } from "../types.js";

/**
 * ReviewAgent scores and reviews story graph / outline quality.
 *
 * Important behavior requirement:
 * - It should suppress low-value suggestions.
 * - It should separate executable suggestions from author-only creative considerations.
 * - It should be emotionally gentle and avoid discouraging the author.
 * - It should not directly mutate the graph; use FixProposal / ChangeProposal.
 */
export class ReviewAgent extends StubAgent<ReviewInput, ReviewOutput> {
  readonly definition: AgentDefinition = {
    name: "ReviewAgent",
    group: "review",
    description: "Reviews consistency, story quality, pacing, foreshadowing and character motivation. Produces scores and suggestions.",
    permissions: [
      "read_full_story_graph",
      "read_all_branches",
      "read_chapter_outline",
      "read_interactive_outline",
      "create_proposal",
    ],
    defaultModelTier: "highest",
    writes: "proposal",
    requiresHumanConfirmation: true,
  };
}
