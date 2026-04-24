import { StubAgent } from "./base.js";
import type { AgentDefinition, ExtractionAgentInput, ExtractionAgentOutput } from "../types.js";

abstract class BaseExtractionAgent extends StubAgent<ExtractionAgentInput, ExtractionAgentOutput> {}

export class SourceIntakeAgent extends BaseExtractionAgent {
  readonly definition: AgentDefinition = {
    name: "SourceIntakeAgent",
    group: "extraction",
    description: "Normalizes uploaded chapters, chunks text and prepares extraction runs with rights metadata.",
    permissions: ["read_source_corpus", "read_rights_profiles", "write_extraction_branch"],
    defaultModelTier: "cheap",
    writes: "working_branch",
    requiresHumanConfirmation: true,
  };
}

export class EntityExtractionAgent extends BaseExtractionAgent {
  readonly definition: AgentDefinition = {
    name: "EntityExtractionAgent",
    group: "extraction",
    description: "Extracts characters, locations, objects and organizations as candidate nodes with provenance.",
    permissions: ["read_source_corpus", "read_rights_profiles", "write_extraction_branch"],
    defaultModelTier: "balanced",
    writes: "working_branch",
    requiresHumanConfirmation: true,
  };
}

export class EventExtractionAgent extends BaseExtractionAgent {
  readonly definition: AgentDefinition = {
    name: "EventExtractionAgent",
    group: "extraction",
    description: "Extracts coarse events, event outcomes and event ordering from uploaded source chapters.",
    permissions: ["read_source_corpus", "read_rights_profiles", "write_extraction_branch"],
    defaultModelTier: "balanced",
    writes: "working_branch",
    requiresHumanConfirmation: true,
  };
}

export class PropositionExtractionAgent extends BaseExtractionAgent {
  readonly definition: AgentDefinition = {
    name: "PropositionExtractionAgent",
    group: "extraction",
    description: "Extracts facts, rumors, secrets, rules, beliefs and prophecies as proposition candidates.",
    permissions: ["read_source_corpus", "read_rights_profiles", "write_extraction_branch"],
    defaultModelTier: "balanced",
    writes: "working_branch",
    requiresHumanConfirmation: true,
  };
}

export class EdgeExtractionAgent extends BaseExtractionAgent {
  readonly definition: AgentDefinition = {
    name: "EdgeExtractionAgent",
    group: "extraction",
    description: "Extracts candidate edges and proposes new edge types when existing edge types cannot represent relations.",
    permissions: ["read_source_corpus", "read_rights_profiles", "write_extraction_branch"],
    defaultModelTier: "balanced",
    writes: "working_branch",
    requiresHumanConfirmation: true,
  };
}

export class OutlineExtractionAgent extends BaseExtractionAgent {
  readonly definition: AgentDefinition = {
    name: "OutlineExtractionAgent",
    group: "extraction",
    description: "Extracts chapter/scene outlines, transitions and scene outcomes from uploaded source chapters.",
    permissions: ["read_source_corpus", "read_rights_profiles", "write_extraction_branch"],
    defaultModelTier: "balanced",
    writes: "working_branch",
    requiresHumanConfirmation: true,
  };
}

export class MergeDedupAgent extends BaseExtractionAgent {
  readonly definition: AgentDefinition = {
    name: "MergeDedupAgent",
    group: "extraction",
    description: "Merges duplicate extracted candidates and aligns same entities/events across chapters.",
    permissions: ["read_source_corpus", "read_rights_profiles", "write_extraction_branch"],
    defaultModelTier: "balanced",
    writes: "working_branch",
    requiresHumanConfirmation: true,
  };
}

export class ConsistencyProvenanceReviewer extends BaseExtractionAgent {
  readonly definition: AgentDefinition = {
    name: "ConsistencyProvenanceReviewer",
    group: "extraction",
    description: "Checks extraction candidates for provenance, rights compliance and obvious relation gaps.",
    permissions: ["read_source_corpus", "read_rights_profiles", "write_extraction_branch"],
    defaultModelTier: "highest",
    writes: "working_branch",
    requiresHumanConfirmation: true,
  };
}
