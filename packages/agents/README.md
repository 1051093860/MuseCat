# @syousetu/agents

Agent framework contracts and stubs for Syousetu Studio.

This package intentionally **does not implement LLM prompts, model calls, embedding calls or creative logic**. It defines the agent API surface, typed inputs/outputs, capability boundaries, default stub registry, tool descriptors and pipeline contracts.

## Design rules

1. MainAgent is the user-facing guide and planner.
2. Specialist agents produce structured outputs and proposals.
3. Formal database writes must still go through `@syousetu/narrative-graph` proposals, ChangeSets and revisions.
4. Unattended mode may generate a full plan preview, but must not apply high-risk data changes without user confirmation.
5. Player-facing runtime agents must use character-visible context, not author-only truth.
6. Extraction agents write to extraction branches and must preserve rights/provenance.

## Included stubs

- MainAgent
- GraphRefactorAgent
- ReviewAgent
- UIServiceAgent
- ChapterOutlineOptimizerAgent
- ChapterOutlineReviewAgent
- ChapterOrchestrator
- WorldAgent
- CharacterAgent
- ContinuityProseAgent
- InteractiveOrchestrator
- InteractiveDirector
- PlayerProxyAgent
- SourceIntakeAgent
- EntityExtractionAgent
- EventExtractionAgent
- PropositionExtractionAgent
- EdgeExtractionAgent
- OutlineExtractionAgent
- MergeDedupAgent
- ConsistencyProvenanceReviewer
- MemoryExtractionAgent

## Usage

```ts
import { createDefaultAgentRuntime } from "@syousetu/agents";

const runtime = createDefaultAgentRuntime();
const defs = runtime.registry.list();
```

Calling any stub agent returns `status: "not_implemented"`. Application code should register concrete implementations with the same contracts.

## Suggested implementation pattern

```ts
class MyMainAgent extends MainAgent {
  async run(input, context) {
    // 1. Start agent run in narrative graph audit log.
    // 2. Build context packet.
    // 3. Call model.
    // 4. Create proposal / plan preview.
    // 5. Return typed output.
  }
}
```

## Tool handlers

`DEFAULT_TOOL_DESCRIPTORS` defines high-level tools such as:

- `story_graph.preview`
- `story_graph.create_proposal`
- `story_graph.apply_proposal`
- `outline.create_proposal`
- `rag.hybrid_recall`
- `review.run_impact_analysis`
- `ui.highlight`

Handlers should be provided by the Next.js server/agent service layer.
