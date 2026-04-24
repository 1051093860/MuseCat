import type { Pool } from "pg";
import { q, table, withTransaction, vectorLiteral, embeddingTableName } from "./postgres/sql.js";
import { CATALOG_SCHEMA, initializeCatalog, makeNovelSchemaName, migrateNovelSchema, seedDefaults } from "./postgres/migrations.js";
import { uuid, sha256 } from "./utils/id.js";
import { contentHash, markdownToPlainText, parseMarkdownReferences } from "./utils/markdown.js";
import type {
  Actor,
  AgentRunSnapshot,
  BranchKind,
  BranchSnapshot,
  ChangeProposalSnapshot,
  ChangeSetSnapshot,
  ChapterOutlineSnapshot,
  SceneOutlineSnapshot,
  SceneTransitionSnapshot,
  SceneNodeBindingSnapshot,
  SceneOutcomePlanSnapshot,
  EdgeOrientation,
  EdgeSnapshot,
  EdgeTypeSnapshot,
  EffectiveEdge,
  EventOutcomeSnapshot,
  EventSnapshot,
  GraphLayer,
  GraphPreview,
  KnowledgeChangeType,
  KnowledgeDeltaSnapshot,
  NodeKind,
  NodeSelector,
  NodeSnapshot,
  NovelStorageResult,
  NovelSummary,
  OutlineSetSnapshot,
  PlayTurnSnapshot,
  RagCollectionSnapshot,
  RagItemSnapshot,
  RagRecallResult,
  ScopeSnapshot,
  StateDeltaSnapshot,
  TextDocumentSnapshot,
  TextReferenceSnapshot,
  Visibility,
  WriteOptions,
} from "./types.js";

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

function rowDate(v: unknown): Date {
  return v instanceof Date ? v : new Date(String(v));
}

function camelBranch(row: any): BranchSnapshot {
  return {
    id: row.id,
    name: row.name,
    branchKind: row.branch_kind,
    parentBranchId: row.parent_branch_id ?? undefined,
    forkFromRevisionId: row.fork_from_revision_id ?? undefined,
    headRevisionId: row.head_revision_id ?? undefined,
    graphLayer: row.graph_layer,
    sourceWorkId: row.source_work_id ?? undefined,
    status: row.status,
    props: row.props ?? {},
    createdAt: rowDate(row.created_at),
  };
}

function actorParts(actor?: Actor): { kind: string; id?: string } {
  if (!actor) return { kind: "system" };
  return { kind: actor.kind, id: actor.id ?? actor.agentName };
}

function jsonb(value: unknown): string {
  return JSON.stringify(value ?? null);
}

function nullableJsonb(value: unknown): string | null {
  return value === undefined || value === null ? null : JSON.stringify(value);
}

export async function createNovelStorage(pool: Pool, input: CreateNovelStorageInput): Promise<NovelStorageResult> {
  await initializeCatalog(pool);
  const novelId = input.novelId ?? uuid();
  const schemaName = makeNovelSchemaName(novelId);
  await q(pool, `INSERT INTO ${table(CATALOG_SCHEMA, "novel_registry")}(id, schema_name, title, metadata) VALUES ($1,$2,$3,$4)
    ON CONFLICT (id) DO UPDATE SET title=excluded.title, updated_at=now()`, [novelId, schemaName, input.title, jsonb(input.metadata ?? {})]);
  await migrateNovelSchema(pool, schemaName);

  const branchId = uuid();
  const threadId = uuid();
  await q(pool, `INSERT INTO ${table(schemaName, "story_branch")}(id,name,branch_kind,graph_layer,status) VALUES ($1,'main','main','user_original','active') ON CONFLICT(name) DO NOTHING`, [branchId]);
  const br = await q(pool, `SELECT id FROM ${table(schemaName, "story_branch")} WHERE name='main' LIMIT 1`);
  const mainBranchId = br.rows[0]?.id ?? branchId;
  await q(pool, `INSERT INTO ${table(schemaName, "assistant_thread")}(id,title,default_branch_id) VALUES ($1,'小说助手历史',$2) ON CONFLICT DO NOTHING`, [threadId, mainBranchId]);
  const th = await q(pool, `SELECT id FROM ${table(schemaName, "assistant_thread")} LIMIT 1`);
  const assistantThreadId = th.rows[0]?.id ?? threadId;
  await seedDefaults(pool, schemaName, mainBranchId, assistantThreadId);

  const registry = await q(pool, `SELECT * FROM ${table(CATALOG_SCHEMA, "novel_registry")} WHERE id=$1`, [novelId]);
  const r = registry.rows[0];
  return {
    id: r.id,
    schemaName: r.schema_name,
    title: r.title,
    status: r.status,
    metadata: r.metadata ?? {},
    createdAt: rowDate(r.created_at),
    updatedAt: rowDate(r.updated_at),
    mainBranchId,
    assistantThreadId,
  };
}

export async function listNovels(pool: Pool): Promise<NovelSummary[]> {
  await initializeCatalog(pool);
  const res = await q(pool, `SELECT * FROM ${table(CATALOG_SCHEMA, "novel_registry")} ORDER BY created_at DESC`);
  return res.rows.map((r: any) => ({
    id: r.id,
    schemaName: r.schema_name,
    title: r.title,
    status: r.status,
    metadata: r.metadata ?? {},
    createdAt: rowDate(r.created_at),
    updatedAt: rowDate(r.updated_at),
  }));
}

export async function migrateNovelStorage(pool: Pool, input: { novelId: string }): Promise<void> {
  await initializeCatalog(pool);
  const reg = await q(pool, `SELECT schema_name FROM ${table(CATALOG_SCHEMA, "novel_registry")} WHERE id=$1`, [input.novelId]);
  if (!reg.rows[0]) throw new Error(`Novel not found: ${input.novelId}`);
  await migrateNovelSchema(pool, reg.rows[0].schema_name);
}

export async function openNovel(pool: Pool, input: OpenNovelInput): Promise<NovelStore> {
  await initializeCatalog(pool);
  const reg = await q(pool, `SELECT * FROM ${table(CATALOG_SCHEMA, "novel_registry")} WHERE id=$1`, [input.novelId]);
  if (!reg.rows[0]) throw new Error(`Novel not found: ${input.novelId}`);
  const schemaName = reg.rows[0].schema_name;
  await migrateNovelSchema(pool, schemaName);
  const branchName = input.branch ?? "main";
  const br = await q(pool, `SELECT * FROM ${table(schemaName, "story_branch")} WHERE name=$1 OR id::text=$1 LIMIT 1`, [branchName]);
  if (!br.rows[0]) throw new Error(`Branch not found: ${branchName}`);
  return new NovelStore(pool, input.novelId, schemaName, br.rows[0].id);
}

class BaseRepo {
  constructor(protected readonly store: NovelStore) {}
  protected t(name: string): string { return table(this.store.schemaName, name); }
}

export class NovelStore {
  public readonly graph: GraphApi;
  public readonly scopes: ScopeApi;
  public readonly events: EventApi;
  public readonly outlines: OutlineApi;
  public readonly interactive: InteractiveApi;
  public readonly text: TextApi;
  public readonly rag: RagApi;
  public readonly assistant: AssistantApi;
  public readonly sessions: SessionApi;
  public readonly proposals: ProposalApi;
  public readonly branches: BranchApi;
  public readonly play: PlayApi;
  public readonly memory: MemoryApi;
  public readonly review: ReviewApi;
  public readonly sources: SourceApi;
  public readonly assets: AssetApi;

  constructor(public readonly pool: Pool, public readonly novelId: string, public readonly schemaName: string, public branchId: string) {
    this.graph = new GraphApi(this);
    this.scopes = new ScopeApi(this);
    this.events = new EventApi(this);
    this.outlines = new OutlineApi(this);
    this.interactive = new InteractiveApi(this);
    this.text = new TextApi(this);
    this.rag = new RagApi(this);
    this.assistant = new AssistantApi(this);
    this.sessions = new SessionApi(this);
    this.proposals = new ProposalApi(this);
    this.branches = new BranchApi(this);
    this.play = new PlayApi(this);
    this.memory = new MemoryApi(this);
    this.review = new ReviewApi(this);
    this.sources = new SourceApi(this);
    this.assets = new AssetApi(this);
  }

  table(name: string): string { return table(this.schemaName, name); }

  async getBranch(branchId = this.branchId): Promise<BranchSnapshot> {
    const res = await q(this.pool, `SELECT * FROM ${this.table("story_branch")} WHERE id=$1`, [branchId]);
    if (!res.rows[0]) throw new Error(`Branch not found: ${branchId}`);
    return camelBranch(res.rows[0]);
  }

  async branchAncestry(branchId = this.branchId): Promise<string[]> {
    const ids: string[] = [];
    let current: string | undefined = branchId;
    while (current) {
      const res: any = await q(this.pool, `SELECT id,parent_branch_id FROM ${this.table("story_branch")} WHERE id=$1`, [current]);
      const row: any = res.rows[0];
      if (!row) break;
      ids.push(row.id);
      current = row.parent_branch_id ?? undefined;
    }
    return ids;
  }

  async createChange(message: string | undefined, actor: Actor | undefined, branchId = this.branchId): Promise<{ changeSetId: string; revisionId: string }> {
    const { kind, id: actorId } = actorParts(actor);
    const current = await q(this.pool, `SELECT head_revision_id FROM ${this.table("story_branch")} WHERE id=$1`, [branchId]);
    const parentRevisionId = current.rows[0]?.head_revision_id ?? null;
    const changeSetId = uuid();
    const revisionId = uuid();
    await q(this.pool, `INSERT INTO ${this.table("change_set")}(id, branch_id, actor_kind, actor_id, title, status) VALUES ($1,$2,$3,$4,$5,'applied')`, [changeSetId, branchId, kind, actorId, message]);
    await q(this.pool, `INSERT INTO ${this.table("revision")}(id, branch_id, parent_revision_id, actor_kind, actor_id, message, change_set_id) VALUES ($1,$2,$3,$4,$5,$6,$7)`, [revisionId, branchId, parentRevisionId, kind, actorId, message, changeSetId]);
    await q(this.pool, `UPDATE ${this.table("story_branch")} SET head_revision_id=$1 WHERE id=$2`, [revisionId, branchId]);
    await q(this.pool, `UPDATE ${this.table("change_set")} SET created_revision_id=$1 WHERE id=$2`, [revisionId, changeSetId]);
    return { changeSetId, revisionId };
  }

  async logPatch(input: { changeSetId: string; operation: string; targetKind: string; targetId?: string; beforeData?: unknown; afterData?: unknown; path?: string }): Promise<void> {
    await q(this.pool, `INSERT INTO ${this.table("graph_patch")}(id, change_set_id, operation, target_kind, target_id, before_data, after_data, path) VALUES ($1,$2,$3,$4,$5,$6,$7,$8)`, [uuid(), input.changeSetId, input.operation, input.targetKind, input.targetId ?? null, nullableJsonb(input.beforeData), nullableJsonb(input.afterData), input.path ?? null]);
  }
}

export class GraphApi extends BaseRepo {
  public readonly nodes = {
    create: this.createNode.bind(this),
    update: this.updateNode.bind(this),
    get: this.getNode.bind(this),
    merge: this.mergeNodes.bind(this),
    softDelete: this.softDeleteNode.bind(this),
  };
  public readonly edges = {
    create: this.createEdge.bind(this),
    listEffective: this.listEffectiveEdges.bind(this),
  };
  public readonly edgeTypes = {
    create: this.createEdgeType.bind(this),
    list: this.listEdgeTypes.bind(this),
  };

  createCharacter(input: { name: string; summary?: string; props?: Record<string, unknown>; roles?: string[] }, options?: WriteOptions): Promise<NodeSnapshot | ChangeProposalSnapshot> {
    return this.createNode({ kind: "entity", subtype: "character", ...input, roles: input.roles?.map(role => ({ role })) }, options);
  }
  createObject(input: { name: string; summary?: string; props?: Record<string, unknown>; roles?: string[] }, options?: WriteOptions): Promise<NodeSnapshot | ChangeProposalSnapshot> { return this.createNode({ kind: "entity", subtype: "object", ...input, roles: input.roles?.map(role => ({ role })) }, options); }
  createLocation(input: { name: string; summary?: string; props?: Record<string, unknown>; roles?: string[] }, options?: WriteOptions): Promise<NodeSnapshot | ChangeProposalSnapshot> { return this.createNode({ kind: "entity", subtype: "location", ...input, roles: input.roles?.map(role => ({ role })) }, options); }
  createArc(input: { name: string; summary?: string; props?: Record<string, unknown> }, options?: WriteOptions): Promise<NodeSnapshot | ChangeProposalSnapshot> { return this.createNode({ kind: "arc", ...input }, options); }
  createProposition(input: { name: string; summary?: string; subtype?: string; truthStatus?: string; certainty?: number; canonical?: boolean; props?: Record<string, unknown> }, options?: WriteOptions): Promise<NodeSnapshot | ChangeProposalSnapshot> {
    return this.createNode({ kind: "proposition", subtype: input.subtype ?? "fact", name: input.name, summary: input.summary, props: input.props ?? {} }, options).then(async (n: any) => {
      if ("proposedPatch" in n) return n;
      await q(this.store.pool, `INSERT INTO ${this.t("proposition_detail")}(node_id, subtype, truth_status, certainty, canonical, props) VALUES ($1,$2,$3,$4,$5,$6) ON CONFLICT(node_id) DO UPDATE SET subtype=excluded.subtype, truth_status=excluded.truth_status, certainty=excluded.certainty, canonical=excluded.canonical, props=excluded.props`, [n.id, input.subtype ?? "fact", input.truthStatus ?? "unknown", input.certainty ?? null, input.canonical ?? false, jsonb(input.props ?? {})]);
      return n;
    });
  }

  async createNode(input: { kind: NodeKind; subtype?: string; name: string; summary?: string; props?: Record<string, unknown>; roles?: Array<{ role: string; importance?: number; props?: Record<string, unknown> }> }, options?: WriteOptions): Promise<NodeSnapshot | ChangeProposalSnapshot> {
    if (options?.asProposal) {
      return this.store.proposals.create({ proposalDomain: "story_graph", proposalKind: "create_node", title: options.proposal?.title ?? `Create ${input.kind}: ${input.name}`, summary: options.proposal?.summary, proposedPatch: { nodes: [input] }, confidence: 0.8, riskLevel: options.proposal?.riskLevel ?? "low", sessionId: options.proposal?.sessionId, sourceAgent: options.actor?.agentName });
    }
    const branchId = options?.branchId ?? this.store.branchId;
    const change = await this.store.createChange(options?.commitMessage ?? `Create node ${input.name}`, options?.actor, branchId);
    const nodeId = uuid();
    const versionId = uuid();
    await q(this.store.pool, `INSERT INTO ${this.t("node")}(id, kind, created_branch_id, created_revision_id) VALUES ($1,$2,$3,$4)`, [nodeId, input.kind, branchId, change.revisionId]);
    await q(this.store.pool, `INSERT INTO ${this.t("node_version")}(id, node_id, branch_id, revision_id, subtype, name, summary, props) VALUES ($1,$2,$3,$4,$5,$6,$7,$8)`, [versionId, nodeId, branchId, change.revisionId, input.subtype ?? null, input.name, input.summary ?? null, jsonb(input.props ?? {})]);
    const roles = input.roles ?? [];
    for (const r of roles) {
      await q(this.store.pool, `INSERT INTO ${this.t("node_role")}(id, branch_id, node_id, role, importance, props, created_revision_id) VALUES ($1,$2,$3,$4,$5,$6,$7)`, [uuid(), branchId, nodeId, r.role, r.importance ?? 0.5, jsonb(r.props ?? {}), change.revisionId]);
    }
    await this.store.logPatch({ changeSetId: change.changeSetId, operation: "create", targetKind: "node", targetId: nodeId, afterData: input });
    return { id: nodeId, kind: input.kind, subtype: input.subtype, name: input.name, summary: input.summary, props: input.props ?? {}, branchId, revisionId: change.revisionId, roles: roles.map(r => ({ role: r.role, importance: r.importance ?? 0.5, props: r.props ?? {} })) };
  }

  async getNode(nodeId: string, branchId = this.store.branchId): Promise<NodeSnapshot> {
    const ancestry = await this.store.branchAncestry(branchId);
    const res = await q(this.store.pool, `SELECT n.id,n.kind,nv.* FROM ${this.t("node")} n JOIN ${this.t("node_version")} nv ON nv.node_id=n.id WHERE n.id=$1 AND nv.branch_id = ANY($2::uuid[]) ORDER BY array_position($2::uuid[], nv.branch_id), nv.created_at DESC LIMIT 1`, [nodeId, ancestry]);
    if (!res.rows[0]) throw new Error(`Node not found: ${nodeId}`);
    const row: any = res.rows[0];
    const roles = await q(this.store.pool, `SELECT role, importance, props FROM ${this.t("node_role")} WHERE node_id=$1 AND branch_id = ANY($2::uuid[]) AND deleted_revision_id IS NULL`, [nodeId, ancestry]);
    return { id: row.node_id, kind: row.kind, subtype: row.subtype ?? undefined, name: row.name, summary: row.summary ?? undefined, props: row.props ?? {}, branchId: row.branch_id, revisionId: row.revision_id, roles: roles.rows.map((r: any) => ({ role: r.role, importance: r.importance, props: r.props ?? {} })) };
  }

  async updateNode(input: { nodeId: string; name?: string; summary?: string; subtype?: string; propsPatch?: unknown; props?: Record<string, unknown> }, options?: WriteOptions): Promise<NodeSnapshot | ChangeProposalSnapshot> {
    if (options?.asProposal) return this.store.proposals.create({ proposalDomain: "story_graph", proposalKind: "update_node", title: options.proposal?.title ?? "Update node", proposedPatch: input, riskLevel: options.proposal?.riskLevel ?? "medium", sessionId: options.proposal?.sessionId, sourceAgent: options.actor?.agentName });
    const before = await this.getNode(input.nodeId, options?.branchId ?? this.store.branchId);
    const branchId = options?.branchId ?? this.store.branchId;
    const change = await this.store.createChange(options?.commitMessage ?? `Update node ${before.name}`, options?.actor, branchId);
    const next = { subtype: input.subtype ?? before.subtype, name: input.name ?? before.name, summary: input.summary ?? before.summary, props: input.props ?? before.props };
    await q(this.store.pool, `INSERT INTO ${this.t("node_version")}(id,node_id,branch_id,revision_id,subtype,name,summary,props) VALUES ($1,$2,$3,$4,$5,$6,$7,$8)`, [uuid(), input.nodeId, branchId, change.revisionId, next.subtype ?? null, next.name, next.summary ?? null, jsonb(next.props)]);
    await this.store.logPatch({ changeSetId: change.changeSetId, operation: "update", targetKind: "node", targetId: input.nodeId, beforeData: before, afterData: next });
    return this.getNode(input.nodeId, branchId);
  }

  async softDeleteNode(input: { nodeId: string; reason?: string }, options?: WriteOptions): Promise<ChangeSetSnapshot> {
    const branchId = options?.branchId ?? this.store.branchId;
    const change = await this.store.createChange(options?.commitMessage ?? `Delete node ${input.nodeId}`, options?.actor, branchId);
    await q(this.store.pool, `INSERT INTO ${this.t("branch_tombstone")}(id, branch_id, target_kind, target_id, deleted_revision_id, reason) VALUES ($1,$2,'node',$3,$4,$5)`, [uuid(), branchId, input.nodeId, change.revisionId, input.reason ?? null]);
    await this.store.logPatch({ changeSetId: change.changeSetId, operation: "soft_delete", targetKind: "node", targetId: input.nodeId, afterData: { reason: input.reason } });
    return this.changeSet(change.changeSetId);
  }

  async mergeNodes(input: { sourceNodeIds: string[]; targetNodeId?: string; strategy?: "keep_target" | "create_new"; rewriteTextReferences?: boolean }, options?: WriteOptions): Promise<ChangeProposalSnapshot | ChangeSetSnapshot> {
    return this.store.proposals.create({ proposalDomain: "story_graph", proposalKind: "merge_nodes", title: options?.proposal?.title ?? "合并节点", summary: "节点合并需要人工确认，当前生成待执行提案。", proposedPatch: input, riskLevel: "medium", sourceAgent: options?.actor?.agentName });
  }

  async createEdgeType(input: { edgeType: string; label: string; description?: string; category: string; orientation: EdgeOrientation; inverseEdgeType?: string; inverseLabel?: string; transitivityKind?: string; impactSemantics?: string; impactStrength?: number; allowedSource?: NodeSelector; allowedTarget?: NodeSelector; propsSchema?: Record<string, unknown>; uiSchema?: Record<string, unknown> }, options?: WriteOptions): Promise<EdgeTypeSnapshot> {
    const branchId = options?.branchId ?? null;
    const id = uuid();
    await q(this.store.pool, `INSERT INTO ${this.t("edge_type_definition")}(id,branch_id,edge_type,label,description,category,orientation,inverse_edge_type,inverse_label,transitivity_kind,impact_semantics,impact_strength,allowed_source,allowed_target,props_schema,ui_schema) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16)`, [id, branchId, input.edgeType, input.label, input.description ?? null, input.category, input.orientation, input.inverseEdgeType ?? null, input.inverseLabel ?? null, input.transitivityKind ?? "none", input.impactSemantics ?? "context", input.impactStrength ?? 0.5, jsonb(input.allowedSource ?? {}), jsonb(input.allowedTarget ?? {}), jsonb(input.propsSchema ?? {}), jsonb(input.uiSchema ?? {})]);
    return (await this.listEdgeTypes()).find(e => e.id === id)!;
  }

  async listEdgeTypes(): Promise<EdgeTypeSnapshot[]> {
    const res = await q(this.store.pool, `SELECT * FROM ${this.t("edge_type_definition")} WHERE deleted_revision_id IS NULL AND is_active=true ORDER BY is_system DESC, edge_type ASC`);
    return res.rows.map((r: any) => ({ id: r.id, edgeType: r.edge_type, label: r.label, description: r.description ?? undefined, category: r.category, orientation: r.orientation, inverseEdgeType: r.inverse_edge_type ?? undefined, inverseLabel: r.inverse_label ?? undefined, transitivityKind: r.transitivity_kind, impactSemantics: r.impact_semantics, impactStrength: r.impact_strength, defaultVisibility: r.default_visibility, defaultRetrievalWeight: r.default_retrieval_weight, allowedSource: r.allowed_source ?? {}, allowedTarget: r.allowed_target ?? {}, propsSchema: r.props_schema ?? {}, uiSchema: r.ui_schema ?? {} }));
  }

  async createEdge(input: { sourceNodeId: string; targetNodeId: string; edgeType: string; label?: string; validityScopeId?: string; validFromEventNodeId?: string; validToEventNodeId?: string; routeNodeId?: string; importance?: number; retrievalWeight?: number; visibility?: Visibility; props?: Record<string, unknown> }, options?: WriteOptions): Promise<EdgeSnapshot | ChangeProposalSnapshot> {
    if (options?.asProposal) return this.store.proposals.create({ proposalDomain: "story_graph", proposalKind: "create_edge", title: options.proposal?.title ?? `Create edge ${input.edgeType}`, proposedPatch: { edges: [input] }, riskLevel: options.proposal?.riskLevel ?? "low", sessionId: options.proposal?.sessionId, sourceAgent: options.actor?.agentName });
    const branchId = options?.branchId ?? this.store.branchId;
    const change = await this.store.createChange(options?.commitMessage ?? `Create edge ${input.edgeType}`, options?.actor, branchId);
    const id = uuid();
    await q(this.store.pool, `INSERT INTO ${this.t("edge")}(id,branch_id,source_node_id,target_node_id,edge_type,label,validity_scope_id,valid_from_event_node_id,valid_to_event_node_id,route_node_id,importance,retrieval_weight,visibility,props,created_revision_id) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15)`, [id, branchId, input.sourceNodeId, input.targetNodeId, input.edgeType, input.label ?? null, input.validityScopeId ?? null, input.validFromEventNodeId ?? null, input.validToEventNodeId ?? null, input.routeNodeId ?? null, input.importance ?? 0.5, input.retrievalWeight ?? 1.0, input.visibility ?? "graph", jsonb(input.props ?? {}), change.revisionId]);
    await this.store.logPatch({ changeSetId: change.changeSetId, operation: "create", targetKind: "edge", targetId: id, afterData: input });
    return this.edgeById(id);
  }

  async edgeById(edgeId: string): Promise<EdgeSnapshot> {
    const res = await q(this.store.pool, `SELECT * FROM ${this.t("edge")} WHERE id=$1`, [edgeId]);
    if (!res.rows[0]) throw new Error(`Edge not found: ${edgeId}`);
    return this.edgeFromRow(res.rows[0]);
  }

  edgeFromRow(r: any): EdgeSnapshot {
    return { id: r.id, branchId: r.branch_id, sourceNodeId: r.source_node_id, targetNodeId: r.target_node_id, edgeType: r.edge_type, label: r.label ?? undefined, validityScopeId: r.validity_scope_id ?? undefined, observedEventNodeId: r.observed_event_node_id ?? undefined, validFromEventNodeId: r.valid_from_event_node_id ?? undefined, validToEventNodeId: r.valid_to_event_node_id ?? undefined, routeNodeId: r.route_node_id ?? undefined, edgeStatus: r.edge_status, edgeOrigin: r.edge_origin, importance: r.importance, retrievalWeight: r.retrieval_weight, visibility: r.visibility, props: r.props ?? {} };
  }

  async listEffectiveEdges(input: { nodeId?: string; direction?: "effective_out" | "effective_in" | "both"; edgeTypes?: string[]; includeVisibility?: Visibility[] } = {}): Promise<EffectiveEdge[]> {
    const ancestry = await this.store.branchAncestry();
    const params: unknown[] = [ancestry];
    let where = `e.branch_id = ANY($1::uuid[]) AND e.deleted_revision_id IS NULL`;
    if (input.nodeId) { params.push(input.nodeId); where += ` AND (e.source_node_id=$${params.length} OR e.target_node_id=$${params.length})`; }
    if (input.edgeTypes?.length) { params.push(input.edgeTypes); where += ` AND e.edge_type = ANY($${params.length}::text[])`; }
    if (input.includeVisibility?.length) { params.push(input.includeVisibility); where += ` AND e.visibility = ANY($${params.length}::text[])`; }
    const res = await q(this.store.pool, `SELECT e.*, etd.orientation, etd.inverse_edge_type, etd.inverse_label, etd.label AS type_label FROM ${this.t("edge")} e LEFT JOIN ${this.t("edge_type_definition")} etd ON etd.edge_type=e.edge_type WHERE ${where}`, params);
    const out: EffectiveEdge[] = [];
    for (const r of res.rows as any[]) {
      const edge = this.edgeFromRow(r);
      const orientation: EdgeOrientation = r.orientation ?? "directed";
      const pushForward = !input.nodeId || edge.sourceNodeId === input.nodeId || input.direction === "effective_in" || input.direction === "both";
      const pushReverse = !input.nodeId || edge.targetNodeId === input.nodeId || input.direction === "effective_in" || input.direction === "both";
      if (pushForward && (!input.nodeId || edge.sourceNodeId === input.nodeId || input.direction !== "effective_out")) {
        out.push({ ...edge, fromNodeId: edge.sourceNodeId, toNodeId: edge.targetNodeId, physicalSourceNodeId: edge.sourceNodeId, physicalTargetNodeId: edge.targetNodeId, physicalEdgeType: edge.edgeType, traversalDirection: "forward", orientation, effectiveEdgeType: edge.edgeType });
      }
      if (pushReverse && (orientation === "symmetric" || orientation === "directed_inverse")) {
        const reverseType = orientation === "symmetric" ? edge.edgeType : (r.inverse_edge_type ?? `${edge.edgeType}_inverse`);
        out.push({ ...edge, edgeType: reverseType, label: r.inverse_label ?? edge.label, fromNodeId: edge.targetNodeId, toNodeId: edge.sourceNodeId, physicalSourceNodeId: edge.sourceNodeId, physicalTargetNodeId: edge.targetNodeId, physicalEdgeType: edge.edgeType, traversalDirection: "reverse", orientation, effectiveEdgeType: reverseType });
      }
    }
    return out;
  }

  async preview(input: { nodeKinds?: NodeKind[]; edgeTypes?: string[]; minImportance?: number; includePinned?: boolean } = {}): Promise<GraphPreview> {
    const ancestry = await this.store.branchAncestry();
    const params: unknown[] = [ancestry];
    let nodeWhere = `nv.branch_id = ANY($1::uuid[])`;
    if (input.nodeKinds?.length) { params.push(input.nodeKinds); nodeWhere += ` AND n.kind = ANY($${params.length}::text[])`; }
    const nodesRes = await q(this.store.pool, `SELECT DISTINCT ON (n.id) n.id,n.kind,nv.* FROM ${this.t("node")} n JOIN ${this.t("node_version")} nv ON nv.node_id=n.id WHERE ${nodeWhere} ORDER BY n.id, array_position($1::uuid[], nv.branch_id), nv.created_at DESC LIMIT 500`, params);
    const nodes = await Promise.all(nodesRes.rows.map((r: any) => this.getNode(r.node_id)));
    const edges = await this.listEffectiveEdges({ edgeTypes: input.edgeTypes, includeVisibility: ["graph", "inspector"] });
    return { nodes, edges: edges.filter(e => (input.minImportance == null || e.importance >= input.minImportance)) };
  }

  private async changeSet(id: string): Promise<ChangeSetSnapshot> {
    const res = await q(this.store.pool, `SELECT * FROM ${this.t("change_set")} WHERE id=$1`, [id]);
    const r: any = res.rows[0];
    return { id: r.id, branchId: r.branch_id, actorKind: r.actor_kind, actorId: r.actor_id ?? undefined, title: r.title ?? undefined, description: r.description ?? undefined, status: r.status, createdRevisionId: r.created_revision_id ?? undefined, createdAt: rowDate(r.created_at) };
  }
}

export class TextApi extends BaseRepo {
  async create(input: { ownerKind: string; ownerId: string; docKind: string; markdown: string; branchId?: string }, options?: WriteOptions): Promise<TextDocumentSnapshot> {
    const id = uuid();
    const branchId = input.branchId ?? options?.branchId ?? this.store.branchId;
    const plain = markdownToPlainText(input.markdown);
    const hash = contentHash(input.markdown);
    await q(this.store.pool, `INSERT INTO ${this.t("text_document")}(id,branch_id,owner_kind,owner_id,doc_kind,markdown,plain_text,content_hash,created_revision_id) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)`, [id, branchId, input.ownerKind, input.ownerId, input.docKind, input.markdown, plain, hash, null]);
    await this.reindexReferences(id, input.markdown);
    return this.get(id);
  }
  async updateMarkdown(input: { textDocumentId: string; markdown: string }, _options?: WriteOptions): Promise<TextDocumentSnapshot> {
    const plain = markdownToPlainText(input.markdown);
    const hash = contentHash(input.markdown);
    await q(this.store.pool, `UPDATE ${this.t("text_document")} SET markdown=$2, plain_text=$3, content_hash=$4, updated_at=now() WHERE id=$1`, [input.textDocumentId, input.markdown, plain, hash]);
    await this.reindexReferences(input.textDocumentId, input.markdown);
    return this.get(input.textDocumentId);
  }
  async get(id: string): Promise<TextDocumentSnapshot> {
    const res = await q(this.store.pool, `SELECT * FROM ${this.t("text_document")} WHERE id=$1`, [id]);
    const r: any = res.rows[0];
    if (!r) throw new Error(`Text document not found: ${id}`);
    return { id: r.id, branchId: r.branch_id ?? undefined, ownerKind: r.owner_kind, ownerId: r.owner_id, docKind: r.doc_kind, markdown: r.markdown, plainText: r.plain_text ?? undefined, astJson: r.ast_json ?? {}, contentHash: r.content_hash ?? undefined, status: r.status };
  }
  async findReferences(input: { refKind: "node" | "outline" | "source_chunk" | "asset"; refId: string }): Promise<TextReferenceSnapshot[]> {
    const res = await q(this.store.pool, `SELECT * FROM ${this.t("text_reference")} WHERE ref_kind=$1 AND ref_id=$2 ORDER BY created_at`, [input.refKind, input.refId]);
    return res.rows.map((r: any) => ({ id: r.id, textDocumentId: r.text_document_id, refKind: r.ref_kind, refId: r.ref_id, labelSnapshot: r.label_snapshot ?? undefined, mentionSyntax: r.mention_syntax ?? undefined, occurrenceIndex: r.occurrence_index, contextExcerpt: r.context_excerpt ?? undefined }));
  }
  async rewriteReference(input: { oldRefKind: string; oldRefId: string; newRefKind: string; newRefId: string; updateLabel?: boolean }, options?: WriteOptions): Promise<ChangeSetSnapshot> {
    const refs = await q(this.store.pool, `SELECT DISTINCT text_document_id FROM ${this.t("text_reference")} WHERE ref_kind=$1 AND ref_id=$2`, [input.oldRefKind, input.oldRefId]);
    const change = await this.store.createChange(options?.commitMessage ?? "Rewrite text references", options?.actor, options?.branchId ?? this.store.branchId);
    for (const row of refs.rows as any[]) {
      const doc = await this.get(row.text_document_id);
      const markdown = doc.markdown.replaceAll(`(${input.oldRefKind}:${input.oldRefId})`, `(${input.newRefKind}:${input.newRefId})`);
      await this.updateMarkdown({ textDocumentId: doc.id, markdown });
      await this.store.logPatch({ changeSetId: change.changeSetId, operation: "update", targetKind: "text_document", targetId: doc.id, beforeData: doc, afterData: { markdown } });
    }
    return this.changeSet(change.changeSetId);
  }
  private async reindexReferences(textDocumentId: string, markdown: string): Promise<void> {
    await q(this.store.pool, `DELETE FROM ${this.t("text_reference")} WHERE text_document_id=$1`, [textDocumentId]);
    for (const ref of parseMarkdownReferences(markdown)) {
      await q(this.store.pool, `INSERT INTO ${this.t("text_reference")}(id,text_document_id,ref_kind,ref_id,label_snapshot,mention_syntax,occurrence_index,context_excerpt) VALUES ($1,$2,$3,$4,$5,$6,$7,$8)`, [uuid(), textDocumentId, ref.refKind, ref.refId, ref.label, ref.syntax, ref.occurrenceIndex, ref.contextExcerpt]);
    }
  }
  private async changeSet(id: string): Promise<ChangeSetSnapshot> { const r: any = (await q(this.store.pool, `SELECT * FROM ${this.t("change_set")} WHERE id=$1`, [id])).rows[0]; return { id: r.id, branchId: r.branch_id, actorKind: r.actor_kind, actorId: r.actor_id ?? undefined, title: r.title ?? undefined, description: r.description ?? undefined, status: r.status, createdRevisionId: r.created_revision_id ?? undefined, createdAt: rowDate(r.created_at) }; }
}

export class ScopeApi extends BaseRepo {
  async create(input: { parentScopeId?: string; locationNodeId?: string; timelineNodeId?: string; storyStart?: number; storyEnd?: number; storyLabel?: string; dimensions?: Array<{ axisNodeId?: string; axisKey?: string; valueNodeId?: string; literalValue?: unknown; rangeStart?: number; rangeEnd?: number }>; props?: Record<string, unknown> }, options?: WriteOptions): Promise<ScopeSnapshot> {
    const branchId = options?.branchId ?? this.store.branchId;
    const id = uuid();
    await q(this.store.pool, `INSERT INTO ${this.t("scope")}(id,branch_id,parent_scope_id,location_node_id,timeline_node_id,story_start,story_end,story_label,props) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)`, [id, branchId, input.parentScopeId ?? null, input.locationNodeId ?? null, input.timelineNodeId ?? null, input.storyStart ?? null, input.storyEnd ?? null, input.storyLabel ?? null, jsonb(input.props ?? {})]);
    for (const d of input.dimensions ?? []) {
      const axisId = d.axisNodeId ?? (await this.store.graph.createNode({ kind: "dimension_axis", name: d.axisKey ?? "dimension" }) as NodeSnapshot).id;
      await q(this.store.pool, `INSERT INTO ${this.t("scope_dimension_binding")}(scope_id,axis_node_id,value_node_id,literal_value,range_start,range_end) VALUES ($1,$2,$3,$4,$5,$6)`, [id, axisId, d.valueNodeId ?? null, nullableJsonb(d.literalValue), d.rangeStart ?? null, d.rangeEnd ?? null]);
    }
    return this.resolve({ scopeId: id });
  }
  async resolve(input: { scopeId: string }): Promise<ScopeSnapshot> {
    const res = await q(this.store.pool, `SELECT * FROM ${this.t("scope")} WHERE id=$1`, [input.scopeId]);
    const r: any = res.rows[0]; if (!r) throw new Error(`Scope not found: ${input.scopeId}`);
    const dims = await q(this.store.pool, `SELECT * FROM ${this.t("scope_dimension_binding")} WHERE scope_id=$1`, [input.scopeId]);
    return { id: r.id, branchId: r.branch_id, parentScopeId: r.parent_scope_id ?? undefined, locationNodeId: r.location_node_id ?? undefined, timelineNodeId: r.timeline_node_id ?? undefined, storyStart: r.story_start == null ? undefined : Number(r.story_start), storyEnd: r.story_end == null ? undefined : Number(r.story_end), storyLabel: r.story_label ?? undefined, props: r.props ?? {}, dimensions: dims.rows.map((d: any) => ({ axisNodeId: d.axis_node_id, valueNodeId: d.value_node_id ?? undefined, literalValue: d.literal_value ?? undefined, rangeStart: d.range_start == null ? undefined : Number(d.range_start), rangeEnd: d.range_end == null ? undefined : Number(d.range_end), confidence: d.confidence, props: d.props ?? {} })) };
  }
  createDimensionAxis(input: { key: string; name?: string; props?: Record<string, unknown> }, options?: WriteOptions): Promise<NodeSnapshot | ChangeProposalSnapshot> { return this.store.graph.nodes.create({ kind: "dimension_axis", name: input.name ?? input.key, props: { key: input.key, ...(input.props ?? {}) } }, options); }
  createDimensionValue(input: { name: string; axisNodeId?: string; props?: Record<string, unknown> }, options?: WriteOptions): Promise<NodeSnapshot | ChangeProposalSnapshot> { return this.store.graph.nodes.create({ kind: "dimension_value", name: input.name, props: { axisNodeId: input.axisNodeId, ...(input.props ?? {}) } }, options); }
}

export class EventApi extends BaseRepo {
  async create(input: { title: string; summary?: string; eventType: string; granularity?: string; scopeId?: string; importance?: number; tension?: number; markdown?: string }, options?: WriteOptions): Promise<EventSnapshot | ChangeProposalSnapshot> {
    const node = await this.store.graph.nodes.create({ kind: "event", subtype: input.eventType, name: input.title, summary: input.summary }, options) as any;
    if ("proposedPatch" in node) return node;
    await q(this.store.pool, `INSERT INTO ${this.t("event_frame")}(node_id,branch_id,event_type,granularity,scope_id,result_summary,importance,tension) VALUES ($1,$2,$3,$4,$5,$6,$7,$8)`, [node.id, options?.branchId ?? this.store.branchId, input.eventType, input.granularity ?? "scene", input.scopeId ?? null, input.summary ?? null, input.importance ?? 0.5, input.tension ?? null]);
    if (input.markdown) await this.updateMarkdown({ eventNodeId: node.id, markdown: input.markdown });
    return { node, eventType: input.eventType, granularity: input.granularity ?? "scene", scopeId: input.scopeId, resultSummary: input.summary, importance: input.importance ?? 0.5, tension: input.tension, props: {} };
  }
  updateMarkdown(input: { eventNodeId: string; markdown: string; docKind?: string }, options?: WriteOptions): Promise<TextDocumentSnapshot> { return this.store.text.create({ ownerKind: "event_frame", ownerId: input.eventNodeId, docKind: input.docKind ?? "description", markdown: input.markdown }, options); }
  async addOutcome(input: { eventNodeId: string; outcomeKind: string; summary: string; targetNodeId?: string; propositionNodeId?: string; importance?: number; visibility?: Visibility; props?: Record<string, unknown> }, options?: WriteOptions): Promise<EventOutcomeSnapshot> {
    const id = uuid(); const branchId = options?.branchId ?? this.store.branchId; const change = await this.store.createChange(options?.commitMessage ?? "Add event outcome", options?.actor, branchId);
    await q(this.store.pool, `INSERT INTO ${this.t("event_outcome")}(id,branch_id,event_node_id,outcome_kind,target_node_id,proposition_node_id,summary,importance,visibility,props,created_revision_id) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)`, [id, branchId, input.eventNodeId, input.outcomeKind, input.targetNodeId ?? null, input.propositionNodeId ?? null, input.summary, input.importance ?? 0.5, input.visibility ?? "graph", jsonb(input.props ?? {}), change.revisionId]);
    return { id, branchId, eventNodeId: input.eventNodeId, outcomeKind: input.outcomeKind, targetNodeId: input.targetNodeId, propositionNodeId: input.propositionNodeId, summary: input.summary, importance: input.importance ?? 0.5, visibility: input.visibility ?? "graph", props: input.props ?? {} };
  }
  async addStateDelta(input: { eventNodeId: string; targetNodeId?: string; targetLabel?: string; aspect: string; fromValue?: unknown; toValue: unknown; scopeId?: string; visibility?: Visibility; importance?: number }, options?: WriteOptions): Promise<StateDeltaSnapshot> {
    const id = uuid(); const branchId = options?.branchId ?? this.store.branchId; const change = await this.store.createChange(options?.commitMessage ?? "Add state delta", options?.actor, branchId);
    await q(this.store.pool, `INSERT INTO ${this.t("event_state_delta")}(id,branch_id,event_node_id,target_node_id,target_label,aspect,from_value,to_value,scope_id,visibility,importance,created_revision_id) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)`, [id, branchId, input.eventNodeId, input.targetNodeId ?? null, input.targetLabel ?? null, input.aspect, input.fromValue ?? null, input.toValue, input.scopeId ?? null, input.visibility ?? "inspector", input.importance ?? 0.5, change.revisionId]);
    return { id, eventNodeId: input.eventNodeId, targetNodeId: input.targetNodeId, targetLabel: input.targetLabel, aspect: input.aspect, fromValue: input.fromValue, toValue: input.toValue, scopeId: input.scopeId, visibility: input.visibility ?? "inspector", importance: input.importance ?? 0.5 };
  }
  async addKnowledgeDelta(input: { eventNodeId: string; characterNodeId: string; propositionNodeId?: string; changeType: KnowledgeChangeType; beforeState?: unknown; afterState: unknown }, options?: WriteOptions): Promise<KnowledgeDeltaSnapshot> {
    const id = uuid(); const branchId = options?.branchId ?? this.store.branchId; const change = await this.store.createChange(options?.commitMessage ?? "Add knowledge delta", options?.actor, branchId);
    await q(this.store.pool, `INSERT INTO ${this.t("event_knowledge_delta")}(id,branch_id,event_node_id,character_node_id,proposition_node_id,change_type,before_state,after_state,created_revision_id) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)`, [id, branchId, input.eventNodeId, input.characterNodeId, input.propositionNodeId ?? null, input.changeType, input.beforeState ?? null, input.afterState, change.revisionId]);
    return { id, eventNodeId: input.eventNodeId, characterNodeId: input.characterNodeId, propositionNodeId: input.propositionNodeId, changeType: input.changeType, beforeState: input.beforeState, afterState: input.afterState };
  }
  async compose(input: { parentEventNodeId: string; childEventNodeIds: string[]; relation?: string }, options?: WriteOptions): Promise<{ ids: string[] }> {
    const ids: string[] = []; const branchId = options?.branchId ?? this.store.branchId; const change = await this.store.createChange(options?.commitMessage ?? "Compose events", options?.actor, branchId);
    let order = 0; for (const child of input.childEventNodeIds) { const id = uuid(); ids.push(id); await q(this.store.pool, `INSERT INTO ${this.t("event_composition")}(id,branch_id,parent_event_node_id,child_event_node_id,relation,order_index,created_revision_id) VALUES ($1,$2,$3,$4,$5,$6,$7)`, [id, branchId, input.parentEventNodeId, child, input.relation ?? "contains_detail", order++, change.revisionId]); }
    return { ids };
  }
}

export class OutlineApi extends BaseRepo {
  public readonly chapters = {
    create: this.createChapter.bind(this),
    update: this.updateChapter.bind(this),
    createFull: this.createFullChapter.bind(this),
  };
  public readonly scenes = {
    create: this.createScene.bind(this),
    bindNode: this.bindSceneNode.bind(this),
    addOutcome: this.addSceneOutcome.bind(this),
  };
  public readonly transitions = {
    create: this.createTransition.bind(this),
  };
  async createSet(input: { title: string; description?: string; outlineKind?: string }, options?: WriteOptions): Promise<OutlineSetSnapshot> {
    const id = uuid(); const branchId = options?.branchId ?? this.store.branchId;
    await q(this.store.pool, `INSERT INTO ${this.t("outline_set")}(id,branch_id,title,description,outline_kind) VALUES ($1,$2,$3,$4,$5)`, [id, branchId, input.title, input.description ?? null, input.outlineKind ?? "default"]);
    return { id, title: input.title, description: input.description, outlineKind: input.outlineKind ?? "default", status: "active", props: {} };
  }
  async createChapter(input: { outlineSetId: string; chapterIndex: number; title: string; summary?: string; chapterPurpose?: string; tone?: string; pacing?: string; openingIntent?: string; closingIntent?: string; constraints?: string[] }, options?: WriteOptions): Promise<ChapterOutlineSnapshot> {
    const id = uuid(); const branchId = options?.branchId ?? this.store.branchId; const change = await this.store.createChange(options?.commitMessage ?? `Create chapter ${input.title}`, options?.actor, branchId);
    await q(this.store.pool, `INSERT INTO ${this.t("chapter_outline")}(id,branch_id,outline_set_id,chapter_index,title,summary,chapter_purpose,tone,pacing,opening_intent,closing_intent,constraints,created_revision_id) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13)`, [id, branchId, input.outlineSetId, input.chapterIndex, input.title, input.summary ?? null, input.chapterPurpose ?? null, input.tone ?? null, input.pacing ?? null, input.openingIntent ?? null, input.closingIntent ?? null, jsonb(input.constraints ?? []), change.revisionId]);
    return { id, chapterIndex: input.chapterIndex, title: input.title, summary: input.summary, props: {} };
  }
  async updateChapter(input: { chapterOutlineId: string; summary?: string; props?: Record<string, unknown> }, options?: WriteOptions): Promise<void> {
    await q(this.store.pool, `UPDATE ${this.t("chapter_outline")} SET summary=coalesce($2, summary), props=coalesce($3, props) WHERE id=$1`, [input.chapterOutlineId, input.summary ?? null, input.props ?? null]);
  }
  async createScene(input: { chapterOutlineId: string; sceneIndex: number; title: string; summary?: string; sceneType?: string; scenePurpose?: string; locationHint?: string; timeHint?: string; atmosphere?: string; sensoryFocus?: string[]; povHint?: string; conflict?: string; emotionalBeat?: string; entryState?: string; exitState?: string; generationNotes?: string[] }, options?: WriteOptions): Promise<SceneOutlineSnapshot> {
    const id = uuid(); const branchId = options?.branchId ?? this.store.branchId; const change = await this.store.createChange(options?.commitMessage ?? `Create scene ${input.title}`, options?.actor, branchId);
    await q(this.store.pool, `INSERT INTO ${this.t("scene_outline")}(id,branch_id,chapter_outline_id,scene_index,title,summary,scene_type,scene_purpose,location_hint,time_hint,atmosphere,sensory_focus,pov_hint,conflict,emotional_beat,entry_state,exit_state,generation_notes,created_revision_id) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19)`, [id, branchId, input.chapterOutlineId, input.sceneIndex, input.title, input.summary ?? null, input.sceneType ?? null, input.scenePurpose ?? null, input.locationHint ?? null, input.timeHint ?? null, input.atmosphere ?? null, jsonb(input.sensoryFocus ?? []), input.povHint ?? null, input.conflict ?? null, input.emotionalBeat ?? null, input.entryState ?? null, input.exitState ?? null, jsonb(input.generationNotes ?? []), change.revisionId]);
    return { id, chapterOutlineId: input.chapterOutlineId, sceneIndex: input.sceneIndex, title: input.title, summary: input.summary, props: {} };
  }
  async createTransition(input: { chapterOutlineId: string; fromSceneOutlineId: string; toSceneOutlineId: string; transitionType: string; description: string; triggerHint?: string; continuityNotes?: string[]; forbiddenJumps?: string[] }, options?: WriteOptions): Promise<SceneTransitionSnapshot> {
    const id = uuid(); const branchId = options?.branchId ?? this.store.branchId; const change = await this.store.createChange(options?.commitMessage ?? "Create transition", options?.actor, branchId);
    await q(this.store.pool, `INSERT INTO ${this.t("scene_transition")}(id,branch_id,chapter_outline_id,from_scene_outline_id,to_scene_outline_id,transition_type,description,trigger_hint,continuity_notes,forbidden_jumps,created_revision_id) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)`, [id, branchId, input.chapterOutlineId, input.fromSceneOutlineId, input.toSceneOutlineId, input.transitionType, input.description, input.triggerHint ?? null, jsonb(input.continuityNotes ?? []), jsonb(input.forbiddenJumps ?? []), change.revisionId]);
    return { id, fromSceneOutlineId: input.fromSceneOutlineId, toSceneOutlineId: input.toSceneOutlineId, transitionType: input.transitionType, description: input.description };
  }
  async bindSceneNode(input: { sceneOutlineId: string; nodeId: string; role: string; usage?: string; importance?: number; recallPolicy?: Record<string, unknown>; note?: string }, options?: WriteOptions): Promise<SceneNodeBindingSnapshot> {
    const id = uuid(); const branchId = options?.branchId ?? this.store.branchId; const change = await this.store.createChange(options?.commitMessage ?? "Bind scene node", options?.actor, branchId);
    await q(this.store.pool, `INSERT INTO ${this.t("scene_node_binding")}(id,branch_id,scene_outline_id,node_id,role,usage,importance,recall_policy,note,created_revision_id) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)`, [id, branchId, input.sceneOutlineId, input.nodeId, input.role, input.usage ?? "should_use", input.importance ?? 0.5, jsonb(input.recallPolicy ?? {}), input.note ?? null, change.revisionId]);
    return { id, sceneOutlineId: input.sceneOutlineId, nodeId: input.nodeId, role: input.role, usage: input.usage ?? "should_use", importance: input.importance ?? 0.5, note: input.note };
  }
  async addSceneOutcome(input: { sceneOutlineId: string; outcomeKind: string; summary: string; targetNodeId?: string; required?: boolean; importance?: number; suggestedGraphEffect?: Record<string, unknown> }, options?: WriteOptions): Promise<SceneOutcomePlanSnapshot> {
    const id = uuid(); const branchId = options?.branchId ?? this.store.branchId; const change = await this.store.createChange(options?.commitMessage ?? "Add scene outcome", options?.actor, branchId);
    await q(this.store.pool, `INSERT INTO ${this.t("scene_outcome_plan")}(id,branch_id,scene_outline_id,outcome_kind,target_node_id,summary,required,importance,suggested_graph_effect,created_revision_id) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)`, [id, branchId, input.sceneOutlineId, input.outcomeKind, input.targetNodeId ?? null, input.summary, input.required ?? true, input.importance ?? 0.5, jsonb(input.suggestedGraphEffect ?? {}), change.revisionId]);
    return { id, sceneOutlineId: input.sceneOutlineId, outcomeKind: input.outcomeKind, summary: input.summary, targetNodeId: input.targetNodeId, required: input.required ?? true, importance: input.importance ?? 0.5 };
  }
  async createFullChapter(input: { outlineSetId: string; chapter: any; scenes: Array<any>; transitions?: Array<any> }, options?: WriteOptions): Promise<ChapterOutlineSnapshot> {
    const chapter = await this.createChapter({ outlineSetId: input.outlineSetId, ...input.chapter }, options);
    const sceneMap = new Map<string, string>();
    for (const scene of input.scenes) {
      const created = await this.createScene({ chapterOutlineId: chapter.id, ...scene }, options);
      sceneMap.set(scene.key ?? scene.title, created.id);
      for (const b of scene.bindings ?? []) await this.bindSceneNode({ sceneOutlineId: created.id, ...b }, options);
      for (const o of scene.outcomes ?? []) await this.addSceneOutcome({ sceneOutlineId: created.id, ...o }, options);
    }
    for (const tr of input.transitions ?? []) {
      await this.createTransition({ chapterOutlineId: chapter.id, fromSceneOutlineId: sceneMap.get(tr.fromKey) ?? tr.fromSceneOutlineId, toSceneOutlineId: sceneMap.get(tr.toKey) ?? tr.toSceneOutlineId, transitionType: tr.transitionType, description: tr.description, triggerHint: tr.triggerHint, continuityNotes: tr.continuityNotes, forbiddenJumps: tr.forbiddenJumps }, options);
    }
    return chapter;
  }
}

export class InteractiveApi extends BaseRepo {
  async createChapterOverlay(input: { baseChapterOutlineId: string; interactionMode: string; chapterRuntimeGoal?: string; allowedPlayerFreedom?: string; failForwardPolicy?: string; globalDirectorConstraints?: string[] }, options?: WriteOptions) {
    const id = uuid(); const branchId = options?.branchId ?? this.store.branchId;
    await q(this.store.pool, `INSERT INTO ${this.t("interactive_chapter_overlay")}(id,branch_id,base_chapter_outline_id,interaction_mode,chapter_runtime_goal,allowed_player_freedom,fail_forward_policy,global_director_constraints) VALUES ($1,$2,$3,$4,$5,$6,$7,$8)`, [id, branchId, input.baseChapterOutlineId, input.interactionMode, input.chapterRuntimeGoal ?? null, input.allowedPlayerFreedom ?? null, input.failForwardPolicy ?? null, jsonb(input.globalDirectorConstraints ?? [])]);
    return { id };
  }
  async createSceneOverlay(input: { baseSceneOutlineId: string; availableActions?: unknown[]; idleHandling?: unknown; explorationTargets?: unknown[]; exitConditions?: unknown[] }, options?: WriteOptions) {
    const id = uuid(); const branchId = options?.branchId ?? this.store.branchId;
    await q(this.store.pool, `INSERT INTO ${this.t("interactive_scene_overlay")}(id,branch_id,base_scene_outline_id,available_actions,idle_handling,exploration_targets,exit_conditions) VALUES ($1,$2,$3,$4,$5,$6,$7)`, [id, branchId, input.baseSceneOutlineId, jsonb(input.availableActions ?? []), jsonb(input.idleHandling ?? {}), jsonb(input.explorationTargets ?? []), jsonb(input.exitConditions ?? [])]);
    return { id };
  }
  async createChoicePoint(input: { sceneOverlayId?: string; prompt: string; choiceMode?: string; choiceNodeId?: string }, options?: WriteOptions) { const id = uuid(); const branchId = options?.branchId ?? this.store.branchId; await q(this.store.pool, `INSERT INTO ${this.t("choice_point")}(id,branch_id,choice_node_id,scene_overlay_id,prompt,choice_mode) VALUES ($1,$2,$3,$4,$5,$6)`, [id, branchId, input.choiceNodeId ?? null, input.sceneOverlayId ?? null, input.prompt, input.choiceMode ?? "explicit_options"]); return { id }; }
  async addChoiceOption(input: { choicePointId: string; label: string; description?: string; condition?: unknown; effects?: unknown[]; nextSceneId?: string; nextRouteNodeId?: string; optionNodeId?: string }, options?: WriteOptions) { const id = uuid(); const branchId = options?.branchId ?? this.store.branchId; await q(this.store.pool, `INSERT INTO ${this.t("choice_option")}(id,branch_id,option_node_id,choice_point_id,label,description,condition,effects,next_scene_id,next_route_node_id) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)`, [id, branchId, input.optionNodeId ?? null, input.choicePointId, input.label, input.description ?? null, jsonb(input.condition ?? {}), jsonb(input.effects ?? []), input.nextSceneId ?? null, input.nextRouteNodeId ?? null]); return { id }; }
  async addDirectorRule(input: { interactiveChapterOverlayId?: string; sceneOverlayId?: string; transitionId?: string; name: string; priority?: number; trigger?: unknown; action?: unknown; cooldownSeconds?: number; maxFireCount?: number; targetEventNodeId?: string }, options?: WriteOptions) { const id = uuid(); const branchId = options?.branchId ?? this.store.branchId; await q(this.store.pool, `INSERT INTO ${this.t("director_rule")}(id,branch_id,interactive_chapter_overlay_id,scene_overlay_id,transition_id,name,priority,trigger,action,cooldown_seconds,max_fire_count,target_event_node_id) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)`, [id, branchId, input.interactiveChapterOverlayId ?? null, input.sceneOverlayId ?? null, input.transitionId ?? null, input.name, input.priority ?? 100, jsonb(input.trigger ?? {}), jsonb(input.action ?? {}), input.cooldownSeconds ?? null, input.maxFireCount ?? null, input.targetEventNodeId ?? null]); return { id }; }
  async addEventEntryVariant(input: { eventNodeId: string; variantKey: string; label: string; entryMode: string; summary: string; condition?: unknown; cuePlan?: unknown[]; reactionPlan?: unknown; preservesAgency?: boolean }, options?: WriteOptions) { const id = uuid(); const branchId = options?.branchId ?? this.store.branchId; await q(this.store.pool, `INSERT INTO ${this.t("event_entry_variant")}(id,branch_id,event_node_id,variant_key,label,condition,entry_mode,cue_plan,reaction_plan,summary,preserves_agency) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)`, [id, branchId, input.eventNodeId, input.variantKey, input.label, jsonb(input.condition ?? {}), input.entryMode, jsonb(input.cuePlan ?? []), jsonb(input.reactionPlan ?? {}), input.summary, input.preservesAgency ?? true]); return { id }; }
}

export class ProposalApi extends BaseRepo {
  async create(input: { sessionId?: string; turnId?: string; proposalDomain: string; proposalKind: string; title?: string; summary?: string; proposedPatch: unknown; confidence?: number; riskLevel?: "low" | "medium" | "high"; sourceAgent?: string; sourceRef?: string }): Promise<ChangeProposalSnapshot> {
    const id = uuid();
    await q(this.store.pool, `INSERT INTO ${this.t("change_proposal")}(id,branch_id,session_id,turn_id,proposal_domain,proposal_kind,title,summary,proposed_patch,confidence,risk_level,source_agent,source_ref) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13)`, [id, this.store.branchId, input.sessionId ?? null, input.turnId ?? null, input.proposalDomain, input.proposalKind, input.title ?? null, input.summary ?? null, jsonb(input.proposedPatch), input.confidence ?? 0.5, input.riskLevel ?? "medium", input.sourceAgent ?? null, input.sourceRef ?? null]);
    return { id, branchId: this.store.branchId, sessionId: input.sessionId, turnId: input.turnId, proposalDomain: input.proposalDomain, proposalKind: input.proposalKind, title: input.title, summary: input.summary, proposedPatch: input.proposedPatch, confidence: input.confidence ?? 0.5, riskLevel: input.riskLevel ?? "medium", status: "pending", sourceAgent: input.sourceAgent, createdAt: new Date() };
  }
  async decide(input: { proposalId: string; decision: string; reason?: string; revisionRequest?: string }): Promise<{ id: string }> { const id = uuid(); await q(this.store.pool, `INSERT INTO ${this.t("proposal_decision")}(id,proposal_id,actor_kind,decision,reason,revision_request) VALUES ($1,$2,'human',$3,$4,$5)`, [id, input.proposalId, input.decision, input.reason ?? null, input.revisionRequest ?? null]); return { id }; }
  async apply(input: { proposalId: string; message?: string }): Promise<ChangeSetSnapshot> {
    const prop = await q(this.store.pool, `SELECT * FROM ${this.t("change_proposal")} WHERE id=$1`, [input.proposalId]);
    const p: any = prop.rows[0]; if (!p) throw new Error(`Proposal not found: ${input.proposalId}`);
    const change = await this.store.createChange(input.message ?? p.title ?? "Apply proposal", { kind: "human" }, p.branch_id);
    await this.store.logPatch({ changeSetId: change.changeSetId, operation: "apply_proposal", targetKind: "change_proposal", targetId: input.proposalId, afterData: p.proposed_patch });
    await q(this.store.pool, `UPDATE ${this.t("change_proposal")} SET status='applied' WHERE id=$1`, [input.proposalId]);
    return this.changeSet(change.changeSetId);
  }
  private async changeSet(id: string): Promise<ChangeSetSnapshot> { const r: any = (await q(this.store.pool, `SELECT * FROM ${this.t("change_set")} WHERE id=$1`, [id])).rows[0]; return { id: r.id, branchId: r.branch_id, actorKind: r.actor_kind, actorId: r.actor_id ?? undefined, title: r.title ?? undefined, description: r.description ?? undefined, status: r.status, createdRevisionId: r.created_revision_id ?? undefined, createdAt: rowDate(r.created_at) }; }
}

export class SessionApi extends BaseRepo {
  async start(input: { sessionKind: string; title?: string; primaryAgent?: string; userIntent?: string; applyPolicy?: string; branchId?: string }) { const id = uuid(); const branchId = input.branchId ?? this.store.branchId; const thread = await this.store.assistant.thread.get(); await q(this.store.pool, `INSERT INTO ${this.t("authoring_session")}(id,branch_id,assistant_thread_id,session_kind,title,primary_agent,user_intent,apply_policy) VALUES ($1,$2,$3,$4,$5,$6,$7,$8)`, [id, branchId, thread.id, input.sessionKind, input.title ?? null, input.primaryAgent ?? null, input.userIntent ?? null, input.applyPolicy ?? "proposal_first"]); return { id, branchId, sessionKind: input.sessionKind }; }
  async addTurn(input: { sessionId: string; speaker: string; agentName?: string; userMessage?: string; agentMessage?: string; interpretedIntent?: unknown; extractedCandidates?: unknown }) { const idx = await q(this.store.pool, `SELECT coalesce(max(turn_index),0)+1 AS n FROM ${this.t("authoring_turn")} WHERE session_id=$1`, [input.sessionId]); const id = uuid(); await q(this.store.pool, `INSERT INTO ${this.t("authoring_turn")}(id,session_id,turn_index,speaker,agent_name,user_message,agent_message,interpreted_intent,extracted_candidates) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)`, [id, input.sessionId, idx.rows[0].n, input.speaker, input.agentName ?? null, input.userMessage ?? null, input.agentMessage ?? null, jsonb(input.interpretedIntent ?? {}), jsonb(input.extractedCandidates ?? {})]); return { id, turnIndex: idx.rows[0].n }; }
}

export class AssistantApi extends BaseRepo {
  public readonly thread = { get: this.getThread.bind(this) };
  public readonly messages = { add: this.addMessage.bind(this) };
  public readonly runs = { start: this.startRun.bind(this), logContext: this.logContext.bind(this), logToolCall: this.logToolCall.bind(this), finish: this.finishRun.bind(this) };
  async getThread(): Promise<{ id: string }> { const res = await q(this.store.pool, `SELECT * FROM ${this.t("assistant_thread")} LIMIT 1`); if (!res.rows[0]) { const id = uuid(); await q(this.store.pool, `INSERT INTO ${this.t("assistant_thread")}(id,title,default_branch_id) VALUES ($1,'小说助手历史',$2)`, [id, this.store.branchId]); return { id }; } return { id: res.rows[0].id }; }
  async addMessage(input: { sessionId?: string; branchId?: string; role: string; agentName?: string; content?: string; contentJson?: unknown; relatedRunId?: string; relatedProposalId?: string; relatedChangeSetId?: string; relatedIssueId?: string }) { const thread = await this.getThread(); const idx = await q(this.store.pool, `SELECT coalesce(max(message_index),0)+1 AS n FROM ${this.t("assistant_message")} WHERE assistant_thread_id=$1`, [thread.id]); const id = uuid(); await q(this.store.pool, `INSERT INTO ${this.t("assistant_message")}(id,assistant_thread_id,session_id,branch_id,message_index,role,agent_name,content,content_json,related_run_id,related_proposal_id,related_change_set_id,related_issue_id) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13)`, [id, thread.id, input.sessionId ?? null, input.branchId ?? this.store.branchId, idx.rows[0].n, input.role, input.agentName ?? null, input.content ?? null, nullableJsonb(input.contentJson), input.relatedRunId ?? null, input.relatedProposalId ?? null, input.relatedChangeSetId ?? null, input.relatedIssueId ?? null]); return { id, messageIndex: idx.rows[0].n }; }
  async startRun(input: { sessionId?: string; playTurnId?: string; branchId?: string; agentName: string; runKind: string; modelName?: string; modelParams?: Record<string, unknown>; input?: { markdown?: string; json?: unknown } }): Promise<AgentRunSnapshot> { const thread = await this.getThread(); let inputDocId: string | undefined; if (input.input?.markdown) inputDocId = (await this.store.text.create({ ownerKind: "agent_run", ownerId: uuid(), docKind: "agent_input", markdown: input.input.markdown })).id; const id = uuid(); await q(this.store.pool, `INSERT INTO ${this.t("agent_run")}(id,assistant_thread_id,session_id,play_turn_id,branch_id,agent_name,run_kind,model_name,model_params,input_document_id,input_json) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)`, [id, thread.id, input.sessionId ?? null, input.playTurnId ?? null, input.branchId ?? this.store.branchId, input.agentName, input.runKind, input.modelName ?? null, jsonb(input.modelParams ?? {}), inputDocId ?? null, jsonb(input.input?.json ?? {})]); return { id, agentName: input.agentName, runKind: input.runKind, status: "running", inputDocumentId: inputDocId }; }
  async logContext(input: { runId: string; snapshotKind: string; contextSummary?: string; contextJson?: unknown; includedNodeIds?: string[]; includedEdgeIds?: string[]; includedTextDocumentIds?: string[]; includedMemoryChunkIds?: string[]; rightsFilter?: unknown }) { await q(this.store.pool, `INSERT INTO ${this.t("agent_context_snapshot")}(id,agent_run_id,snapshot_kind,branch_id,context_summary,context_json,included_node_ids,included_edge_ids,included_text_document_ids,included_memory_chunk_ids,rights_filter) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)`, [uuid(), input.runId, input.snapshotKind, this.store.branchId, input.contextSummary ?? null, jsonb(input.contextJson ?? {}), jsonb(input.includedNodeIds ?? []), jsonb(input.includedEdgeIds ?? []), jsonb(input.includedTextDocumentIds ?? []), jsonb(input.includedMemoryChunkIds ?? []), jsonb(input.rightsFilter ?? {})]); }
  async logToolCall(input: { runId: string; toolName: string; inputJson?: unknown; outputJson?: unknown; status?: string }) { const idx = await q(this.store.pool, `SELECT coalesce(max(call_index),0)+1 AS n FROM ${this.t("agent_tool_call")} WHERE agent_run_id=$1`, [input.runId]); await q(this.store.pool, `INSERT INTO ${this.t("agent_tool_call")}(id,agent_run_id,call_index,tool_name,input_json,output_json,status,completed_at) VALUES ($1,$2,$3,$4,$5,$6,$7,now())`, [uuid(), input.runId, idx.rows[0].n, input.toolName, jsonb(input.inputJson ?? {}), jsonb(input.outputJson ?? {}), input.status ?? "completed"]); }
  async finishRun(input: { runId: string; output?: { markdown?: string; json?: unknown }; tokenUsage?: unknown; costEstimate?: unknown }): Promise<AgentRunSnapshot> { let outputDocId: string | undefined; if (input.output?.markdown) outputDocId = (await this.store.text.create({ ownerKind: "agent_run", ownerId: input.runId, docKind: "agent_output", markdown: input.output.markdown })).id; await q(this.store.pool, `UPDATE ${this.t("agent_run")} SET status='completed', output_document_id=$2, output_json=$3, token_usage=$4, cost_estimate=$5, completed_at=now() WHERE id=$1`, [input.runId, outputDocId ?? null, jsonb(input.output?.json ?? {}), jsonb(input.tokenUsage ?? {}), jsonb(input.costEstimate ?? {})]); const r: any = (await q(this.store.pool, `SELECT * FROM ${this.t("agent_run")} WHERE id=$1`, [input.runId])).rows[0]; return { id: r.id, agentName: r.agent_name, runKind: r.run_kind, status: r.status, inputDocumentId: r.input_document_id ?? undefined, outputDocumentId: r.output_document_id ?? undefined }; }
}

export class RagApi extends BaseRepo {
  public readonly collections = { ensure: this.ensureCollection.bind(this) };
  public readonly jobs = { createEmbeddingJob: this.createEmbeddingJob.bind(this), nextPending: this.nextPendingJobs.bind(this) };
  async ensureCollection(input: { key: string; name: string; collectionKind: string; defaultPolicy?: Record<string, unknown> }): Promise<RagCollectionSnapshot> {
    const existing = await q(this.store.pool, `SELECT * FROM ${this.t("rag_collection")} WHERE key=$1 AND (branch_id=$2 OR branch_id IS NULL) LIMIT 1`, [input.key, this.store.branchId]);
    if (existing.rows[0]) return { id: existing.rows[0].id, key: existing.rows[0].key, name: existing.rows[0].name, collectionKind: existing.rows[0].collection_kind, isActive: existing.rows[0].is_active };
    const id = uuid(); await q(this.store.pool, `INSERT INTO ${this.t("rag_collection")}(id,branch_id,key,name,collection_kind,default_policy) VALUES ($1,$2,$3,$4,$5,$6)`, [id, this.store.branchId, input.key, input.name, input.collectionKind, jsonb(input.defaultPolicy ?? {})]);
    return { id, key: input.key, name: input.name, collectionKind: input.collectionKind, isActive: true };
  }
  async upsertItem(input: { collectionKey: string; targetKind: string; targetId: string; title?: string; content: string; summary?: string; ownerNodeId?: string; scopeId?: string; routeNodeId?: string; importance?: number; rightsProfileId?: string; provenance?: unknown[]; metadata?: Record<string, unknown> }, options?: WriteOptions): Promise<RagItemSnapshot> {
    const collection = await this.ensureCollection({ key: input.collectionKey, name: input.collectionKey, collectionKind: input.collectionKey });
    const hash = sha256(input.content);
    const existing = await q(this.store.pool, `SELECT * FROM ${this.t("rag_item")} WHERE collection_id=$1 AND target_kind=$2 AND target_id=$3 LIMIT 1`, [collection.id, input.targetKind, input.targetId]);
    const branchId = options?.branchId ?? this.store.branchId;
    if (existing.rows[0]) {
      const id = existing.rows[0].id;
      await q(this.store.pool, `UPDATE ${this.t("rag_item")} SET title=$2, content=$3, summary=$4, content_hash=$5, importance=$6, status='active', updated_at=now(), metadata=$7 WHERE id=$1`, [id, input.title ?? null, input.content, input.summary ?? null, hash, input.importance ?? 0.5, jsonb(input.metadata ?? {})]);
      return this.getItem(id);
    }
    const id = uuid();
    await q(this.store.pool, `INSERT INTO ${this.t("rag_item")}(id,branch_id,collection_id,target_kind,target_id,owner_node_id,scope_id,route_node_id,title,content,summary,content_hash,importance,rights_profile_id,provenance,metadata) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16)`, [id, branchId, collection.id, input.targetKind, input.targetId, input.ownerNodeId ?? null, input.scopeId ?? null, input.routeNodeId ?? null, input.title ?? null, input.content, input.summary ?? null, hash, input.importance ?? 0.5, input.rightsProfileId ?? null, jsonb(input.provenance ?? []), jsonb(input.metadata ?? {})]);
    return this.getItem(id);
  }
  async getItem(id: string): Promise<RagItemSnapshot> { const r: any = (await q(this.store.pool, `SELECT * FROM ${this.t("rag_item")} WHERE id=$1`, [id])).rows[0]; if (!r) throw new Error(`RAG item not found: ${id}`); return { id: r.id, collectionId: r.collection_id, targetKind: r.target_kind, targetId: r.target_id, ownerNodeId: r.owner_node_id ?? undefined, scopeId: r.scope_id ?? undefined, routeNodeId: r.route_node_id ?? undefined, title: r.title ?? undefined, content: r.content, summary: r.summary ?? undefined, contentHash: r.content_hash, importance: r.importance, visibility: r.visibility, status: r.status }; }
  async markStale(input: { targetKind: string; targetId: string; reason?: string }): Promise<void> { await q(this.store.pool, `UPDATE ${this.t("rag_item")} SET status='stale', updated_at=now() WHERE target_kind=$1 AND target_id=$2`, [input.targetKind, input.targetId]); }
  async createEmbeddingJob(input: { ragItemId: string; priority?: number }) { const item = await this.getItem(input.ragItemId); const id = uuid(); await q(this.store.pool, `INSERT INTO ${this.t("rag_index_job")}(id,branch_id,job_kind,target_kind,target_id,priority,input_hash) VALUES ($1,$2,'embed_item',$3,$4,$5,$6)`, [id, this.store.branchId, item.targetKind, item.targetId, input.priority ?? 100, item.contentHash]); return { id }; }
  async nextPendingJobs(input: { limit?: number } = {}) { const res = await q(this.store.pool, `SELECT * FROM ${this.t("rag_index_job")} WHERE status='pending' ORDER BY priority ASC, created_at ASC LIMIT $1`, [input.limit ?? 10]); return res.rows; }
  async upsertEmbedding(input: { ragItemId: string; modelKey: string; dimensions: number; embedding: number[]; contentHash: string }) {
    const tbl = embeddingTableName(input.dimensions);
    if (![1024, 1536].includes(input.dimensions)) throw new Error(`Embedding dimension ${input.dimensions} is not enabled in this novel storage. Please run the migration that creates ${tbl}.`);
    const v = vectorLiteral(input.embedding);
    const existing = await q(this.store.pool, `SELECT id FROM ${this.t(tbl)} WHERE rag_item_id=$1 AND model_key=$2 LIMIT 1`, [input.ragItemId, input.modelKey]);
    if (existing.rows[0]) await q(this.store.pool, `UPDATE ${this.t(tbl)} SET embedding=$3::vector, content_hash=$4, status='active', created_at=now() WHERE rag_item_id=$1 AND model_key=$2`, [input.ragItemId, input.modelKey, v, input.contentHash]);
    else await q(this.store.pool, `INSERT INTO ${this.t(tbl)}(id,rag_item_id,model_key,dimensions,embedding,content_hash) VALUES ($1,$2,$3,$4,$5::vector,$6)`, [uuid(), input.ragItemId, input.modelKey, input.dimensions, v, input.contentHash]);
    return { ragItemId: input.ragItemId, dimensions: input.dimensions };
  }
  async vectorSearch(input: { collectionKeys?: string[]; embedding: number[]; dimensions?: number; topK?: number; filters?: { ownerNodeId?: string; scopeId?: string; routeNodeId?: string; status?: string[] } }): Promise<RagRecallResult> {
    const dimensions = input.dimensions ?? input.embedding.length;
    const tbl = embeddingTableName(dimensions);
    if (![1024, 1536].includes(dimensions)) throw new Error(`Embedding dimension ${dimensions} is not enabled in this novel storage.`);
    const params: unknown[] = [vectorLiteral(input.embedding), input.topK ?? 10];
    let where = `ri.status = ANY($3::text[])`;
    params.push(input.filters?.status ?? ["active"]);
    if (input.collectionKeys?.length) { params.push(input.collectionKeys); where += ` AND rc.key = ANY($${params.length}::text[])`; }
    if (input.filters?.ownerNodeId) { params.push(input.filters.ownerNodeId); where += ` AND ri.owner_node_id=$${params.length}`; }
    const sql = `SELECT ri.*, (e.embedding <=> $1::vector) AS distance FROM ${this.t(tbl)} e JOIN ${this.t("rag_item")} ri ON ri.id=e.rag_item_id JOIN ${this.t("rag_collection")} rc ON rc.id=ri.collection_id WHERE ${where} ORDER BY e.embedding <=> $1::vector LIMIT $2`;
    const res = await q(this.store.pool, sql, params);
    return { items: res.rows.map((r: any) => ({ ragItemId: r.id, targetKind: r.target_kind, targetId: r.target_id, title: r.title ?? undefined, content: r.content, summary: r.summary ?? undefined, score: 1 - Number(r.distance), source: "vector" as const, provenance: r.provenance ?? [] })) };
  }
  async hybridRecall(input: { profileKey: string; queryText?: string; queryEmbedding?: number[]; startNodeIds?: string[]; context?: { characterNodeId?: string; scopeId?: string; routeNodeId?: string }; topK?: number; structuralMaxDepth?: number; agentRunId?: string }): Promise<RagRecallResult> {
    let result: RagRecallResult = { items: [] };
    if (input.queryEmbedding) result = await this.vectorSearch({ embedding: input.queryEmbedding, topK: input.topK ?? 12, filters: { ownerNodeId: input.context?.characterNodeId, scopeId: input.context?.scopeId, routeNodeId: input.context?.routeNodeId } });
    const logId = uuid(); await q(this.store.pool, `INSERT INTO ${this.t("rag_query_log")}(id,agent_run_id,branch_id,profile_key,query_text,query_json,filters,result_count) VALUES ($1,$2,$3,$4,$5,$6,$7,$8)`, [logId, input.agentRunId ?? null, this.store.branchId, input.profileKey, input.queryText ?? null, jsonb({ startNodeIds: input.startNodeIds }), jsonb(input.context ?? {}), result.items.length]);
    let rank = 1; for (const item of result.items) await q(this.store.pool, `INSERT INTO ${this.t("rag_query_result")}(id,query_log_id,rag_item_id,score,rank,source) VALUES ($1,$2,$3,$4,$5,$6)`, [uuid(), logId, item.ragItemId, item.score, rank++, item.source]);
    result.queryLogId = logId; return result;
  }
}

export class MemoryApi extends BaseRepo { public readonly characters = { upsertChunk: this.upsertCharacterChunk.bind(this), search: this.searchCharacter.bind(this), markStaleByImpact: this.markStaleByImpact.bind(this) };
  async upsertCharacterChunk(input: { characterNodeId: string; content: string; summary?: string; scopeId?: string; routeNodeId?: string; memoryStageKey?: string; memoryKind?: string; sourceEventIds?: string[]; sourceNodeIds?: string[]; sourceEdgeIds?: string[]; validFromEventNodeId?: string; validToEventNodeId?: string }, options?: WriteOptions) { const id = uuid(); const branchId = options?.branchId ?? this.store.branchId; const change = await this.store.createChange(options?.commitMessage ?? "Upsert character memory", options?.actor, branchId); await q(this.store.pool, `INSERT INTO ${this.t("character_memory_chunk")}(id,branch_id,character_node_id,scope_id,route_node_id,memory_stage_key,memory_kind,content,summary,source_event_ids,source_node_ids,source_edge_ids,valid_from_event_node_id,valid_to_event_node_id,created_revision_id) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15)`, [id, branchId, input.characterNodeId, input.scopeId ?? null, input.routeNodeId ?? null, input.memoryStageKey ?? null, input.memoryKind ?? "stage_summary", input.content, input.summary ?? null, jsonb(input.sourceEventIds ?? []), jsonb(input.sourceNodeIds ?? []), jsonb(input.sourceEdgeIds ?? []), input.validFromEventNodeId ?? null, input.validToEventNodeId ?? null, change.revisionId]); await this.store.rag.upsertItem({ collectionKey: "character_memory", targetKind: "character_memory_chunk", targetId: id, ownerNodeId: input.characterNodeId, scopeId: input.scopeId, routeNodeId: input.routeNodeId, content: input.content, summary: input.summary }); return { id }; }
  searchCharacter(input: { characterNodeId: string; queryEmbedding: number[]; scopeId?: string; routeNodeId?: string; topK?: number }) { return this.store.rag.vectorSearch({ collectionKeys: ["character_memory"], embedding: input.queryEmbedding, topK: input.topK ?? 8, filters: { ownerNodeId: input.characterNodeId, scopeId: input.scopeId, routeNodeId: input.routeNodeId } }); }
  async markStaleByImpact(_input: { impactRunId: string }): Promise<void> { /* MVP: reserved */ }
}

export class BranchApi extends BaseRepo {
  async getCurrent(): Promise<BranchSnapshot> { return this.store.getBranch(); }
  async list(): Promise<BranchSnapshot[]> { const res = await q(this.store.pool, `SELECT * FROM ${this.t("story_branch")} ORDER BY created_at`); return res.rows.map(camelBranch); }
  async fork(input: { fromBranchId?: string; name: string; branchKind: BranchKind; graphLayer?: GraphLayer; sourceWorkId?: string; actor?: Actor }): Promise<BranchSnapshot> { const from = await this.store.getBranch(input.fromBranchId ?? this.store.branchId); const id = uuid(); await q(this.store.pool, `INSERT INTO ${this.t("story_branch")}(id,name,branch_kind,parent_branch_id,fork_from_revision_id,graph_layer,source_work_id) VALUES ($1,$2,$3,$4,$5,$6,$7)`, [id, input.name, input.branchKind, from.id, from.headRevisionId ?? null, input.graphLayer ?? from.graphLayer, input.sourceWorkId ?? null]); return this.store.getBranch(id); }
  async diff(input: { sourceBranchId: string; targetBranchId: string }) { return { sourceBranchId: input.sourceBranchId, targetBranchId: input.targetBranchId, items: [] }; }
  async createMergeRequest(input: { sourceBranchId: string; targetBranchId: string; title: string; mergeStrategy?: string }) { const id = uuid(); await q(this.store.pool, `INSERT INTO ${this.t("branch_merge_request")}(id,source_branch_id,target_branch_id,title,merge_strategy) VALUES ($1,$2,$3,$4,$5)`, [id, input.sourceBranchId, input.targetBranchId, input.title, input.mergeStrategy ?? "selective"]); return { id }; }
  async applyMerge(input: { mergeRequestId: string; acceptedDiffItemIds: string[]; message?: string }): Promise<ChangeSetSnapshot> { const mr: any = (await q(this.store.pool, `SELECT * FROM ${this.t("branch_merge_request")} WHERE id=$1`, [input.mergeRequestId])).rows[0]; if (!mr) throw new Error("Merge request not found"); const change = await this.store.createChange(input.message ?? "Apply merge", { kind: "human" }, mr.target_branch_id); await q(this.store.pool, `UPDATE ${this.t("branch_merge_request")} SET status='merged', merged_at=now() WHERE id=$1`, [input.mergeRequestId]); const r: any = (await q(this.store.pool, `SELECT * FROM ${this.t("change_set")} WHERE id=$1`, [change.changeSetId])).rows[0]; return { id: r.id, branchId: r.branch_id, actorKind: r.actor_kind, actorId: r.actor_id ?? undefined, title: r.title ?? undefined, status: r.status, createdRevisionId: r.created_revision_id ?? undefined, createdAt: rowDate(r.created_at) }; }
}

export class PlayApi extends BaseRepo {
  async start(input: { branchId: string; controlledCharacterNodeId: string; mode?: string; currentScopeId?: string; currentLocationNodeId?: string }) { return this.store.sessions.start({ sessionKind: input.mode ?? "free_play", branchId: input.branchId, title: "Play Session", userIntent: `control:${input.controlledCharacterNodeId}` }); }
  async addTurn(input: { sessionId: string; controlledCharacterNodeId?: string; rawPlayerInputMarkdown: string; currentScopeId?: string; currentSceneOutlineId?: string; currentEventNodeId?: string; runtimeStateBefore?: unknown }): Promise<PlayTurnSnapshot> { const doc = await this.store.text.create({ ownerKind: "play_turn", ownerId: uuid(), docKind: "player_input", markdown: input.rawPlayerInputMarkdown }); const idx = await q(this.store.pool, `SELECT coalesce(max(turn_index),0)+1 AS n FROM ${this.t("play_turn")} WHERE session_id=$1`, [input.sessionId]); const id = uuid(); await q(this.store.pool, `INSERT INTO ${this.t("play_turn")}(id,session_id,turn_index,branch_id,current_scope_id,current_scene_outline_id,current_event_node_id,controlled_character_node_id,raw_player_input_document_id,runtime_state_before) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)`, [id, input.sessionId, idx.rows[0].n, this.store.branchId, input.currentScopeId ?? null, input.currentSceneOutlineId ?? null, input.currentEventNodeId ?? null, input.controlledCharacterNodeId ?? null, doc.id, jsonb(input.runtimeStateBefore ?? {})]); return { id, sessionId: input.sessionId, turnIndex: idx.rows[0].n, rawPlayerInputDocumentId: doc.id, legality: "unchecked", accepted: false }; }
  async finishTurn(input: { playTurnId: string; normalizedAction?: unknown; legality?: string; legalityReason?: string; accepted?: boolean; finalResponseMarkdown: string; runtimeStateAfter?: unknown }): Promise<PlayTurnSnapshot> { const doc = await this.store.text.create({ ownerKind: "play_turn", ownerId: input.playTurnId, docKind: "final_response", markdown: input.finalResponseMarkdown }); await q(this.store.pool, `UPDATE ${this.t("play_turn")} SET normalized_action=$2, legality=$3, legality_reason=$4, accepted=$5, final_response_document_id=$6, runtime_state_after=$7 WHERE id=$1`, [input.playTurnId, jsonb(input.normalizedAction ?? {}), input.legality ?? "valid", input.legalityReason ?? null, input.accepted ?? true, doc.id, jsonb(input.runtimeStateAfter ?? {})]); const r: any = (await q(this.store.pool, `SELECT * FROM ${this.t("play_turn")} WHERE id=$1`, [input.playTurnId])).rows[0]; return { id: r.id, sessionId: r.session_id, turnIndex: r.turn_index, rawPlayerInputDocumentId: r.raw_player_input_document_id ?? undefined, finalResponseDocumentId: r.final_response_document_id ?? undefined, legality: r.legality, accepted: r.accepted }; }
}

export class ReviewApi extends BaseRepo { public readonly impact = { run: this.runImpact.bind(this) }; public readonly validation = { run: this.runValidation.bind(this) }; public readonly issues = { list: this.listIssues.bind(this), createDecision: this.createIssueDecision.bind(this) };
  async runImpact(input: { changeSetId: string; profileKey?: string }) { const id = uuid(); await q(this.store.pool, `INSERT INTO ${this.t("impact_run")}(id,branch_id,change_set_id,profile_key,coverage_confidence) VALUES ($1,$2,$3,$4,1.0)`, [id, this.store.branchId, input.changeSetId, input.profileKey ?? "default"]); return { id }; }
  async runValidation(input: { changeSetId?: string; runKind?: string; checkedScope?: unknown }) { const id = uuid(); await q(this.store.pool, `INSERT INTO ${this.t("validation_run")}(id,branch_id,change_set_id,run_kind,checked_scope,completed_at) VALUES ($1,$2,$3,$4,$5,now())`, [id, this.store.branchId, input.changeSetId ?? null, input.runKind ?? "manual", jsonb(input.checkedScope ?? {})]); return { id }; }
  async listIssues(input: { status?: string[]; severity?: string[]; branchId?: string } = {}) { const res = await q(this.store.pool, `SELECT * FROM ${this.t("graph_issue")} WHERE branch_id=$1 ORDER BY created_at DESC`, [input.branchId ?? this.store.branchId]); return res.rows; }
  async createIssueDecision(input: { issueId: string; decision: string; reason?: string; data?: unknown }) { const id = uuid(); await q(this.store.pool, `INSERT INTO ${this.t("issue_decision")}(id,issue_id,actor_kind,decision,reason,data) VALUES ($1,$2,'human',$3,$4,$5)`, [id, input.issueId, input.decision, input.reason ?? null, jsonb(input.data ?? {})]); return { id }; }
}

export class SourceApi extends BaseRepo { public readonly extraction = { createBranch: this.createExtractionBranch.bind(this), startRun: this.startExtractionRun.bind(this), addCandidate: this.addExtractionCandidate.bind(this), applyCandidate: this.applyExtractionCandidate.bind(this) };
  async createRightsProfile(input: { name: string; rightsStatus: string; allowedOperations: string[]; restrictions?: string[]; licenseScope?: unknown; evidenceRefs?: unknown[]; expiresAt?: string }) { const id = uuid(); await q(this.store.pool, `INSERT INTO ${this.t("rights_profile")}(id,name,rights_status,allowed_operations,restrictions,license_scope,evidence_refs,expires_at) VALUES ($1,$2,$3,$4,$5,$6,$7,$8)`, [id, input.name, input.rightsStatus, jsonb(input.allowedOperations), jsonb(input.restrictions ?? []), jsonb(input.licenseScope ?? {}), jsonb(input.evidenceRefs ?? []), input.expiresAt ?? null]); return { id }; }
  async createWork(input: { title: string; authorName?: string; language?: string; sourceKind?: string; copyrightStatus?: string; rightsProfileId?: string }) { const id = uuid(); await q(this.store.pool, `INSERT INTO ${this.t("source_work")}(id,title,author_name,language,source_kind,copyright_status,rights_profile_id) VALUES ($1,$2,$3,$4,$5,$6,$7)`, [id, input.title, input.authorName ?? null, input.language ?? null, input.sourceKind ?? "uploaded_text", input.copyrightStatus ?? "unknown", input.rightsProfileId ?? null]); return { id }; }
  async addChapter(input: { sourceWorkId: string; chapterIndex: number; title?: string; text: string; copyrightStatus?: string; rightsProfileId?: string }) { const id = uuid(); await q(this.store.pool, `INSERT INTO ${this.t("source_chapter")}(id,source_work_id,chapter_index,title,text_hash,copyright_status,rights_profile_id) VALUES ($1,$2,$3,$4,$5,$6,$7)`, [id, input.sourceWorkId, input.chapterIndex, input.title ?? null, sha256(input.text), input.copyrightStatus ?? "inherit", input.rightsProfileId ?? null]); const chunkId = uuid(); await q(this.store.pool, `INSERT INTO ${this.t("source_text_chunk")}(id,source_work_id,source_chapter_id,chunk_index,text_content,char_start,char_end,text_hash,copyright_status,rights_profile_id) VALUES ($1,$2,$3,0,$4,0,$5,$6,$7,$8)`, [chunkId, input.sourceWorkId, id, input.text, input.text.length, sha256(input.text), input.copyrightStatus ?? "inherit", input.rightsProfileId ?? null]); return { id, chunkId }; }
  async createExtractionBranch(input: { sourceWorkId: string; baseBranchId: string; name: string }) { return this.store.branches.fork({ fromBranchId: input.baseBranchId, name: input.name, branchKind: "extraction", graphLayer: "extracted_candidate", sourceWorkId: input.sourceWorkId }); }
  async startExtractionRun(input: { sourceWorkId: string; baseBranchId: string; workingBranchId: string; runKind: string; targetGraphLayer?: string }) { const id = uuid(); await q(this.store.pool, `INSERT INTO ${this.t("extraction_run")}(id,source_work_id,base_branch_id,working_branch_id,run_kind,target_graph_layer) VALUES ($1,$2,$3,$4,$5,$6)`, [id, input.sourceWorkId, input.baseBranchId, input.workingBranchId, input.runKind, input.targetGraphLayer ?? "reference_canon"]); return { id }; }
  async addExtractionCandidate(input: { extractionRunId: string; candidateKind: string; proposedData: unknown; confidence?: number; provenance?: unknown[]; rightsProfileId?: string }) { const id = uuid(); await q(this.store.pool, `INSERT INTO ${this.t("extraction_candidate")}(id,extraction_run_id,branch_id,candidate_kind,proposed_data,confidence,provenance,rights_profile_id) VALUES ($1,$2,$3,$4,$5,$6,$7,$8)`, [id, input.extractionRunId, this.store.branchId, input.candidateKind, jsonb(input.proposedData), input.confidence ?? 0.5, jsonb(input.provenance ?? []), input.rightsProfileId ?? null]); return { id }; }
  async applyExtractionCandidate(input: { candidateId: string }) { const c: any = (await q(this.store.pool, `SELECT * FROM ${this.t("extraction_candidate")} WHERE id=$1`, [input.candidateId])).rows[0]; const proposal = await this.store.proposals.create({ proposalDomain: "source_extraction", proposalKind: c.candidate_kind, title: `Apply extraction candidate ${c.candidate_kind}`, proposedPatch: c.proposed_data, confidence: c.confidence, riskLevel: "medium" }); return this.store.proposals.apply({ proposalId: proposal.id, message: "Apply extraction candidate" }); }
}

export class AssetApi extends BaseRepo { async create(input: { assetKind: string; title?: string; mimeType: string; storageKey: string; metadata?: unknown; rightsProfileId?: string }) { const id = uuid(); await q(this.store.pool, `INSERT INTO ${this.t("asset")}(id,branch_id,asset_kind,title,mime_type,storage_key,metadata,rights_profile_id) VALUES ($1,$2,$3,$4,$5,$6,$7,$8)`, [id, this.store.branchId, input.assetKind, input.title ?? null, input.mimeType, input.storageKey, jsonb(input.metadata ?? {}), input.rightsProfileId ?? null]); return { id }; }
  async reference(input: { assetId: string; targetKind: string; targetId: string; role?: string; props?: unknown }) { const id = uuid(); await q(this.store.pool, `INSERT INTO ${this.t("asset_reference")}(id,asset_id,target_kind,target_id,role,props) VALUES ($1,$2,$3,$4,$5,$6)`, [id, input.assetId, input.targetKind, input.targetId, input.role ?? null, jsonb(input.props ?? {})]); return { id }; }
}
