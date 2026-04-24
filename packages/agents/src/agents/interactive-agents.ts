import { StubAgent } from "./base.js";
import type {
  AgentDefinition,
  InteractiveDirectorInput,
  InteractiveDirectorOutput,
  InteractiveOrchestratorInput,
  InteractiveOrchestratorOutput,
  PlayerProxyInput,
  PlayerProxyOutput,
} from "../types.js";

/**
 * Runtime coordinator for interactive chapters and free-play turns.
 */
export class InteractiveOrchestrator extends StubAgent<InteractiveOrchestratorInput, InteractiveOrchestratorOutput> {
  readonly definition: AgentDefinition = {
    name: "InteractiveOrchestrator",
    group: "interactive",
    description: "Coordinates interactive runtime turns, director decisions, world state, characters and player proxy.",
    permissions: ["read_story_graph", "read_interactive_outline", "read_chapter_outline"],
    defaultModelTier: "none",
    writes: "runtime_only",
    requiresHumanConfirmation: false,
  };
}

/**
 * Selects soft director actions such as sensory interruption, fear push or curiosity hook.
 */
export class InteractiveDirector extends StubAgent<InteractiveDirectorInput, InteractiveDirectorOutput> {
  readonly definition: AgentDefinition = {
    name: "InteractiveDirector",
    group: "interactive",
    description: "Handles player stagnation, urgency, director rules and event entry variants without hard transitions unless necessary.",
    permissions: ["read_story_graph", "read_interactive_outline", "read_chapter_outline"],
    defaultModelTier: "balanced",
    writes: "runtime_only",
    requiresHumanConfirmation: false,
  };
}

/**
 * Normalizes player input and checks whether it is legal under setting and character constraints.
 */
export class PlayerProxyAgent extends StubAgent<PlayerProxyInput, PlayerProxyOutput> {
  readonly definition: AgentDefinition = {
    name: "PlayerProxyAgent",
    group: "interactive",
    description: "Reads raw/structured player input, asks for reasons when needed, validates legality and normalizes actions.",
    permissions: ["read_character_visible_context_only", "read_interactive_outline"],
    defaultModelTier: "cheap",
    writes: "runtime_only",
    requiresHumanConfirmation: false,
  };
}
