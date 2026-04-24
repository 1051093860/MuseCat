import { StubAgent } from "./base.js";
import type {
  AgentDefinition,
  ChapterOutlineOptimizerInput,
  ChapterOutlineOptimizerOutput,
  ChapterOutlineReviewInput,
  ChapterOutlineReviewOutput,
} from "../types.js";

/**
 * Completes missing fields for one chapter/scene outline.
 * It can use selected graph nodes to draft scenes, transitions, bindings and outcomes.
 */
export class ChapterOutlineOptimizerAgent extends StubAgent<ChapterOutlineOptimizerInput, ChapterOutlineOptimizerOutput> {
  readonly definition: AgentDefinition = {
    name: "ChapterOutlineOptimizerAgent",
    group: "chapter_outline",
    description: "Fills missing chapter/scene outline fields and generates chapter summaries from selected graph context.",
    permissions: ["read_story_graph", "read_chapter_outline", "create_proposal", "edit_chapter_outline_via_proposal"],
    defaultModelTier: "balanced",
    writes: "proposal",
    requiresHumanConfirmation: true,
  };
}

/**
 * Scores chapter outlines and asks the optimizer for missing summaries when needed.
 */
export class ChapterOutlineReviewAgent extends StubAgent<ChapterOutlineReviewInput, ChapterOutlineReviewOutput> {
  readonly definition: AgentDefinition = {
    name: "ChapterOutlineReviewAgent",
    group: "chapter_outline",
    description: "Reviews chapter outlines for story quality, foreshadowing, pacing, scene purpose and transition naturalness.",
    permissions: ["read_story_graph", "read_chapter_outline", "create_proposal"],
    defaultModelTier: "balanced",
    writes: "proposal",
    requiresHumanConfirmation: true,
  };
}
