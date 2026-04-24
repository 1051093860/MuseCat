import { StubAgent } from "./base.js";
import type { AgentDefinition, MemoryExtractionInput, MemoryExtractionOutput } from "../types.js";

/**
 * Regenerates RAG memory chunks from story graph impacts.
 *
 * It should read impacted events/propositions/edges and emit character_memory_chunk proposals.
 * Actual embedding is still done by the RAG index worker outside this agent.
 */
export class MemoryExtractionAgent extends StubAgent<MemoryExtractionInput, MemoryExtractionOutput> {
  readonly definition: AgentDefinition = {
    name: "MemoryExtractionAgent",
    group: "memory",
    description: "Creates or refreshes character memory chunks for RAG after graph or outline changes.",
    permissions: ["read_story_graph", "create_proposal"],
    defaultModelTier: "balanced",
    writes: "proposal",
    requiresHumanConfirmation: true,
  };
}
