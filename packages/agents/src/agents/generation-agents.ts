import { StubAgent } from "./base.js";
import type {
  AgentDefinition,
  ChapterOrchestratorInput,
  ChapterOrchestratorOutput,
  CharacterAgentInput,
  CharacterAgentOutput,
  ContinuityProseInput,
  ContinuityProseOutput,
  WorldAgentInput,
  WorldAgentOutput,
} from "../types.js";

/**
 * Non-LLM or light-LLM coordinator that turns chapter outlines into per-scene tasks.
 */
export class ChapterOrchestrator extends StubAgent<ChapterOrchestratorInput, ChapterOrchestratorOutput> {
  readonly definition: AgentDefinition = {
    name: "ChapterOrchestrator",
    group: "generation",
    description: "Compiles chapter outline into world, character and prose generation task packets.",
    permissions: ["read_story_graph", "read_chapter_outline"],
    defaultModelTier: "none",
    writes: "none",
    requiresHumanConfirmation: false,
  };
}

/**
 * Maintains scene/world state. For precise tasks, app layer may grant sandbox execution.
 */
export class WorldAgent extends StubAgent<WorldAgentInput, WorldAgentOutput> {
  readonly definition: AgentDefinition = {
    name: "WorldAgent",
    group: "generation",
    description: "Computes or infers scene/world state, environmental constraints and possible actions.",
    permissions: ["read_story_graph", "read_chapter_outline", "run_sandbox_code"],
    defaultModelTier: "balanced",
    writes: "none",
    requiresHumanConfirmation: false,
  };
}

/**
 * Emits actions, speech, gestures and internal tendencies under character-visible constraints.
 */
export class CharacterAgent extends StubAgent<CharacterAgentInput, CharacterAgentOutput> {
  readonly definition: AgentDefinition = {
    name: "CharacterAgent",
    group: "generation",
    description: "Generates character actions, dialogue, gestures and tendencies using only character-visible context.",
    permissions: ["read_story_graph", "read_character_visible_context_only"],
    defaultModelTier: "balanced",
    writes: "none",
    requiresHumanConfirmation: false,
  };
}

/**
 * Converts world/character script-like outputs into normal prose while preserving facts and style.
 */
export class ContinuityProseAgent extends StubAgent<ContinuityProseInput, ContinuityProseOutput> {
  readonly definition: AgentDefinition = {
    name: "ContinuityProseAgent",
    group: "generation",
    description: "Composes normal prose from world and character script outputs, preserving continuity and user style.",
    permissions: ["read_chapter_outline"],
    defaultModelTier: "balanced",
    writes: "none",
    requiresHumanConfirmation: true,
  };
}
