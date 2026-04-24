import { StubAgent } from "./base.js";
import type { AgentDefinition, MainAgentInput, MainAgentOutput } from "../types.js";

/**
 * MainAgent is the only user-facing planning agent by default.
 *
 * Contract:
 * - Talks to the user.
 * - Works as guide/onboarding agent.
 * - Creates plan previews before any unattended work.
 * - Schedules specialist agents.
 * - Creates proposals, not direct database mutations.
 *
 * Implementation notes for app layer:
 * - Use the highest-intelligence model.
 * - Before making a creative plan, ask for user confirmation unless executionMode is auto_plan_preview.
 * - In auto_plan_preview, build a full plan and proposals, but do not apply them.
 */
export class MainAgent extends StubAgent<MainAgentInput, MainAgentOutput> {
  readonly definition: AgentDefinition = {
    name: "MainAgent",
    group: "main",
    description: "User-facing guide and orchestration agent. Plans tasks, asks for confirmation, and dispatches specialist agents.",
    permissions: [
      "read_full_story_graph",
      "read_all_branches",
      "read_chapter_outline",
      "read_interactive_outline",
      "read_assistant_history",
      "create_proposal",
    ],
    defaultModelTier: "highest",
    writes: "proposal",
    requiresHumanConfirmation: true,
  };
}
