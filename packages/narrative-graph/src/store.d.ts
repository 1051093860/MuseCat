import type { Pool } from "pg";
import type { Actor, AgentRunSnapshot, BranchKind, BranchSnapshot, ChangeProposalSnapshot, ChangeSetSnapshot, ChapterOutlineSnapshot, SceneOutlineSnapshot, SceneTransitionSnapshot, SceneNodeBindingSnapshot, SceneOutcomePlanSnapshot, EdgeOrientation, EdgeSnapshot, EdgeTypeSnapshot, EffectiveEdge, EventOutcomeSnapshot, EventSnapshot, GraphLayer, GraphPreview, KnowledgeChangeType, KnowledgeDeltaSnapshot, NodeKind, NodeSelector, NodeSnapshot, NovelStorageResult, NovelSummary, OutlineSetSnapshot, PlayTurnSnapshot, RagCollectionSnapshot, RagItemSnapshot, RagRecallResult, ScopeSnapshot, StateDeltaSnapshot, TextDocumentSnapshot, TextReferenceSnapshot, Visibility, WriteOptions } from "./types.js";
export type CreateNovelStorageInput = {
    novelId?: string;
    title: string;
    modules?: Record<string, boolean>;
    metadata?: Record<string, unknown>;
};
export type OpenNovelInput = {
    novelId: string;
    branch?: string;
};
export declare function createNovelStorage(pool: Pool, input: CreateNovelStorageInput): Promise<NovelStorageResult>;
export declare function listNovels(pool: Pool): Promise<NovelSummary[]>;
export declare function migrateNovelStorage(pool: Pool, input: {
    novelId: string;
}): Promise<void>;
export declare function openNovel(pool: Pool, input: OpenNovelInput): Promise<NovelStore>;
declare class BaseRepo {
    protected readonly store: NovelStore;
    constructor(store: NovelStore);
    protected t(name: string): string;
}
export declare class NovelStore {
    readonly pool: Pool;
    readonly novelId: string;
    readonly schemaName: string;
    branchId: string;
    readonly graph: GraphApi;
    readonly scopes: ScopeApi;
    readonly events: EventApi;
    readonly outlines: OutlineApi;
    readonly interactive: InteractiveApi;
    readonly text: TextApi;
    readonly rag: RagApi;
    readonly assistant: AssistantApi;
    readonly sessions: SessionApi;
    readonly proposals: ProposalApi;
    readonly branches: BranchApi;
    readonly play: PlayApi;
    readonly memory: MemoryApi;
    readonly review: ReviewApi;
    readonly sources: SourceApi;
    readonly assets: AssetApi;
    constructor(pool: Pool, novelId: string, schemaName: string, branchId: string);
    table(name: string): string;
    getBranch(branchId?: string): Promise<BranchSnapshot>;
    branchAncestry(branchId?: string): Promise<string[]>;
    createChange(message: string | undefined, actor: Actor | undefined, branchId?: string): Promise<{
        changeSetId: string;
        revisionId: string;
    }>;
    logPatch(input: {
        changeSetId: string;
        operation: string;
        targetKind: string;
        targetId?: string;
        beforeData?: unknown;
        afterData?: unknown;
        path?: string;
    }): Promise<void>;
}
export declare class GraphApi extends BaseRepo {
    readonly nodes: {
        create: (input: {
            kind: NodeKind;
            subtype?: string;
            name: string;
            summary?: string;
            props?: Record<string, unknown>;
            roles?: Array<{
                role: string;
                importance?: number;
                props?: Record<string, unknown>;
            }>;
        }, options?: WriteOptions) => Promise<NodeSnapshot | ChangeProposalSnapshot>;
        update: (input: {
            nodeId: string;
            name?: string;
            summary?: string;
            subtype?: string;
            propsPatch?: unknown;
            props?: Record<string, unknown>;
        }, options?: WriteOptions) => Promise<NodeSnapshot | ChangeProposalSnapshot>;
        get: (nodeId: string, branchId?: string) => Promise<NodeSnapshot>;
        merge: (input: {
            sourceNodeIds: string[];
            targetNodeId?: string;
            strategy?: "keep_target" | "create_new";
            rewriteTextReferences?: boolean;
        }, options?: WriteOptions) => Promise<ChangeProposalSnapshot | ChangeSetSnapshot>;
        softDelete: (input: {
            nodeId: string;
            reason?: string;
        }, options?: WriteOptions) => Promise<ChangeSetSnapshot>;
    };
    readonly edges: {
        create: (input: {
            sourceNodeId: string;
            targetNodeId: string;
            edgeType: string;
            label?: string;
            validityScopeId?: string;
            validFromEventNodeId?: string;
            validToEventNodeId?: string;
            routeNodeId?: string;
            importance?: number;
            retrievalWeight?: number;
            visibility?: Visibility;
            props?: Record<string, unknown>;
        }, options?: WriteOptions) => Promise<EdgeSnapshot | ChangeProposalSnapshot>;
        listEffective: (input?: {
            nodeId?: string;
            direction?: "effective_out" | "effective_in" | "both";
            edgeTypes?: string[];
            includeVisibility?: Visibility[];
        }) => Promise<EffectiveEdge[]>;
    };
    readonly edgeTypes: {
        create: (input: {
            edgeType: string;
            label: string;
            description?: string;
            category: string;
            orientation: EdgeOrientation;
            inverseEdgeType?: string;
            inverseLabel?: string;
            transitivityKind?: string;
            impactSemantics?: string;
            impactStrength?: number;
            allowedSource?: NodeSelector;
            allowedTarget?: NodeSelector;
            propsSchema?: Record<string, unknown>;
            uiSchema?: Record<string, unknown>;
        }, options?: WriteOptions) => Promise<EdgeTypeSnapshot>;
        list: () => Promise<EdgeTypeSnapshot[]>;
    };
    createCharacter(input: {
        name: string;
        summary?: string;
        props?: Record<string, unknown>;
        roles?: string[];
    }, options?: WriteOptions): Promise<NodeSnapshot | ChangeProposalSnapshot>;
    createObject(input: {
        name: string;
        summary?: string;
        props?: Record<string, unknown>;
        roles?: string[];
    }, options?: WriteOptions): Promise<NodeSnapshot | ChangeProposalSnapshot>;
    createLocation(input: {
        name: string;
        summary?: string;
        props?: Record<string, unknown>;
        roles?: string[];
    }, options?: WriteOptions): Promise<NodeSnapshot | ChangeProposalSnapshot>;
    createArc(input: {
        name: string;
        summary?: string;
        props?: Record<string, unknown>;
    }, options?: WriteOptions): Promise<NodeSnapshot | ChangeProposalSnapshot>;
    createProposition(input: {
        name: string;
        summary?: string;
        subtype?: string;
        truthStatus?: string;
        certainty?: number;
        canonical?: boolean;
        props?: Record<string, unknown>;
    }, options?: WriteOptions): Promise<NodeSnapshot | ChangeProposalSnapshot>;
    createNode(input: {
        kind: NodeKind;
        subtype?: string;
        name: string;
        summary?: string;
        props?: Record<string, unknown>;
        roles?: Array<{
            role: string;
            importance?: number;
            props?: Record<string, unknown>;
        }>;
    }, options?: WriteOptions): Promise<NodeSnapshot | ChangeProposalSnapshot>;
    getNode(nodeId: string, branchId?: string): Promise<NodeSnapshot>;
    updateNode(input: {
        nodeId: string;
        name?: string;
        summary?: string;
        subtype?: string;
        propsPatch?: unknown;
        props?: Record<string, unknown>;
    }, options?: WriteOptions): Promise<NodeSnapshot | ChangeProposalSnapshot>;
    softDeleteNode(input: {
        nodeId: string;
        reason?: string;
    }, options?: WriteOptions): Promise<ChangeSetSnapshot>;
    mergeNodes(input: {
        sourceNodeIds: string[];
        targetNodeId?: string;
        strategy?: "keep_target" | "create_new";
        rewriteTextReferences?: boolean;
    }, options?: WriteOptions): Promise<ChangeProposalSnapshot | ChangeSetSnapshot>;
    createEdgeType(input: {
        edgeType: string;
        label: string;
        description?: string;
        category: string;
        orientation: EdgeOrientation;
        inverseEdgeType?: string;
        inverseLabel?: string;
        transitivityKind?: string;
        impactSemantics?: string;
        impactStrength?: number;
        allowedSource?: NodeSelector;
        allowedTarget?: NodeSelector;
        propsSchema?: Record<string, unknown>;
        uiSchema?: Record<string, unknown>;
    }, options?: WriteOptions): Promise<EdgeTypeSnapshot>;
    listEdgeTypes(): Promise<EdgeTypeSnapshot[]>;
    createEdge(input: {
        sourceNodeId: string;
        targetNodeId: string;
        edgeType: string;
        label?: string;
        validityScopeId?: string;
        validFromEventNodeId?: string;
        validToEventNodeId?: string;
        routeNodeId?: string;
        importance?: number;
        retrievalWeight?: number;
        visibility?: Visibility;
        props?: Record<string, unknown>;
    }, options?: WriteOptions): Promise<EdgeSnapshot | ChangeProposalSnapshot>;
    edgeById(edgeId: string): Promise<EdgeSnapshot>;
    edgeFromRow(r: any): EdgeSnapshot;
    listEffectiveEdges(input?: {
        nodeId?: string;
        direction?: "effective_out" | "effective_in" | "both";
        edgeTypes?: string[];
        includeVisibility?: Visibility[];
    }): Promise<EffectiveEdge[]>;
    preview(input?: {
        nodeKinds?: NodeKind[];
        edgeTypes?: string[];
        minImportance?: number;
        includePinned?: boolean;
    }): Promise<GraphPreview>;
    private changeSet;
}
export declare class TextApi extends BaseRepo {
    create(input: {
        ownerKind: string;
        ownerId: string;
        docKind: string;
        markdown: string;
        branchId?: string;
    }, options?: WriteOptions): Promise<TextDocumentSnapshot>;
    updateMarkdown(input: {
        textDocumentId: string;
        markdown: string;
    }, _options?: WriteOptions): Promise<TextDocumentSnapshot>;
    get(id: string): Promise<TextDocumentSnapshot>;
    findReferences(input: {
        refKind: "node" | "outline" | "source_chunk" | "asset";
        refId: string;
    }): Promise<TextReferenceSnapshot[]>;
    rewriteReference(input: {
        oldRefKind: string;
        oldRefId: string;
        newRefKind: string;
        newRefId: string;
        updateLabel?: boolean;
    }, options?: WriteOptions): Promise<ChangeSetSnapshot>;
    private reindexReferences;
    private changeSet;
}
export declare class ScopeApi extends BaseRepo {
    create(input: {
        parentScopeId?: string;
        locationNodeId?: string;
        timelineNodeId?: string;
        storyStart?: number;
        storyEnd?: number;
        storyLabel?: string;
        dimensions?: Array<{
            axisNodeId?: string;
            axisKey?: string;
            valueNodeId?: string;
            literalValue?: unknown;
            rangeStart?: number;
            rangeEnd?: number;
        }>;
        props?: Record<string, unknown>;
    }, options?: WriteOptions): Promise<ScopeSnapshot>;
    resolve(input: {
        scopeId: string;
    }): Promise<ScopeSnapshot>;
    createDimensionAxis(input: {
        key: string;
        name?: string;
        props?: Record<string, unknown>;
    }, options?: WriteOptions): Promise<NodeSnapshot | ChangeProposalSnapshot>;
    createDimensionValue(input: {
        name: string;
        axisNodeId?: string;
        props?: Record<string, unknown>;
    }, options?: WriteOptions): Promise<NodeSnapshot | ChangeProposalSnapshot>;
}
export declare class EventApi extends BaseRepo {
    create(input: {
        title: string;
        summary?: string;
        eventType: string;
        granularity?: string;
        scopeId?: string;
        importance?: number;
        tension?: number;
        markdown?: string;
    }, options?: WriteOptions): Promise<EventSnapshot | ChangeProposalSnapshot>;
    updateMarkdown(input: {
        eventNodeId: string;
        markdown: string;
        docKind?: string;
    }, options?: WriteOptions): Promise<TextDocumentSnapshot>;
    addOutcome(input: {
        eventNodeId: string;
        outcomeKind: string;
        summary: string;
        targetNodeId?: string;
        propositionNodeId?: string;
        importance?: number;
        visibility?: Visibility;
        props?: Record<string, unknown>;
    }, options?: WriteOptions): Promise<EventOutcomeSnapshot>;
    addStateDelta(input: {
        eventNodeId: string;
        targetNodeId?: string;
        targetLabel?: string;
        aspect: string;
        fromValue?: unknown;
        toValue: unknown;
        scopeId?: string;
        visibility?: Visibility;
        importance?: number;
    }, options?: WriteOptions): Promise<StateDeltaSnapshot>;
    addKnowledgeDelta(input: {
        eventNodeId: string;
        characterNodeId: string;
        propositionNodeId?: string;
        changeType: KnowledgeChangeType;
        beforeState?: unknown;
        afterState: unknown;
    }, options?: WriteOptions): Promise<KnowledgeDeltaSnapshot>;
    compose(input: {
        parentEventNodeId: string;
        childEventNodeIds: string[];
        relation?: string;
    }, options?: WriteOptions): Promise<{
        ids: string[];
    }>;
}
export declare class OutlineApi extends BaseRepo {
    readonly chapters: {
        create: (input: {
            outlineSetId: string;
            chapterIndex: number;
            title: string;
            summary?: string;
            chapterPurpose?: string;
            tone?: string;
            pacing?: string;
            openingIntent?: string;
            closingIntent?: string;
            constraints?: string[];
        }, options?: WriteOptions) => Promise<ChapterOutlineSnapshot>;
        update: (input: {
            chapterOutlineId: string;
            summary?: string;
            props?: Record<string, unknown>;
        }, options?: WriteOptions) => Promise<void>;
        createFull: (input: {
            outlineSetId: string;
            chapter: any;
            scenes: Array<any>;
            transitions?: Array<any>;
        }, options?: WriteOptions) => Promise<ChapterOutlineSnapshot>;
    };
    readonly scenes: {
        create: (input: {
            chapterOutlineId: string;
            sceneIndex: number;
            title: string;
            summary?: string;
            sceneType?: string;
            scenePurpose?: string;
            locationHint?: string;
            timeHint?: string;
            atmosphere?: string;
            sensoryFocus?: string[];
            povHint?: string;
            conflict?: string;
            emotionalBeat?: string;
            entryState?: string;
            exitState?: string;
            generationNotes?: string[];
        }, options?: WriteOptions) => Promise<SceneOutlineSnapshot>;
        bindNode: (input: {
            sceneOutlineId: string;
            nodeId: string;
            role: string;
            usage?: string;
            importance?: number;
            recallPolicy?: Record<string, unknown>;
            note?: string;
        }, options?: WriteOptions) => Promise<SceneNodeBindingSnapshot>;
        addOutcome: (input: {
            sceneOutlineId: string;
            outcomeKind: string;
            summary: string;
            targetNodeId?: string;
            required?: boolean;
            importance?: number;
            suggestedGraphEffect?: Record<string, unknown>;
        }, options?: WriteOptions) => Promise<SceneOutcomePlanSnapshot>;
    };
    readonly transitions: {
        create: (input: {
            chapterOutlineId: string;
            fromSceneOutlineId: string;
            toSceneOutlineId: string;
            transitionType: string;
            description: string;
            triggerHint?: string;
            continuityNotes?: string[];
            forbiddenJumps?: string[];
        }, options?: WriteOptions) => Promise<SceneTransitionSnapshot>;
    };
    createSet(input: {
        title: string;
        description?: string;
        outlineKind?: string;
    }, options?: WriteOptions): Promise<OutlineSetSnapshot>;
    createChapter(input: {
        outlineSetId: string;
        chapterIndex: number;
        title: string;
        summary?: string;
        chapterPurpose?: string;
        tone?: string;
        pacing?: string;
        openingIntent?: string;
        closingIntent?: string;
        constraints?: string[];
    }, options?: WriteOptions): Promise<ChapterOutlineSnapshot>;
    updateChapter(input: {
        chapterOutlineId: string;
        summary?: string;
        props?: Record<string, unknown>;
    }, options?: WriteOptions): Promise<void>;
    createScene(input: {
        chapterOutlineId: string;
        sceneIndex: number;
        title: string;
        summary?: string;
        sceneType?: string;
        scenePurpose?: string;
        locationHint?: string;
        timeHint?: string;
        atmosphere?: string;
        sensoryFocus?: string[];
        povHint?: string;
        conflict?: string;
        emotionalBeat?: string;
        entryState?: string;
        exitState?: string;
        generationNotes?: string[];
    }, options?: WriteOptions): Promise<SceneOutlineSnapshot>;
    createTransition(input: {
        chapterOutlineId: string;
        fromSceneOutlineId: string;
        toSceneOutlineId: string;
        transitionType: string;
        description: string;
        triggerHint?: string;
        continuityNotes?: string[];
        forbiddenJumps?: string[];
    }, options?: WriteOptions): Promise<SceneTransitionSnapshot>;
    bindSceneNode(input: {
        sceneOutlineId: string;
        nodeId: string;
        role: string;
        usage?: string;
        importance?: number;
        recallPolicy?: Record<string, unknown>;
        note?: string;
    }, options?: WriteOptions): Promise<SceneNodeBindingSnapshot>;
    addSceneOutcome(input: {
        sceneOutlineId: string;
        outcomeKind: string;
        summary: string;
        targetNodeId?: string;
        required?: boolean;
        importance?: number;
        suggestedGraphEffect?: Record<string, unknown>;
    }, options?: WriteOptions): Promise<SceneOutcomePlanSnapshot>;
    createFullChapter(input: {
        outlineSetId: string;
        chapter: any;
        scenes: Array<any>;
        transitions?: Array<any>;
    }, options?: WriteOptions): Promise<ChapterOutlineSnapshot>;
}
export declare class InteractiveApi extends BaseRepo {
    createChapterOverlay(input: {
        baseChapterOutlineId: string;
        interactionMode: string;
        chapterRuntimeGoal?: string;
        allowedPlayerFreedom?: string;
        failForwardPolicy?: string;
        globalDirectorConstraints?: string[];
    }, options?: WriteOptions): Promise<{
        id: string;
    }>;
    createSceneOverlay(input: {
        baseSceneOutlineId: string;
        availableActions?: unknown[];
        idleHandling?: unknown;
        explorationTargets?: unknown[];
        exitConditions?: unknown[];
    }, options?: WriteOptions): Promise<{
        id: string;
    }>;
    createChoicePoint(input: {
        sceneOverlayId?: string;
        prompt: string;
        choiceMode?: string;
        choiceNodeId?: string;
    }, options?: WriteOptions): Promise<{
        id: string;
    }>;
    addChoiceOption(input: {
        choicePointId: string;
        label: string;
        description?: string;
        condition?: unknown;
        effects?: unknown[];
        nextSceneId?: string;
        nextRouteNodeId?: string;
        optionNodeId?: string;
    }, options?: WriteOptions): Promise<{
        id: string;
    }>;
    addDirectorRule(input: {
        interactiveChapterOverlayId?: string;
        sceneOverlayId?: string;
        transitionId?: string;
        name: string;
        priority?: number;
        trigger?: unknown;
        action?: unknown;
        cooldownSeconds?: number;
        maxFireCount?: number;
        targetEventNodeId?: string;
    }, options?: WriteOptions): Promise<{
        id: string;
    }>;
    addEventEntryVariant(input: {
        eventNodeId: string;
        variantKey: string;
        label: string;
        entryMode: string;
        summary: string;
        condition?: unknown;
        cuePlan?: unknown[];
        reactionPlan?: unknown;
        preservesAgency?: boolean;
    }, options?: WriteOptions): Promise<{
        id: string;
    }>;
}
export declare class ProposalApi extends BaseRepo {
    create(input: {
        sessionId?: string;
        turnId?: string;
        proposalDomain: string;
        proposalKind: string;
        title?: string;
        summary?: string;
        proposedPatch: unknown;
        confidence?: number;
        riskLevel?: "low" | "medium" | "high";
        sourceAgent?: string;
        sourceRef?: string;
    }): Promise<ChangeProposalSnapshot>;
    decide(input: {
        proposalId: string;
        decision: string;
        reason?: string;
        revisionRequest?: string;
    }): Promise<{
        id: string;
    }>;
    apply(input: {
        proposalId: string;
        message?: string;
    }): Promise<ChangeSetSnapshot>;
    private changeSet;
}
export declare class SessionApi extends BaseRepo {
    start(input: {
        sessionKind: string;
        title?: string;
        primaryAgent?: string;
        userIntent?: string;
        applyPolicy?: string;
        branchId?: string;
    }): Promise<{
        id: string;
        branchId: string;
        sessionKind: string;
    }>;
    addTurn(input: {
        sessionId: string;
        speaker: string;
        agentName?: string;
        userMessage?: string;
        agentMessage?: string;
        interpretedIntent?: unknown;
        extractedCandidates?: unknown;
    }): Promise<{
        id: string;
        turnIndex: any;
    }>;
}
export declare class AssistantApi extends BaseRepo {
    readonly thread: {
        get: () => Promise<{
            id: string;
        }>;
    };
    readonly messages: {
        add: (input: {
            sessionId?: string;
            branchId?: string;
            role: string;
            agentName?: string;
            content?: string;
            contentJson?: unknown;
            relatedRunId?: string;
            relatedProposalId?: string;
            relatedChangeSetId?: string;
            relatedIssueId?: string;
        }) => Promise<{
            id: string;
            messageIndex: any;
        }>;
    };
    readonly runs: {
        start: (input: {
            sessionId?: string;
            playTurnId?: string;
            branchId?: string;
            agentName: string;
            runKind: string;
            modelName?: string;
            modelParams?: Record<string, unknown>;
            input?: {
                markdown?: string;
                json?: unknown;
            };
        }) => Promise<AgentRunSnapshot>;
        logContext: (input: {
            runId: string;
            snapshotKind: string;
            contextSummary?: string;
            contextJson?: unknown;
            includedNodeIds?: string[];
            includedEdgeIds?: string[];
            includedTextDocumentIds?: string[];
            includedMemoryChunkIds?: string[];
            rightsFilter?: unknown;
        }) => Promise<void>;
        logToolCall: (input: {
            runId: string;
            toolName: string;
            inputJson?: unknown;
            outputJson?: unknown;
            status?: string;
        }) => Promise<void>;
        finish: (input: {
            runId: string;
            output?: {
                markdown?: string;
                json?: unknown;
            };
            tokenUsage?: unknown;
            costEstimate?: unknown;
        }) => Promise<AgentRunSnapshot>;
    };
    getThread(): Promise<{
        id: string;
    }>;
    addMessage(input: {
        sessionId?: string;
        branchId?: string;
        role: string;
        agentName?: string;
        content?: string;
        contentJson?: unknown;
        relatedRunId?: string;
        relatedProposalId?: string;
        relatedChangeSetId?: string;
        relatedIssueId?: string;
    }): Promise<{
        id: string;
        messageIndex: any;
    }>;
    startRun(input: {
        sessionId?: string;
        playTurnId?: string;
        branchId?: string;
        agentName: string;
        runKind: string;
        modelName?: string;
        modelParams?: Record<string, unknown>;
        input?: {
            markdown?: string;
            json?: unknown;
        };
    }): Promise<AgentRunSnapshot>;
    logContext(input: {
        runId: string;
        snapshotKind: string;
        contextSummary?: string;
        contextJson?: unknown;
        includedNodeIds?: string[];
        includedEdgeIds?: string[];
        includedTextDocumentIds?: string[];
        includedMemoryChunkIds?: string[];
        rightsFilter?: unknown;
    }): Promise<void>;
    logToolCall(input: {
        runId: string;
        toolName: string;
        inputJson?: unknown;
        outputJson?: unknown;
        status?: string;
    }): Promise<void>;
    finishRun(input: {
        runId: string;
        output?: {
            markdown?: string;
            json?: unknown;
        };
        tokenUsage?: unknown;
        costEstimate?: unknown;
    }): Promise<AgentRunSnapshot>;
}
export declare class RagApi extends BaseRepo {
    readonly collections: {
        ensure: (input: {
            key: string;
            name: string;
            collectionKind: string;
            defaultPolicy?: Record<string, unknown>;
        }) => Promise<RagCollectionSnapshot>;
    };
    readonly jobs: {
        createEmbeddingJob: (input: {
            ragItemId: string;
            priority?: number;
        }) => Promise<{
            id: string;
        }>;
        nextPending: (input?: {
            limit?: number;
        }) => Promise<any>;
    };
    ensureCollection(input: {
        key: string;
        name: string;
        collectionKind: string;
        defaultPolicy?: Record<string, unknown>;
    }): Promise<RagCollectionSnapshot>;
    upsertItem(input: {
        collectionKey: string;
        targetKind: string;
        targetId: string;
        title?: string;
        content: string;
        summary?: string;
        ownerNodeId?: string;
        scopeId?: string;
        routeNodeId?: string;
        importance?: number;
        rightsProfileId?: string;
        provenance?: unknown[];
        metadata?: Record<string, unknown>;
    }, options?: WriteOptions): Promise<RagItemSnapshot>;
    getItem(id: string): Promise<RagItemSnapshot>;
    markStale(input: {
        targetKind: string;
        targetId: string;
        reason?: string;
    }): Promise<void>;
    createEmbeddingJob(input: {
        ragItemId: string;
        priority?: number;
    }): Promise<{
        id: string;
    }>;
    nextPendingJobs(input?: {
        limit?: number;
    }): Promise<any>;
    upsertEmbedding(input: {
        ragItemId: string;
        modelKey: string;
        dimensions: number;
        embedding: number[];
        contentHash: string;
    }): Promise<{
        ragItemId: string;
        dimensions: number;
    }>;
    vectorSearch(input: {
        collectionKeys?: string[];
        embedding: number[];
        dimensions?: number;
        topK?: number;
        filters?: {
            ownerNodeId?: string;
            scopeId?: string;
            routeNodeId?: string;
            status?: string[];
        };
    }): Promise<RagRecallResult>;
    hybridRecall(input: {
        profileKey: string;
        queryText?: string;
        queryEmbedding?: number[];
        startNodeIds?: string[];
        context?: {
            characterNodeId?: string;
            scopeId?: string;
            routeNodeId?: string;
        };
        topK?: number;
        structuralMaxDepth?: number;
        agentRunId?: string;
    }): Promise<RagRecallResult>;
}
export declare class MemoryApi extends BaseRepo {
    readonly characters: {
        upsertChunk: (input: {
            characterNodeId: string;
            content: string;
            summary?: string;
            scopeId?: string;
            routeNodeId?: string;
            memoryStageKey?: string;
            memoryKind?: string;
            sourceEventIds?: string[];
            sourceNodeIds?: string[];
            sourceEdgeIds?: string[];
            validFromEventNodeId?: string;
            validToEventNodeId?: string;
        }, options?: WriteOptions) => Promise<{
            id: string;
        }>;
        search: (input: {
            characterNodeId: string;
            queryEmbedding: number[];
            scopeId?: string;
            routeNodeId?: string;
            topK?: number;
        }) => Promise<RagRecallResult>;
        markStaleByImpact: (_input: {
            impactRunId: string;
        }) => Promise<void>;
    };
    upsertCharacterChunk(input: {
        characterNodeId: string;
        content: string;
        summary?: string;
        scopeId?: string;
        routeNodeId?: string;
        memoryStageKey?: string;
        memoryKind?: string;
        sourceEventIds?: string[];
        sourceNodeIds?: string[];
        sourceEdgeIds?: string[];
        validFromEventNodeId?: string;
        validToEventNodeId?: string;
    }, options?: WriteOptions): Promise<{
        id: string;
    }>;
    searchCharacter(input: {
        characterNodeId: string;
        queryEmbedding: number[];
        scopeId?: string;
        routeNodeId?: string;
        topK?: number;
    }): Promise<RagRecallResult>;
    markStaleByImpact(_input: {
        impactRunId: string;
    }): Promise<void>;
}
export declare class BranchApi extends BaseRepo {
    getCurrent(): Promise<BranchSnapshot>;
    list(): Promise<BranchSnapshot[]>;
    fork(input: {
        fromBranchId?: string;
        name: string;
        branchKind: BranchKind;
        graphLayer?: GraphLayer;
        sourceWorkId?: string;
        actor?: Actor;
    }): Promise<BranchSnapshot>;
    diff(input: {
        sourceBranchId: string;
        targetBranchId: string;
    }): Promise<{
        sourceBranchId: string;
        targetBranchId: string;
        items: never[];
    }>;
    createMergeRequest(input: {
        sourceBranchId: string;
        targetBranchId: string;
        title: string;
        mergeStrategy?: string;
    }): Promise<{
        id: string;
    }>;
    applyMerge(input: {
        mergeRequestId: string;
        acceptedDiffItemIds: string[];
        message?: string;
    }): Promise<ChangeSetSnapshot>;
}
export declare class PlayApi extends BaseRepo {
    start(input: {
        branchId: string;
        controlledCharacterNodeId: string;
        mode?: string;
        currentScopeId?: string;
        currentLocationNodeId?: string;
    }): Promise<{
        id: string;
        branchId: string;
        sessionKind: string;
    }>;
    addTurn(input: {
        sessionId: string;
        controlledCharacterNodeId?: string;
        rawPlayerInputMarkdown: string;
        currentScopeId?: string;
        currentSceneOutlineId?: string;
        currentEventNodeId?: string;
        runtimeStateBefore?: unknown;
    }): Promise<PlayTurnSnapshot>;
    finishTurn(input: {
        playTurnId: string;
        normalizedAction?: unknown;
        legality?: string;
        legalityReason?: string;
        accepted?: boolean;
        finalResponseMarkdown: string;
        runtimeStateAfter?: unknown;
    }): Promise<PlayTurnSnapshot>;
}
export declare class ReviewApi extends BaseRepo {
    readonly impact: {
        run: (input: {
            changeSetId: string;
            profileKey?: string;
        }) => Promise<{
            id: string;
        }>;
    };
    readonly validation: {
        run: (input: {
            changeSetId?: string;
            runKind?: string;
            checkedScope?: unknown;
        }) => Promise<{
            id: string;
        }>;
    };
    readonly issues: {
        list: (input?: {
            status?: string[];
            severity?: string[];
            branchId?: string;
        }) => Promise<any>;
        createDecision: (input: {
            issueId: string;
            decision: string;
            reason?: string;
            data?: unknown;
        }) => Promise<{
            id: string;
        }>;
    };
    runImpact(input: {
        changeSetId: string;
        profileKey?: string;
    }): Promise<{
        id: string;
    }>;
    runValidation(input: {
        changeSetId?: string;
        runKind?: string;
        checkedScope?: unknown;
    }): Promise<{
        id: string;
    }>;
    listIssues(input?: {
        status?: string[];
        severity?: string[];
        branchId?: string;
    }): Promise<any>;
    createIssueDecision(input: {
        issueId: string;
        decision: string;
        reason?: string;
        data?: unknown;
    }): Promise<{
        id: string;
    }>;
}
export declare class SourceApi extends BaseRepo {
    readonly extraction: {
        createBranch: (input: {
            sourceWorkId: string;
            baseBranchId: string;
            name: string;
        }) => Promise<BranchSnapshot>;
        startRun: (input: {
            sourceWorkId: string;
            baseBranchId: string;
            workingBranchId: string;
            runKind: string;
            targetGraphLayer?: string;
        }) => Promise<{
            id: string;
        }>;
        addCandidate: (input: {
            extractionRunId: string;
            candidateKind: string;
            proposedData: unknown;
            confidence?: number;
            provenance?: unknown[];
            rightsProfileId?: string;
        }) => Promise<{
            id: string;
        }>;
        applyCandidate: (input: {
            candidateId: string;
        }) => Promise<ChangeSetSnapshot>;
    };
    createRightsProfile(input: {
        name: string;
        rightsStatus: string;
        allowedOperations: string[];
        restrictions?: string[];
        licenseScope?: unknown;
        evidenceRefs?: unknown[];
        expiresAt?: string;
    }): Promise<{
        id: string;
    }>;
    createWork(input: {
        title: string;
        authorName?: string;
        language?: string;
        sourceKind?: string;
        copyrightStatus?: string;
        rightsProfileId?: string;
    }): Promise<{
        id: string;
    }>;
    addChapter(input: {
        sourceWorkId: string;
        chapterIndex: number;
        title?: string;
        text: string;
        copyrightStatus?: string;
        rightsProfileId?: string;
    }): Promise<{
        id: string;
        chunkId: string;
    }>;
    createExtractionBranch(input: {
        sourceWorkId: string;
        baseBranchId: string;
        name: string;
    }): Promise<BranchSnapshot>;
    startExtractionRun(input: {
        sourceWorkId: string;
        baseBranchId: string;
        workingBranchId: string;
        runKind: string;
        targetGraphLayer?: string;
    }): Promise<{
        id: string;
    }>;
    addExtractionCandidate(input: {
        extractionRunId: string;
        candidateKind: string;
        proposedData: unknown;
        confidence?: number;
        provenance?: unknown[];
        rightsProfileId?: string;
    }): Promise<{
        id: string;
    }>;
    applyExtractionCandidate(input: {
        candidateId: string;
    }): Promise<ChangeSetSnapshot>;
}
export declare class AssetApi extends BaseRepo {
    create(input: {
        assetKind: string;
        title?: string;
        mimeType: string;
        storageKey: string;
        metadata?: unknown;
        rightsProfileId?: string;
    }): Promise<{
        id: string;
    }>;
    reference(input: {
        assetId: string;
        targetKind: string;
        targetId: string;
        role?: string;
        props?: unknown;
    }): Promise<{
        id: string;
    }>;
}
export {};
