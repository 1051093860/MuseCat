export type JsonObject = Record<string, unknown>;
export type UUID = string;
export type DimensionFilter = JsonObject;
export type GraphPreview = { nodes: unknown[]; edges: unknown[] };
export type WriteOptions = JsonObject;
export type ChangeProposalSnapshot = JsonObject & { id: string };
export type RagRecallResult = {
  items: Array<{
    ragItemId?: string;
    targetKind?: string;
    targetId?: string;
    content?: string;
    summary?: string;
    score?: number;
    source?: string;
    provenance?: unknown[];
  }>;
  structuralPaths?: unknown[];
  queryLogId?: string;
};
export interface NovelStoreLike {
  graph?: unknown;
  events?: unknown;
  outlines?: unknown;
  interactive?: unknown;
  branches?: unknown;
  proposals?: unknown;
  sessions?: unknown;
  assistant?: unknown;
  rag?: unknown;
  review?: unknown;
  sources?: unknown;
  text?: unknown;
  memory?: unknown;
  assets?: unknown;
}

export type AgentName =
  | "MainAgent"
  | "GraphRefactorAgent"
  | "ReviewAgent"
  | "UIServiceAgent"
  | "ChapterOutlineOptimizerAgent"
  | "ChapterOutlineReviewAgent"
  | "ChapterOrchestrator"
  | "WorldAgent"
  | "CharacterAgent"
  | "ContinuityProseAgent"
  | "InteractiveOrchestrator"
  | "InteractiveDirector"
  | "PlayerProxyAgent"
  | "SourceIntakeAgent"
  | "EntityExtractionAgent"
  | "EventExtractionAgent"
  | "PropositionExtractionAgent"
  | "EdgeExtractionAgent"
  | "OutlineExtractionAgent"
  | "MergeDedupAgent"
  | "ConsistencyProvenanceReviewer"
  | "MemoryExtractionAgent";

export type AgentGroup =
  | "main"
  | "graph"
  | "review"
  | "ui"
  | "chapter_outline"
  | "generation"
  | "interactive"
  | "extraction"
  | "memory";

export type AgentExecutionMode =
  | "interactive_confirm_each_step"
  | "auto_plan_preview"
  | "proposal_only"
  | "runtime_turn";

export type AgentRiskLevel = "low" | "medium" | "high";
export type AgentRunStatus = "pending" | "running" | "completed" | "failed" | "cancelled" | "not_implemented";

export type AgentPermission =
  | "read_story_graph"
  | "read_full_story_graph"
  | "read_current_branch"
  | "read_all_branches"
  | "read_chapter_outline"
  | "read_interactive_outline"
  | "read_assistant_history"
  | "read_source_corpus"
  | "read_rights_profiles"
  | "read_ui_state"
  | "highlight_ui"
  | "write_ui_state"
  | "create_proposal"
  | "apply_low_risk_change"
  | "edit_story_graph_via_proposal"
  | "edit_chapter_outline_via_proposal"
  | "write_extraction_branch"
  | "run_sandbox_code"
  | "read_character_visible_context_only";

export type AgentVisibilityMode = "full" | "summary" | "hidden" | "character_visible_only";

export interface AgentModelConfig {
  provider?: string;
  modelKey?: string;
  temperature?: number;
  maxOutputTokens?: number;
  extra?: JsonObject;
}

export interface AgentRuntimeContext {
  novel: NovelStoreLike;
  branchId: string;
  sessionId?: string;
  assistantThreadId?: string;
  currentScopeId?: string;
  routeNodeId?: string;
  userLocale?: string;
  model?: AgentModelConfig;
  executionMode?: AgentExecutionMode;
  dryRun?: boolean;
  writeOptions?: WriteOptions;
}

export interface AgentInputBase {
  requestId?: string;
  userMessage?: string;
  freeformInstruction?: string;
  selectedNodeIds?: string[];
  selectedEdgeIds?: string[];
  selectedSceneIds?: string[];
  dimensionFilter?: DimensionFilter;
  context?: JsonObject;
}

export interface AgentDecisionNote {
  kind: "constraint" | "evidence" | "risk" | "assumption" | "next_step";
  message: string;
  targetKind?: string;
  targetId?: string;
}

export interface AgentOutputBase {
  status: AgentRunStatus;
  message?: string;
  markdown?: string;
  json?: JsonObject;
  confidence?: number;
  riskLevel?: AgentRiskLevel;
  decisionNotes?: AgentDecisionNote[];
  proposalIds?: string[];
  changeSetIds?: string[];
  followupQuestions?: AgentUserPrompt[];
}

export interface AgentUserPrompt {
  id: string;
  label: string;
  description?: string;
  options?: Array<{ key: string; label: string; description?: string; value?: unknown }>;
  allowFreeform?: boolean;
  defaultValue?: unknown;
}

export interface AgentDefinition {
  name: AgentName;
  group: AgentGroup;
  description: string;
  permissions: AgentPermission[];
  defaultModelTier: "highest" | "balanced" | "cheap" | "none";
  writes: "none" | "proposal" | "working_branch" | "runtime_only";
  requiresHumanConfirmation: boolean;
}

export interface Agent<I extends AgentInputBase = AgentInputBase, O extends AgentOutputBase = AgentOutputBase> {
  readonly definition: AgentDefinition;
  run(input: I, context: AgentRuntimeContext): Promise<O>;
}

export interface PlanStep {
  id: string;
  title: string;
  agentName: AgentName;
  instruction: string;
  dependsOn?: string[];
  canRunInParallel?: boolean;
  requiresUserConfirmation?: boolean;
  expectedOutput: string;
  riskLevel?: AgentRiskLevel;
}

export interface AgentPlanPreview {
  id: string;
  title: string;
  summary: string;
  mode: AgentExecutionMode;
  steps: PlanStep[];
  userPrompts: AgentUserPrompt[];
  estimatedRisk: AgentRiskLevel;
  estimatedTokenBudget?: number;
}

export interface MainAgentInput extends AgentInputBase {
  mode:
    | "guided_onboarding"
    | "copilot_chat"
    | "plan_request"
    | "review_request"
    | "free_play_request"
    | "source_extraction_request";
  readinessLevel?: "idea_complete" | "idea_well_formed" | "first_chapters_ready" | "setting_only";
  unattended?: boolean;
}

export interface MainAgentOutput extends AgentOutputBase {
  planPreview?: AgentPlanPreview;
}

export interface GraphRefactorInput extends AgentInputBase {
  operation:
    | "merge_nodes"
    | "split_node"
    | "delete_node"
    | "rename_node"
    | "move_event"
    | "repair_edges"
    | "backfill_edges"
    | "rewrite_text_references"
    | "custom";
  constraints?: string[];
}

export interface GraphRefactorOutput extends AgentOutputBase {
  proposal?: ChangeProposalSnapshot;
  previewGraph?: GraphPreview;
}

export interface ReviewInput extends AgentInputBase {
  reviewKind:
    | "story_graph"
    | "chapter_outline"
    | "interactive_outline"
    | "consistency"
    | "story_quality"
    | "foreshadowing"
    | "character_motivation";
  targetId?: string;
  scoreOnly?: boolean;
}

export interface ReviewSuggestion {
  title: string;
  reason: string;
  suggestionKind: "agent_executable" | "author_consideration";
  riskLevel?: AgentRiskLevel;
  proposedAction?: JsonObject;
  emotionalTone?: "gentle" | "neutral";
}

export interface ReviewOutput extends AgentOutputBase {
  score?: number;
  suggestions: ReviewSuggestion[];
  strengths?: string[];
  missingItems?: Array<{ area: string; label: string; severity: AgentRiskLevel }>;
}

export interface UIServiceInput extends AgentInputBase {
  action:
    | "explain_ui"
    | "open_panel"
    | "highlight_element"
    | "highlight_nodes"
    | "show_shortcut"
    | "guide_workflow"
    | "read_dom_state";
  uiState?: JsonObject;
}

export interface UIServiceOutput extends AgentOutputBase {
  uiCommands?: UICommand[];
}

export interface UICommand {
  kind: "highlight" | "open_panel" | "focus" | "toast" | "scroll_to";
  selector?: string;
  targetId?: string;
  message?: string;
  payload?: JsonObject;
}

export interface ChapterOutlineOptimizerInput extends AgentInputBase {
  chapterOutlineId?: string;
  sceneOutlineId?: string;
  completionMode: "fill_missing_fields" | "create_from_selected_nodes" | "summarize_chapter" | "repair_transition";
}

export interface ChapterOutlineOptimizerOutput extends AgentOutputBase {
  proposal?: ChangeProposalSnapshot;
  chapterSummary?: string;
}

export interface ChapterOutlineReviewInput extends AgentInputBase {
  chapterOutlineId: string;
  includeSceneScores?: boolean;
}

export interface ChapterOutlineReviewOutput extends ReviewOutput {
  sceneScores?: Array<{ sceneOutlineId: string; score: number; notes: string[] }>;
}

export interface ChapterOrchestratorInput extends AgentInputBase {
  chapterOutlineId: string;
  sceneOutlineId?: string;
  styleProfileId?: string;
}

export interface ChapterOrchestratorOutput extends AgentOutputBase {
  scenePackets?: SceneGenerationPacket[];
}

export interface SceneGenerationPacket {
  sceneOutlineId: string;
  worldTask: WorldAgentInput;
  characterTasks: CharacterAgentInput[];
  proseTask: ContinuityProseInput;
}

export interface WorldAgentInput extends AgentInputBase {
  sceneOutlineId?: string;
  eventNodeId?: string;
  taskKind: "describe_scene" | "simulate_precise" | "infer_world_result" | "validate_world_rule";
  sandboxAllowed?: boolean;
}

export interface WorldAgentOutput extends AgentOutputBase {
  sceneState?: JsonObject;
  environmentDescription?: string;
  constraintsForCharacters?: string[];
  possibleActions?: string[];
  simulationTrace?: JsonObject;
}

export interface CharacterAgentInput extends AgentInputBase {
  characterNodeId: string;
  sceneOutlineId?: string;
  eventNodeId?: string;
  viewpointMode?: "character_visible_only" | "author_view";
  taskKind: "act" | "speak" | "react" | "summarize_memory";
  worldState?: JsonObject;
  rag?: RagRecallResult;
}

export interface CharacterAgentOutput extends AgentOutputBase {
  actionText?: string;
  dialogueText?: string;
  gestureText?: string;
  internalTendency?: string;
  forbiddenKnowledgeUsed?: boolean;
}

export interface ContinuityProseInput extends AgentInputBase {
  sceneOutlineId?: string;
  scriptLikeHistory: Array<{ speaker: string; content: string; metadata?: JsonObject }>;
  styleConfig?: JsonObject;
  constraints?: string[];
}

export interface ContinuityProseOutput extends AgentOutputBase {
  proseMarkdown?: string;
}

export interface InteractiveOrchestratorInput extends AgentInputBase {
  playSessionId: string;
  playTurnId?: string;
  interactiveChapterOverlayId?: string;
  runtimeState?: JsonObject;
}

export interface InteractiveOrchestratorOutput extends AgentOutputBase {
  nextRuntimeState?: JsonObject;
  playerPrompt?: string;
}

export interface InteractiveDirectorInput extends AgentInputBase {
  playSessionId: string;
  currentSceneOverlayId?: string;
  runtimeState?: JsonObject;
  candidateDirectorRuleIds?: string[];
}

export interface InteractiveDirectorOutput extends AgentOutputBase {
  directorAction?: JsonObject;
  selectedEntryVariantId?: string;
}

export interface PlayerProxyInput extends AgentInputBase {
  rawInput: string;
  inputKind?: "raw_text" | "choice" | "rpg_command" | "form";
  controlledCharacterNodeId: string;
  runtimeState?: JsonObject;
}

export interface PlayerProxyOutput extends AgentOutputBase {
  normalizedAction?: JsonObject;
  legality: "valid" | "questionable" | "invalid";
  legalityReason?: string;
  needsClarification?: boolean;
  clarificationQuestion?: string;
}

export interface ExtractionAgentInput extends AgentInputBase {
  extractionRunId: string;
  sourceWorkId: string;
  sourceChapterIds?: string[];
}

export interface ExtractionAgentOutput extends AgentOutputBase {
  candidateIds?: string[];
}

export interface MemoryExtractionInput extends AgentInputBase {
  characterNodeId?: string;
  impactedNodeIds?: string[];
  scopeId?: string;
  routeNodeId?: string;
}

export interface MemoryExtractionOutput extends AgentOutputBase {
  memoryChunkIds?: string[];
}

export interface AgentToolDescriptor {
  name: string;
  description: string;
  inputSchema: JsonObject;
  outputSchema: JsonObject;
  riskLevel: AgentRiskLevel;
}

export interface AgentToolCallRequest<TInput = unknown> {
  toolName: string;
  input: TInput;
  runId?: string;
}

export interface AgentToolCallResult<TOutput = unknown> {
  toolName: string;
  output?: TOutput;
  error?: string;
  relatedProposalId?: string;
  relatedChangeSetId?: string;
}

export interface ToolRegistry {
  list(): AgentToolDescriptor[];
  call<TInput = unknown, TOutput = unknown>(request: AgentToolCallRequest<TInput>): Promise<AgentToolCallResult<TOutput>>;
}

export interface AgentRegistry {
  register(agent: Agent): void;
  get(name: AgentName): Agent;
  list(): AgentDefinition[];
}

export interface AgentRuntime {
  registry: AgentRegistry;
  tools: ToolRegistry;
  run<I extends AgentInputBase, O extends AgentOutputBase>(name: AgentName, input: I, context: AgentRuntimeContext): Promise<O>;
}
