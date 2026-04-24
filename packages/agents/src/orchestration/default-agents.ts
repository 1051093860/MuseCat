import type { Agent } from "../types.js";
import { ChapterOutlineOptimizerAgent, ChapterOutlineReviewAgent } from "../agents/chapter-agents.js";
import { CharacterAgent, ChapterOrchestrator, ContinuityProseAgent, WorldAgent } from "../agents/generation-agents.js";
import {
  ConsistencyProvenanceReviewer,
  EdgeExtractionAgent,
  EntityExtractionAgent,
  EventExtractionAgent,
  MergeDedupAgent,
  OutlineExtractionAgent,
  PropositionExtractionAgent,
  SourceIntakeAgent,
} from "../agents/extraction-agents.js";
import { GraphRefactorAgent } from "../agents/graph-refactor-agent.js";
import { InteractiveDirector, InteractiveOrchestrator, PlayerProxyAgent } from "../agents/interactive-agents.js";
import { MainAgent } from "../agents/main-agent.js";
import { MemoryExtractionAgent } from "../agents/memory-extraction-agent.js";
import { ReviewAgent } from "../agents/review-agent.js";
import { UIServiceAgent } from "../agents/ui-service-agent.js";
import { DefaultAgentRuntime, InMemoryAgentRegistry, InMemoryToolRegistry } from "../runtime/registry.js";

export function createDefaultAgentStubs(): Agent[] {
  return [
    new MainAgent(),
    new GraphRefactorAgent(),
    new ReviewAgent(),
    new UIServiceAgent(),
    new ChapterOutlineOptimizerAgent(),
    new ChapterOutlineReviewAgent(),
    new ChapterOrchestrator(),
    new WorldAgent(),
    new CharacterAgent(),
    new ContinuityProseAgent(),
    new InteractiveOrchestrator(),
    new InteractiveDirector(),
    new PlayerProxyAgent(),
    new SourceIntakeAgent(),
    new EntityExtractionAgent(),
    new EventExtractionAgent(),
    new PropositionExtractionAgent(),
    new EdgeExtractionAgent(),
    new OutlineExtractionAgent(),
    new MergeDedupAgent(),
    new ConsistencyProvenanceReviewer(),
    new MemoryExtractionAgent(),
  ];
}

export function createDefaultAgentRuntime(): DefaultAgentRuntime {
  const registry = new InMemoryAgentRegistry();
  for (const agent of createDefaultAgentStubs()) {
    registry.register(agent);
  }
  return new DefaultAgentRuntime(registry, new InMemoryToolRegistry());
}
