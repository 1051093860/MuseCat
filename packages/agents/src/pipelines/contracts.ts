import type {
  AgentName,
  AgentPlanPreview,
  ChapterOrchestratorInput,
  ExtractionAgentInput,
  InteractiveOrchestratorInput,
  MainAgentInput,
  MemoryExtractionInput,
  ReviewInput,
} from "../types.js";

export interface PipelineDescriptor<TInput = unknown> {
  key: string;
  title: string;
  description: string;
  entryAgent: AgentName;
  inputExample: TInput;
  expectedSteps: AgentName[];
}

export const PIPELINE_DESCRIPTORS: PipelineDescriptor[] = [
  {
    key: "guided_onboarding",
    title: "新手向导",
    description: "从用户的模糊想法生成故事图和章节大纲 proposal。",
    entryAgent: "MainAgent",
    inputExample: { mode: "guided_onboarding" } satisfies Partial<MainAgentInput>,
    expectedSteps: ["MainAgent", "ChapterOutlineOptimizerAgent", "ReviewAgent"],
  },
  {
    key: "chapter_generation",
    title: "章节正文生成",
    description: "根据章节大纲调用世界、角色和正文连续性 Agent。",
    entryAgent: "ChapterOrchestrator",
    inputExample: { chapterOutlineId: "chapter-id" } satisfies Partial<ChapterOrchestratorInput>,
    expectedSteps: ["ChapterOrchestrator", "WorldAgent", "CharacterAgent", "ContinuityProseAgent"],
  },
  {
    key: "interactive_turn",
    title: "互动回合",
    description: "处理玩家输入、导演调度、世界/角色反应与最终文本。",
    entryAgent: "InteractiveOrchestrator",
    inputExample: { playSessionId: "session-id" } satisfies Partial<InteractiveOrchestratorInput>,
    expectedSteps: ["PlayerProxyAgent", "InteractiveDirector", "WorldAgent", "CharacterAgent", "ContinuityProseAgent"],
  },
  {
    key: "source_extraction",
    title: "同人参考源提取",
    description: "从上传章节中提取 reference graph 候选并保留 provenance/rights。",
    entryAgent: "SourceIntakeAgent",
    inputExample: { extractionRunId: "run-id", sourceWorkId: "source-work-id" } satisfies Partial<ExtractionAgentInput>,
    expectedSteps: [
      "SourceIntakeAgent",
      "EntityExtractionAgent",
      "EventExtractionAgent",
      "PropositionExtractionAgent",
      "EdgeExtractionAgent",
      "OutlineExtractionAgent",
      "MergeDedupAgent",
      "ConsistencyProvenanceReviewer",
    ],
  },
  {
    key: "memory_refresh",
    title: "角色记忆刷新",
    description: "根据影响分析刷新角色 RAG 记忆文本块。",
    entryAgent: "MemoryExtractionAgent",
    inputExample: { impactedNodeIds: [] } satisfies Partial<MemoryExtractionInput>,
    expectedSteps: ["MemoryExtractionAgent"],
  },
  {
    key: "story_review",
    title: "故事审阅",
    description: "审阅故事图或章节大纲，输出评分与可执行/作者考虑建议。",
    entryAgent: "ReviewAgent",
    inputExample: { reviewKind: "story_graph" } satisfies Partial<ReviewInput>,
    expectedSteps: ["ReviewAgent"],
  },
];

export function createPlanPreviewFromPipeline(key: string): AgentPlanPreview {
  const pipeline = PIPELINE_DESCRIPTORS.find((item) => item.key === key);
  if (!pipeline) {
    throw new Error(`Unknown pipeline: ${key}`);
  }
  return {
    id: `preview:${pipeline.key}`,
    title: pipeline.title,
    summary: pipeline.description,
    mode: "auto_plan_preview",
    steps: pipeline.expectedSteps.map((agentName, index) => ({
      id: `${pipeline.key}:step:${index + 1}`,
      title: `${index + 1}. ${agentName}`,
      agentName,
      instruction: "Application layer should fill concrete task instruction before execution.",
      canRunInParallel: index > 0,
      requiresUserConfirmation: index === 0,
      expectedOutput: "Structured AgentOutputBase or a typed subtype.",
      riskLevel: index === 0 ? "medium" : "low",
    })),
    userPrompts: [],
    estimatedRisk: "medium",
  };
}
