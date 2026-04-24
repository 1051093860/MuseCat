export type UUID = string;
export type NodeKind = "world" | "arc" | "narrative_unit" | "entity" | "event" | "proposition" | "dimension_axis" | "dimension_value" | "choice" | "route" | "ending" | "memory_chunk";
export type BranchKind = "main" | "draft" | "experiment" | "copilot" | "extraction" | "fan_fork" | "review" | "archive";
export type GraphLayer = "user_original" | "reference_canon" | "fan_story" | "extracted_candidate";
export type Visibility = "graph" | "inspector" | "hidden" | "retrieval_only";
export type EdgeOrientation = "directed" | "symmetric" | "directed_inverse";
export type EdgeTraversalDirection = "forward" | "reverse";
export type KnowledgeChangeType = "learn" | "forget" | "suspect" | "confirm" | "deny" | "misunderstand" | "correct" | "conceal" | "reveal_to" | "gain_confidence" | "lose_confidence";
export type JsonObject = Record<string, unknown>;
export type JsonPatchOperation = {
    op: string;
    path: string;
    value?: unknown;
    from?: string;
};
export type JsonPatch = JsonPatchOperation[];
export type Actor = {
    kind: "human" | "agent" | "system" | "import";
    id?: string;
    agentName?: string;
};
export type WriteOptions = {
    actor?: Actor;
    branchId?: string;
    asProposal?: boolean;
    proposal?: {
        sessionId?: string;
        title?: string;
        summary?: string;
        riskLevel?: "low" | "medium" | "high";
    };
    commitMessage?: string;
    validate?: boolean;
    runImpactAnalysis?: boolean;
};
export type NovelModules = {
    graph: boolean;
    outline: boolean;
    interactive: boolean;
    assistantHistory: boolean;
    rag: boolean;
    sourceExtraction: boolean;
    review: boolean;
};
export type NovelSummary = {
    id: string;
    schemaName: string;
    title: string;
    status: string;
    metadata: JsonObject;
    createdAt: Date;
    updatedAt: Date;
};
export type NovelStorageResult = NovelSummary & {
    mainBranchId: string;
    assistantThreadId: string;
};
export type BranchSnapshot = {
    id: string;
    name: string;
    branchKind: BranchKind;
    parentBranchId?: string;
    forkFromRevisionId?: string;
    headRevisionId?: string;
    graphLayer: GraphLayer;
    sourceWorkId?: string;
    status: string;
    props: JsonObject;
    createdAt: Date;
};
export type RevisionSnapshot = {
    id: string;
    branchId: string;
    parentRevisionId?: string;
    actorKind: string;
    actorId?: string;
    message?: string;
    changeSetId?: string;
    createdAt: Date;
};
export type ChangeSetSnapshot = {
    id: string;
    branchId: string;
    actorKind: string;
    actorId?: string;
    title?: string;
    description?: string;
    status: string;
    createdRevisionId?: string;
    createdAt: Date;
};
export type NodeSnapshot = {
    id: string;
    kind: NodeKind;
    subtype?: string;
    name: string;
    summary?: string;
    props: JsonObject;
    branchId: string;
    revisionId: string;
    roles?: Array<{
        role: string;
        importance: number;
        props: JsonObject;
    }>;
};
export type NodeSelector = {
    kinds?: NodeKind[];
    subtypes?: string[];
    rolesAny?: string[];
};
export type EdgeTypeSnapshot = {
    id: string;
    edgeType: string;
    label: string;
    description?: string;
    category: string;
    orientation: EdgeOrientation;
    inverseEdgeType?: string;
    inverseLabel?: string;
    transitivityKind: string;
    impactSemantics: string;
    impactStrength: number;
    defaultVisibility: Visibility;
    defaultRetrievalWeight: number;
    allowedSource: JsonObject;
    allowedTarget: JsonObject;
    propsSchema: JsonObject;
    uiSchema: JsonObject;
};
export type EdgeSnapshot = {
    id: string;
    branchId: string;
    sourceNodeId: string;
    targetNodeId: string;
    edgeType: string;
    label?: string;
    validityScopeId?: string;
    observedEventNodeId?: string;
    validFromEventNodeId?: string;
    validToEventNodeId?: string;
    routeNodeId?: string;
    edgeStatus: string;
    edgeOrigin: string;
    importance: number;
    retrievalWeight: number;
    visibility: Visibility;
    props: JsonObject;
};
export type EffectiveEdge = EdgeSnapshot & {
    fromNodeId: string;
    toNodeId: string;
    physicalSourceNodeId: string;
    physicalTargetNodeId: string;
    physicalEdgeType: string;
    traversalDirection: EdgeTraversalDirection;
    orientation: EdgeOrientation;
    effectiveEdgeType: string;
};
export type DimensionFilter = {
    locationNodeIds?: string[];
    locationMode?: "exact" | "descendant" | "overlap";
    timelineNodeId?: string;
    storyStart?: number;
    storyEnd?: number;
    timeMode?: "point" | "overlap" | "contains";
    customDimensions?: Array<{
        axisKey?: string;
        axisNodeId?: string;
        valueNodeIds?: string[];
        literalEquals?: unknown;
        rangeStart?: number;
        rangeEnd?: number;
        mode?: "exact" | "overlap" | "descendant";
    }>;
    routeNodeId?: string;
    edgeStatus?: string[];
};
export type GraphPreview = {
    nodes: NodeSnapshot[];
    edges: EffectiveEdge[];
};
export type ScopeSnapshot = {
    id: string;
    branchId: string;
    parentScopeId?: string;
    locationNodeId?: string;
    timelineNodeId?: string;
    storyStart?: number;
    storyEnd?: number;
    storyLabel?: string;
    props: JsonObject;
    dimensions?: ScopeDimensionBinding[];
};
export type ScopeDimensionBinding = {
    axisNodeId: string;
    valueNodeId?: string;
    literalValue?: unknown;
    rangeStart?: number;
    rangeEnd?: number;
    confidence: number;
    props: JsonObject;
};
export type EventSnapshot = {
    node: NodeSnapshot;
    eventType: string;
    granularity: string;
    scopeId?: string;
    resultSummary?: string;
    importance: number;
    tension?: number;
    props: JsonObject;
};
export type EventOutcomeSnapshot = {
    id: string;
    branchId: string;
    eventNodeId: string;
    outcomeKind: string;
    targetNodeId?: string;
    propositionNodeId?: string;
    summary: string;
    importance: number;
    visibility: Visibility;
    props: JsonObject;
};
export type StateDeltaSnapshot = {
    id: string;
    eventNodeId: string;
    targetNodeId?: string;
    targetLabel?: string;
    aspect: string;
    fromValue?: unknown;
    toValue: unknown;
    scopeId?: string;
    visibility: Visibility;
    importance: number;
};
export type KnowledgeDeltaSnapshot = {
    id: string;
    eventNodeId: string;
    characterNodeId: string;
    propositionNodeId?: string;
    changeType: KnowledgeChangeType;
    beforeState?: unknown;
    afterState: unknown;
};
export type TextDocumentSnapshot = {
    id: string;
    branchId?: string;
    ownerKind: string;
    ownerId: string;
    docKind: string;
    markdown: string;
    plainText?: string;
    astJson: JsonObject;
    contentHash?: string;
    status: string;
};
export type TextReferenceSnapshot = {
    id: string;
    textDocumentId: string;
    refKind: string;
    refId: string;
    labelSnapshot?: string;
    mentionSyntax?: string;
    occurrenceIndex: number;
    contextExcerpt?: string;
};
export type OutlineSetSnapshot = {
    id: string;
    title: string;
    description?: string;
    outlineKind: string;
    status: string;
    props: JsonObject;
};
export type ChapterOutlineSnapshot = {
    id: string;
    chapterIndex: number;
    title: string;
    summary?: string;
    props: JsonObject;
};
export type SceneOutlineSnapshot = {
    id: string;
    chapterOutlineId: string;
    sceneIndex: number;
    title: string;
    summary?: string;
    props: JsonObject;
};
export type SceneTransitionSnapshot = {
    id: string;
    fromSceneOutlineId: string;
    toSceneOutlineId: string;
    transitionType: string;
    description: string;
};
export type SceneNodeBindingSnapshot = {
    id: string;
    sceneOutlineId: string;
    nodeId: string;
    role: string;
    usage: string;
    importance: number;
    note?: string;
};
export type SceneOutcomePlanSnapshot = {
    id: string;
    sceneOutlineId: string;
    outcomeKind: string;
    summary: string;
    targetNodeId?: string;
    required: boolean;
    importance: number;
};
export type ChangeProposalSnapshot = {
    id: string;
    branchId: string;
    sessionId?: string;
    turnId?: string;
    proposalDomain: string;
    proposalKind: string;
    title?: string;
    summary?: string;
    proposedPatch: unknown;
    confidence: number;
    riskLevel: "low" | "medium" | "high";
    status: string;
    sourceAgent?: string;
    createdAt: Date;
};
export type RagCollectionSnapshot = {
    id: string;
    key: string;
    name: string;
    collectionKind: string;
    isActive: boolean;
};
export type RagItemSnapshot = {
    id: string;
    collectionId: string;
    targetKind: string;
    targetId: string;
    ownerNodeId?: string;
    scopeId?: string;
    routeNodeId?: string;
    title?: string;
    content: string;
    summary?: string;
    contentHash: string;
    importance: number;
    visibility: string;
    status: string;
};
export type RightsUsageContext = {
    purpose: "private_analysis" | "private_fan_generation" | "public_export" | "commercial_generation" | "model_training" | "cross_user_retrieval";
    allowCopyrighted?: boolean;
};
export type RecallPath = {
    startNodeId: string;
    endNodeId: string;
    effectiveEdgeIds: string[];
    matchedRuleIds?: string[];
    matchedRuleDescriptions?: string[];
    score: number;
    group?: string;
};
export type RagRecallResult = {
    items: Array<{
        ragItemId: string;
        targetKind: string;
        targetId: string;
        title?: string;
        content: string;
        summary?: string;
        score: number;
        source: "vector" | "structural" | "hybrid" | "reranker";
        provenance?: unknown[];
    }>;
    structuralPaths?: RecallPath[];
    queryLogId?: string;
};
export type AgentRunSnapshot = {
    id: string;
    agentName: string;
    runKind: string;
    status: string;
    inputDocumentId?: string;
    outputDocumentId?: string;
};
export type PlayTurnSnapshot = {
    id: string;
    sessionId: string;
    turnIndex: number;
    rawPlayerInputDocumentId?: string;
    finalResponseDocumentId?: string;
    legality: string;
    accepted: boolean;
};
