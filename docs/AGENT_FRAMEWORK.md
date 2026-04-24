# Agent Framework Design

This document describes the remaining agent framework that sits on top of `@syousetu/narrative-graph`.

## 1. Boundary

`@syousetu/narrative-graph` is the data kernel.

`@syousetu/agents` is only the contract/stub layer:

- TypeScript interfaces
- Agent class stubs
- Agent registry
- Tool registry
- Pipeline descriptors
- Permission declarations
- Input/output schemas by TypeScript type

It does not implement:

- LLM calls
- prompts
- embedding generation
- rerankers
- creative planning logic
- UI components

## 2. Write policy

All permanent edits should follow:

```txt
Agent output
  -> ChangeProposal
  -> user decision
  -> ChangeSet
  -> Revision
  -> Impact/Review
```

Unattended mode may run multiple agents to build a preview, but it should not apply high-risk writes to the main branch without confirmation.

## 3. MainAgent

MainAgent is both the user-facing Copilot-like assistant and the onboarding guide.

Responsibilities:

- talk with user
- ask confirmation before creative planning
- create plan previews
- dispatch specialist agents
- consolidate results
- create proposals
- hand off to later agents

It should use the highest-quality model.

## 4. Specialist agents

### GraphRefactorAgent

IDE-refactoring-like story graph editor. It produces merge/delete/rename/backfill proposals and affected previews.

### ReviewAgent

Scores and reviews consistency, story quality, pacing, foreshadowing and character motivation. It separates:

- executable suggestions
- author-only creative suggestions

It should suppress low-value suggestions.

### UIServiceAgent

Guides UI operations. It can highlight UI, open panels and read DOM/UI state. It should not change story data.

### ChapterOutlineOptimizerAgent

Fills missing chapter/scene fields, transitions, bindings, outcomes and summaries.

### ChapterOutlineReviewAgent

Reviews chapter outlines and may ask the optimizer for missing summaries.

### ChapterOrchestrator

Usually non-AI. Converts chapter outline into scene generation packets for world/character/prose agents.

### WorldAgent

Computes or infers scene/world state. For precise tasks, the application may allow sandboxed computation.

### CharacterAgent

Generates character actions, dialogue, gestures and tendencies using character-visible context.

### ContinuityProseAgent

Turns script-like world/character outputs into normal prose under style constraints.

### InteractiveOrchestrator / InteractiveDirector / PlayerProxyAgent

Handle interactive play turns, director rules, event entry variants and player input validation.

### Extraction agents

Process uploaded source chapters into extraction candidates with rights/provenance.

### MemoryExtractionAgent

Regenerates character memory chunks for RAG after graph/outline changes.

## 5. Pipelines

The package includes descriptors for:

- guided onboarding
- chapter generation
- interactive turn
- source extraction
- memory refresh
- story review

These descriptors are not workflow engines. They are stable contracts for the app layer.

## 6. Next.js integration

The Next.js server should:

1. open a `NovelStore`
2. create or load an `authoring_session`
3. start an `agent_run`
4. build context snapshots
5. run concrete agent implementation
6. log tool calls
7. create proposals or runtime outputs
8. finish the agent run

## 7. Audit

Agent implementations should log:

- input markdown/json
- context snapshots
- tool calls
- output markdown/json
- related proposal/changeSet/issue IDs

Do not rely on hidden chain-of-thought. Store structured decision notes instead.
