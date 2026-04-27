"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { WorkspaceNav, WorkspaceShell } from "../shell/WorkspaceShell";
import { SearchBox } from "../controls/SearchBox";
import { EdgeInspector } from "../inspector/EdgeInspector";
import { SelectFieldRow, SelectRow, TextareaRow, TextFieldRow } from "../inspector/FieldRows";
import { useStudioData } from "../core/state/useStudioData";
import type { GraphEdge, GraphNode, GraphSnapshot, Id, NarrativePatch, NarrativeSelection, SearchFilterState } from "../core/types";

type TimelineScale = "compact" | "normal" | "wide";
type TimelineViewMode = "story" | "chapter" | "character" | "location" | "foreshadow";
type TimelineFilter = "all" | "confirmed" | "draft" | "review" | "candidate";

type TimelineLane = {
  id: string;
  title: string;
  subtitle: string;
  type: "story" | "chapter" | "character" | "location" | "foreshadow" | "system";
  color: string;
  locked?: boolean;
  cards: TimelineCard[];
};

type TimelineCard = {
  id: Id;
  nodeId: Id;
  title: string;
  subtitle: string;
  kind: GraphNode["kind"];
  status: GraphNode["status"];
  tags: string[];
  order: number;
  duration: number;
  laneId: string;
  phase: string;
  storyTime: string;
  chapter: string;
  povCharacterId: string;
  locationNodeId: string;
  participantNodeIds: string[];
  beat: string;
  sceneGoal: string;
  conflict: string;
  outcome: string;
  aiOpen: boolean;
  locked: boolean;
  confidence: number;
  importance: number;
  x: number;
  width: number;
  y: number;
  warnings: string[];
  related: boolean;
};

type TimelineLink = {
  id: Id;
  edge: GraphEdge;
  sourceCard?: TimelineCard;
  targetCard?: TimelineCard;
  label: string;
  kind: GraphEdge["kind"];
};

type TimelineIssue = {
  id: Id;
  title: string;
  severity: string;
  nodeIds: Id[];
  order: number;
  laneId: string;
};

type TimelineModel = {
  lanes: TimelineLane[];
  cards: TimelineCard[];
  links: TimelineLink[];
  issues: TimelineIssue[];
  maxOrder: number;
  phases: TimelinePhase[];
  stats: {
    openForAI: number;
    locked: number;
    warnings: number;
    cards: number;
    links: number;
  };
};

type TimelinePhase = {
  id: string;
  title: string;
  subtitle: string;
  start: number;
  end: number;
};

type TimelineNodeDraft = {
  title: string;
  shortTitle: string;
  status: GraphNode["status"];
  summary: string;
  tagsText: string;
  order: string;
  duration: string;
  lane: string;
  phase: string;
  storyTime: string;
  chapter: string;
  povCharacterId: string;
  locationNodeId: string;
  participantNodeIds: string;
  beat: string;
  sceneGoal: string;
  conflict: string;
  outcome: string;
  aiOpen: string;
  locked: string;
  confidence: string;
};

const laneColors = ["#60a5fa", "#f97316", "#a855f7", "#22c55e", "#f59e0b", "#14b8a6", "#ef4444", "#8b5cf6"];
const storyLaneDefs = [
  { id: "main", title: "主线事件", subtitle: "必须进入正文推进的硬事件", color: laneColors[0] },
  { id: "character", title: "人物弧线", subtitle: "动机、关系、身份变化", color: laneColors[1] },
  { id: "secret", title: "秘密 / 伏笔", subtitle: "信息投放、误导、回收", color: laneColors[2] },
  { id: "space", title: "地点 / 路线", subtitle: "空间移动与场景切换", color: laneColors[3] },
  { id: "chapter", title: "章节节奏", subtitle: "章节落点、场景目标", color: laneColors[4] }
];

const foreshadowLaneDefs = [
  { id: "setup", title: "埋设", subtitle: "伏笔、谣言、异常细节", color: laneColors[2] },
  { id: "mislead", title: "误导", subtitle: "错误解释、干扰信息", color: laneColors[5] },
  { id: "reveal", title: "揭示", subtitle: "秘密部分公开", color: laneColors[0] },
  { id: "payoff", title: "回收", subtitle: "伏笔兑现、因果闭合", color: laneColors[3] },
  { id: "conflict", title: "冲突", subtitle: "矛盾、待协调项", color: laneColors[6] }
];

const kindLabel: Record<GraphNode["kind"], string> = {
  project: "项目",
  character: "人物",
  event: "事件",
  location: "地点",
  organization: "组织",
  item: "物品",
  proposition: "命题",
  chapter: "章节",
  route: "路线"
};

const modeLabel: Record<TimelineViewMode, string> = {
  story: "总时间线",
  chapter: "章节编排",
  character: "人物行程",
  location: "地点占用",
  foreshadow: "伏笔回收"
};

const phaseTemplates: Omit<TimelinePhase, "end">[] = [
  { id: "opening", title: "开端", subtitle: "建立常态 / 投放初始问题", start: 0 },
  { id: "act1", title: "第一幕", subtitle: "目标形成 / 关系入局", start: 4 },
  { id: "act2a", title: "第二幕前半", subtitle: "探索、误判、代价增加", start: 10 },
  { id: "midpoint", title: "中点", subtitle: "信息反转 / 方向改变", start: 16 },
  { id: "act2b", title: "第二幕后半", subtitle: "压力集中 / 分支收束", start: 20 },
  { id: "act3", title: "第三幕", subtitle: "决断、回收、余波", start: 26 }
];

export function CausalityTimelineStudio() {
  const { state, actions } = useStudioData();
  const [scale, setScale] = useState<TimelineScale>("normal");
  const [mode, setMode] = useState<TimelineViewMode>("story");
  const [filter, setFilter] = useState<TimelineFilter>("all");
  const [showLinks, setShowLinks] = useState(true);
  const [showIssues, setShowIssues] = useState(true);
  const [onlyRelated, setOnlyRelated] = useState(false);

  const selectedNodeId = state.selected.kind === "node" ? state.selected.nodeId : undefined;
  const selectedEdgeId = state.selected.kind === "edge" ? state.selected.edgeId : undefined;
  const selectedNode = selectedNodeId ? state.graph.nodes.find((n) => n.id === selectedNodeId) : undefined;
  const selectedEdge = selectedEdgeId ? state.graph.edges.find((e) => e.id === selectedEdgeId) : undefined;
  const model = useMemo(() => buildTimelineModel(state.graph, state.selected, mode, scale, filter, onlyRelated, state.filters.searchFilter), [state.graph, state.selected, state.filters.searchFilter, mode, scale, filter, onlyRelated]);

  const moveNode = (nodeId: Id, nextOrder: number, nextLane?: string) => {
    const node = state.graph.nodes.find((n) => n.id === nodeId);
    if (!node) return;
    const props = { ...(node.props ?? {}), timelineOrder: clampOrder(nextOrder) } as Record<string, unknown>;
    if (nextLane && mode === "story") props.timelineLane = nextLane;
    actions.commit([{ kind: "update_node", nodeId, patch: { props } }]);
  };

  const createTimelineEvent = () => {
    const order = Math.min(model.maxOrder + 1, 40);
    actions.commit([{ kind: "create_node", node: makeTimelineNode(order) }]);
  };

  return <WorkspaceShell
    title="故事时间轴"
    icon="≋"
    viewName={modeLabel[mode]}
    nav={<WorkspaceNav />}
    search={<SearchBox onSearch={actions.search} nodes={state.graph.nodes} results={state.searchResults} onSelectNode={(nodeId) => actions.select({ kind: "node", nodeId })} />}
    leftPanel={<TimelineLeftPanel
      mode={mode}
      scale={scale}
      filter={filter}
      showLinks={showLinks}
      showIssues={showIssues}
      onlyRelated={onlyRelated}
      lanes={model.lanes}
      stats={model.stats}
      phases={model.phases}
      onMode={setMode}
      onScale={setScale}
      onFilter={setFilter}
      onShowLinks={setShowLinks}
      onShowIssues={setShowIssues}
      onOnlyRelated={setOnlyRelated}
      onSelect={actions.select}
      onCreateEvent={createTimelineEvent}
    />}
    canvas={<TimelineBoard
      graph={state.graph}
      model={model}
      selected={state.selected}
      mode={mode}
      showLinks={showLinks}
      showIssues={showIssues}
      onSelect={actions.select}
      onMoveNode={moveNode}
    />}
    rightPanel={selectedNode ? <TimelineNodeInspector node={selectedNode} graph={state.graph} mode={mode} lanes={model.lanes} onCommit={actions.commit} /> : selectedEdge ? <EdgeInspector edge={selectedEdge} nodes={state.graph.nodes} onCommit={actions.commit} /> : <TimelineOverviewInspector model={model} mode={mode} />}
    status={<><span>时间轴卡片 {model.stats.cards} · 连接 {model.stats.links} · 待确认 {model.stats.warnings}</span><span>地图模块已标记未开放，不进入 AI 上下文</span></>}
  />;
}

function TimelineLeftPanel({
  mode,
  scale,
  filter,
  showLinks,
  showIssues,
  onlyRelated,
  lanes,
  stats,
  phases,
  onMode,
  onScale,
  onFilter,
  onShowLinks,
  onShowIssues,
  onOnlyRelated,
  onSelect,
  onCreateEvent
}: {
  mode: TimelineViewMode;
  scale: TimelineScale;
  filter: TimelineFilter;
  showLinks: boolean;
  showIssues: boolean;
  onlyRelated: boolean;
  lanes: TimelineLane[];
  stats: TimelineModel["stats"];
  phases: TimelinePhase[];
  onMode: (mode: TimelineViewMode) => void;
  onScale: (scale: TimelineScale) => void;
  onFilter: (filter: TimelineFilter) => void;
  onShowLinks: (value: boolean) => void;
  onShowIssues: (value: boolean) => void;
  onOnlyRelated: (value: boolean) => void;
  onSelect: (selection: NarrativeSelection) => void;
  onCreateEvent: () => void;
}) {
  return <>
    <div className="nv-section nv-tl-control-section">
      <div className="nv-section-title"><span>时间轴模式</span><small>核心开放</small></div>
      <div className="nv-tl-mode-grid">
        {(["story", "chapter", "character", "location", "foreshadow"] as TimelineViewMode[]).map((item) => <button key={item} className={`nv-button ${mode === item ? "nv-button-primary" : ""}`} onClick={() => onMode(item)}>{modeLabel[item]}</button>)}
      </div>
      <p className="nv-help">地图视图保留为未开放模块；AI 主要读取这里的事件顺序、章节、人物、地点、伏笔与因果关系。</p>
    </div>

    <div className="nv-section">
      <div className="nv-section-title"><span>显示</span><small>{stats.cards} cards</small></div>
      <div className="nv-segmented">
        {(["compact", "normal", "wide"] as TimelineScale[]).map((item) => <button key={item} className={`nv-button ${scale === item ? "nv-button-primary" : ""}`} onClick={() => onScale(item)}>{item === "compact" ? "紧凑" : item === "normal" ? "标准" : "展开"}</button>)}
      </div>
      <div style={{ height: 8 }} />
      <SelectFieldRow label="状态过滤" value={filter} onChange={(value) => onFilter(value as TimelineFilter)} options={[
        { value: "all", label: "全部状态" },
        { value: "confirmed", label: "仅 confirmed" },
        { value: "draft", label: "仅 draft" },
        { value: "review", label: "仅 review" },
        { value: "candidate", label: "仅 candidate" }
      ]} />
      <label className="nv-check-row"><input type="checkbox" checked={showLinks} onChange={(e) => onShowLinks(e.currentTarget.checked)} />显示因果 / 伏笔连接</label>
      <label className="nv-check-row"><input type="checkbox" checked={showIssues} onChange={(e) => onShowIssues(e.currentTarget.checked)} />显示冲突标记</label>
      <label className="nv-check-row"><input type="checkbox" checked={onlyRelated} onChange={(e) => onOnlyRelated(e.currentTarget.checked)} />仅显示选中相关</label>
    </div>

    <div className="nv-section">
      <div className="nv-section-title"><span>快速创建</span><small>事件节点</small></div>
      <button className="nv-button nv-button-primary" style={{ width: "100%" }} onClick={onCreateEvent}>＋ 新建时间点</button>
      <p className="nv-help">新节点会进入主线事件，并带有可供 Agent 读取的时间轴字段。右侧 Inspector 可继续编辑章节、场景目标、冲突和结果。</p>
    </div>

    <div className="nv-section">
      <div className="nv-section-title"><span>幕结构</span><small>{phases.length}</small></div>
      <div className="nv-list">
        {phases.map((phase) => <div className="nv-list-row" key={phase.id}><span>{phase.title}</span><small>{phase.start}–{phase.end}</small></div>)}
      </div>
    </div>

    <div className="nv-section">
      <div className="nv-section-title"><span>泳道</span><small>{lanes.length}</small></div>
      <div className="nv-list">
        {lanes.map((lane) => <button key={lane.id} className="nv-list-row" onClick={() => lane.cards[0] && onSelect({ kind: "node", nodeId: lane.cards[0].nodeId })}>
          <span><i className="nv-lane-color" style={{ background: lane.color }} />{lane.title}</span>
          <small>{lane.cards.length}</small>
        </button>)}
      </div>
    </div>
  </>;
}

function TimelineBoard({
  graph,
  model,
  selected,
  mode,
  showLinks,
  showIssues,
  onSelect,
  onMoveNode
}: {
  graph: GraphSnapshot;
  model: TimelineModel;
  selected: NarrativeSelection;
  mode: TimelineViewMode;
  showLinks: boolean;
  showIssues: boolean;
  onSelect: (selection: NarrativeSelection) => void;
  onMoveNode: (nodeId: Id, order: number, laneId?: string) => void;
}) {
  const boardRef = useRef<HTMLDivElement | null>(null);
  const selectedNodeId = selected.kind === "node" ? selected.nodeId : undefined;
  const selectedEdgeId = selected.kind === "edge" ? selected.edgeId : undefined;
  const laneHeight = 124;
  const laneTop = 98;
  const width = Math.max(1280, 260 + model.maxOrder * 70);
  const height = laneTop + model.lanes.length * laneHeight + 90;

  const handleDragEnd = (nodeId: Id, clientX: number, clientY: number) => {
    const board = boardRef.current;
    if (!board || !Number.isFinite(clientX)) return;
    const rect = board.getBoundingClientRect();
    const x = clientX - rect.left;
    const y = clientY - rect.top;
    const nextOrder = Math.round(((x - 190) / Math.max(1, width - 260)) * model.maxOrder);
    const laneIndex = Math.floor((y - laneTop) / laneHeight);
    const lane = model.lanes[Math.max(0, Math.min(model.lanes.length - 1, laneIndex))];
    onMoveNode(nodeId, nextOrder, lane?.id);
  };

  return <div className="nv-tl-wrap">
    <div className="nv-tl-board" ref={boardRef} style={{ width, height }}>
      <TimelineRuler width={width} maxOrder={model.maxOrder} phases={model.phases} />
      {showLinks ? <TimelineLinkLayer width={width} height={height} links={model.links} selectedEdgeId={selectedEdgeId} onSelect={onSelect} /> : null}
      <div className="nv-tl-lanes">
        {model.lanes.map((lane, laneIndex) => <div className="nv-tl-lane" key={lane.id} style={{ top: laneTop + laneIndex * laneHeight, height: laneHeight - 8, borderColor: `${lane.color}44` }}>
          <div className="nv-tl-lane-head">
            <i style={{ background: lane.color }} />
            <strong>{lane.title}</strong>
            <small>{lane.subtitle}</small>
          </div>
          {lane.cards.map((card) => <TimelineCardView
            key={card.id}
            card={card}
            selected={selectedNodeId === card.nodeId}
            graph={graph}
            mode={mode}
            onSelect={() => onSelect({ kind: "node", nodeId: card.nodeId })}
            onNudge={(delta) => onMoveNode(card.nodeId, card.order + delta, card.laneId)}
            onDragEnd={(clientX, clientY) => handleDragEnd(card.nodeId, clientX, clientY)}
          />)}
        </div>)}
      </div>
      {showIssues ? <TimelineIssueLayer issues={model.issues} maxOrder={model.maxOrder} laneTop={laneTop} laneHeight={laneHeight} lanes={model.lanes} onSelect={onSelect} /> : null}
      <div className="nv-tl-minimap">
        {model.cards.slice(0, 60).map((card) => <span key={card.id} className={selectedNodeId === card.nodeId ? "active" : ""} style={{ left: `${4 + (card.order / Math.max(1, model.maxOrder)) * 88}%`, top: `${12 + (model.lanes.findIndex((l) => l.id === card.laneId) / Math.max(1, model.lanes.length)) * 72}%` }} />)}
      </div>
    </div>
  </div>;
}

function TimelineRuler({ width, maxOrder, phases }: { width: number; maxOrder: number; phases: TimelinePhase[] }) {
  const ticks = Array.from({ length: Math.min(maxOrder + 1, 41) }, (_, i) => i);
  return <div className="nv-tl-ruler" style={{ width }}>
    <div className="nv-tl-phase-row">
      {phases.map((phase) => {
        const left = orderToX(phase.start, maxOrder, width);
        const right = orderToX(phase.end, maxOrder, width);
        return <div key={phase.id} className="nv-tl-phase" style={{ left, width: Math.max(80, right - left - 3) }}>
          <strong>{phase.title}</strong>
          <small>{phase.subtitle}</small>
        </div>;
      })}
    </div>
    <div className="nv-tl-tick-row">
      {ticks.map((tick) => {
        const x = orderToX(tick, maxOrder, width);
        return <div key={tick} className="nv-tl-tick" style={{ left: x }}>
          <span />
          {tick % 2 === 0 ? <small>T{tick}</small> : null}
        </div>;
      })}
    </div>
  </div>;
}

function TimelineCardView({
  card,
  selected,
  graph,
  mode,
  onSelect,
  onNudge,
  onDragEnd
}: {
  card: TimelineCard;
  selected: boolean;
  graph: GraphSnapshot;
  mode: TimelineViewMode;
  onSelect: () => void;
  onNudge: (delta: number) => void;
  onDragEnd: (clientX: number, clientY: number) => void;
}) {
  const location = card.locationNodeId ? graph.nodes.find((n) => n.id === card.locationNodeId) : undefined;
  const pov = card.povCharacterId ? graph.nodes.find((n) => n.id === card.povCharacterId) : undefined;
  const participants = card.participantNodeIds.map((id) => graph.nodes.find((n) => n.id === id)?.shortTitle ?? graph.nodes.find((n) => n.id === id)?.title).filter(Boolean).slice(0, 3);
  return <div
    className={`nv-tl-card kind-${card.kind} status-${card.status} ${selected ? "selected" : ""} ${card.related ? "related" : ""} ${card.locked ? "locked" : ""}`}
    style={{ left: card.x, width: card.width }}
    role="button"
    tabIndex={0}
    draggable={!card.locked}
    onClick={onSelect}
    onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") onSelect(); }}
    onDragEnd={(e) => onDragEnd(e.clientX, e.clientY)}
    title="拖拽可调整时间顺序；右侧可编辑结构化字段"
  >
    <div className="nv-tl-card-top">
      <span className="nv-card-kind">{kindLabel[card.kind]}</span>
      <span className={`nv-tl-ai ${card.aiOpen ? "open" : "closed"}`}>{card.aiOpen ? "AI" : "off"}</span>
      <span className="nv-tl-order">T{card.order}</span>
    </div>
    <strong>{card.title}</strong>
    <small>{card.subtitle}</small>
    <div className="nv-tl-meta-row">
      <span>{card.chapter || card.phase}</span>
      {location ? <span>📍 {location.shortTitle ?? location.title}</span> : null}
      {pov ? <span>👁 {pov.shortTitle ?? pov.title}</span> : null}
    </div>
    {mode === "character" || mode === "location" ? <div className="nv-tl-meta-row muted">{participants.length ? participants.join(" · ") : card.beat || card.storyTime || "未标记参与者"}</div> : null}
    {card.warnings.length ? <div className="nv-tl-warning">⚠ {card.warnings[0]}</div> : null}
    <div className="nv-tl-card-actions" onClick={(e) => e.stopPropagation()}>
      <button className="nv-tl-mini-button" disabled={card.locked} onClick={() => onNudge(-1)}>←</button>
      <button className="nv-tl-mini-button" disabled={card.locked} onClick={() => onNudge(1)}>→</button>
    </div>
  </div>;
}

function TimelineLinkLayer({ width, height, links, selectedEdgeId, onSelect }: { width: number; height: number; links: TimelineLink[]; selectedEdgeId?: string; onSelect: (s: NarrativeSelection) => void }) {
  return <svg className="nv-tl-links" width={width} height={height}>
    <defs>
      <marker id="nv-tl-arrow" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto" markerUnits="strokeWidth"><path d="M0,0 L8,4 L0,8 Z" fill="#64748b" /></marker>
      <marker id="nv-tl-arrow-active" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto" markerUnits="strokeWidth"><path d="M0,0 L8,4 L0,8 Z" fill="#93c5fd" /></marker>
    </defs>
    {links.map((link) => {
      if (!link.sourceCard || !link.targetCard) return null;
      const sx = link.sourceCard.x + link.sourceCard.width;
      const sy = link.sourceCard.y + 98 + 54;
      const tx = link.targetCard.x;
      const ty = link.targetCard.y + 98 + 54;
      const mid = Math.max(42, Math.abs(tx - sx) * 0.36);
      const d = `M ${sx} ${sy} C ${sx + mid} ${sy}, ${tx - mid} ${ty}, ${tx} ${ty}`;
      const active = selectedEdgeId === link.edge.id;
      return <g key={link.id} className={`nv-tl-link edge-${link.kind} ${active ? "active" : ""}`} onClick={() => onSelect({ kind: "edge", edgeId: link.edge.id })}>
        <path d={d} markerEnd={`url(#${active ? "nv-tl-arrow-active" : "nv-tl-arrow"})`} />
        <text x={(sx + tx) / 2} y={(sy + ty) / 2 - 8}>{link.label}</text>
      </g>;
    })}
  </svg>;
}

function TimelineIssueLayer({ issues, maxOrder, laneTop, laneHeight, lanes, onSelect }: { issues: TimelineIssue[]; maxOrder: number; laneTop: number; laneHeight: number; lanes: TimelineLane[]; onSelect: (s: NarrativeSelection) => void }) {
  return <div className="nv-tl-issues">
    {issues.map((issue) => {
      const laneIndex = Math.max(0, lanes.findIndex((lane) => lane.id === issue.laneId));
      const left = orderToX(issue.order, maxOrder, Math.max(1280, 260 + maxOrder * 70));
      const top = laneTop + laneIndex * laneHeight + 8;
      return <button key={issue.id} className={`nv-tl-issue severity-${issue.severity}`} style={{ left, top }} onClick={() => onSelect({ kind: "issue", issueId: issue.id })} title={issue.title}>!</button>;
    })}
  </div>;
}

function TimelineOverviewInspector({ model, mode }: { model: TimelineModel; mode: TimelineViewMode }) {
  return <div className="nv-form nv-tl-overview">
    <h3 style={{ margin: 0 }}>{modeLabel[mode]}</h3>
    <p className="nv-help-text">时间轴现在是 AI 可用的核心结构层，用来记录事件顺序、章节归属、人物行程、地点占用、伏笔埋设与回收。地图编辑器只作为未开放空间草稿保留。</p>
    <div className="nv-tl-stat-grid">
      <div><strong>{model.stats.cards}</strong><small>时间卡片</small></div>
      <div><strong>{model.stats.openForAI}</strong><small>AI 开放</small></div>
      <div><strong>{model.stats.locked}</strong><small>锁定</small></div>
      <div><strong>{model.stats.warnings}</strong><small>待补字段</small></div>
    </div>
    <div className="nv-panel">
      <div className="nv-section-title"><span>建议工作流</span></div>
      <div className="nv-list">
        <div className="nv-list-row">1. 先定主线 T 顺序 <small>拖拽或 ← →</small></div>
        <div className="nv-list-row">2. 补章节/地点/POV <small>右侧编辑</small></div>
        <div className="nv-list-row">3. 检查伏笔回收 <small>连接线</small></div>
        <div className="nv-list-row">4. 锁定确认节点 <small>防止误动</small></div>
      </div>
    </div>
  </div>;
}

function TimelineNodeInspector({ node, graph, mode, lanes, onCommit }: { node: GraphNode; graph: GraphSnapshot; mode: TimelineViewMode; lanes: TimelineLane[]; onCommit: (patches: NarrativePatch[]) => void }) {
  const [draft, setDraft] = useState<TimelineNodeDraft>(() => makeNodeDraft(node));
  useEffect(() => setDraft(makeNodeDraft(node)), [node]);
  const characters = graph.nodes.filter((n) => n.kind === "character");
  const locations = graph.nodes.filter((n) => n.kind === "location");
  const props = node.props ?? {};
  const save = () => {
    const nextProps = {
      ...props,
      timelineOrder: clampOrder(Number(draft.order) || 0),
      timelineDuration: Math.max(1, Number(draft.duration) || 1),
      timelineLane: draft.lane,
      timelinePhase: draft.phase,
      storyTime: draft.storyTime,
      chapterNo: draft.chapter,
      povCharacterId: draft.povCharacterId,
      locationNodeId: draft.locationNodeId,
      participantNodeIds: splitIds(draft.participantNodeIds),
      beat: draft.beat,
      sceneGoal: draft.sceneGoal,
      conflict: draft.conflict,
      outcome: draft.outcome,
      aiOpen: draft.aiOpen === "true",
      timelineLocked: draft.locked === "true",
      timelineConfidence: Math.max(0, Math.min(1, Number(draft.confidence) || 0))
    } as Record<string, unknown>;
    onCommit([{ kind: "update_node", nodeId: node.id, patch: {
      title: draft.title,
      shortTitle: draft.shortTitle,
      status: draft.status,
      summary: draft.summary,
      tags: draft.tagsText.split(",").map((x) => x.trim()).filter(Boolean),
      props: nextProps
    } }]);
  };

  return <div>
    <div className="nv-tabs"><div className="nv-tab active">时间轴</div><div className="nv-tab">AI 结构</div><div className="nv-tab">正文目标</div></div>
    <div className="nv-form">
      <h3 style={{ margin: 0 }}>{node.title}</h3>
      <div className="nv-tl-inspector-pills"><span className="nv-pill">{kindLabel[node.kind]}</span><span className="nv-pill">当前：{modeLabel[mode]}</span></div>
      <TextFieldRow label="名称" value={draft.title} onChange={(v) => setDraft({ ...draft, title: v })} />
      <TextFieldRow label="短名" value={draft.shortTitle} onChange={(v) => setDraft({ ...draft, shortTitle: v })} />
      <SelectRow label="状态" value={draft.status} options={["confirmed", "draft", "candidate", "review", "deprecated"]} onChange={(v) => setDraft({ ...draft, status: v as GraphNode["status"] })} />
      <div className="nv-tl-two-col">
        <TextFieldRow label="T 顺序" value={draft.order} onChange={(v) => setDraft({ ...draft, order: v })} />
        <TextFieldRow label="持续长度" value={draft.duration} onChange={(v) => setDraft({ ...draft, duration: v })} />
      </div>
      <SelectFieldRow label="泳道" value={draft.lane} onChange={(v) => setDraft({ ...draft, lane: v })} options={makeLaneOptions(lanes, draft.lane)} />
      <TextFieldRow label="幕 / 阶段" value={draft.phase} onChange={(v) => setDraft({ ...draft, phase: v })} />
      <div className="nv-tl-two-col">
        <TextFieldRow label="章节" value={draft.chapter} onChange={(v) => setDraft({ ...draft, chapter: v })} />
        <TextFieldRow label="故事内时间" value={draft.storyTime} onChange={(v) => setDraft({ ...draft, storyTime: v })} />
      </div>
      <SelectFieldRow label="POV / 主视角" value={draft.povCharacterId} onChange={(v) => setDraft({ ...draft, povCharacterId: v })} options={[{ value: "", label: "未指定" }, ...characters.map((n) => ({ value: n.id, label: n.shortTitle ?? n.title }))]} />
      <SelectFieldRow label="地点" value={draft.locationNodeId} onChange={(v) => setDraft({ ...draft, locationNodeId: v })} options={[{ value: "", label: "未指定" }, ...locations.map((n) => ({ value: n.id, label: n.shortTitle ?? n.title }))]} />
      <TextFieldRow label="参与人物 ID（逗号分隔）" value={draft.participantNodeIds} onChange={(v) => setDraft({ ...draft, participantNodeIds: v })} />
      <TextFieldRow label="节拍 / Beat" value={draft.beat} onChange={(v) => setDraft({ ...draft, beat: v })} />
      <TextareaRow label="场景目标" value={draft.sceneGoal} onChange={(v) => setDraft({ ...draft, sceneGoal: v })} />
      <TextareaRow label="冲突" value={draft.conflict} onChange={(v) => setDraft({ ...draft, conflict: v })} />
      <TextareaRow label="结果 / 状态变化" value={draft.outcome} onChange={(v) => setDraft({ ...draft, outcome: v })} />
      <TextareaRow label="摘要" value={draft.summary} onChange={(v) => setDraft({ ...draft, summary: v })} />
      <TextFieldRow label="标签（逗号分隔）" value={draft.tagsText} onChange={(v) => setDraft({ ...draft, tagsText: v })} />
      <div className="nv-tl-two-col">
        <SelectFieldRow label="AI 是否读取" value={draft.aiOpen} onChange={(v) => setDraft({ ...draft, aiOpen: v })} options={[{ value: "true", label: "开放给 AI" }, { value: "false", label: "仅编辑器" }]} />
        <SelectFieldRow label="时间位置锁定" value={draft.locked} onChange={(v) => setDraft({ ...draft, locked: v })} options={[{ value: "false", label: "可移动" }, { value: "true", label: "锁定" }]} />
      </div>
      <label className="nv-field"><span>结构置信度：{draft.confidence}</span><input type="range" min={0} max={1} step={0.05} value={draft.confidence} onChange={(e) => setDraft({ ...draft, confidence: e.currentTarget.value })} /></label>
    </div>
    <div className="nv-actions">
      <button className="nv-button" onClick={() => setDraft(makeNodeDraft(node))}>重置</button>
      <button className="nv-button nv-button-primary" onClick={save}>保存时间轴字段</button>
    </div>
  </div>;
}

function buildTimelineModel(graph: GraphSnapshot, selected: NarrativeSelection, mode: TimelineViewMode, scale: TimelineScale, filter: TimelineFilter, onlyRelated: boolean, searchFilter?: SearchFilterState): TimelineModel {
  const unit = scale === "compact" ? 54 : scale === "normal" ? 70 : 92;
  const baseWidth = scale === "compact" ? 132 : scale === "normal" ? 168 : 230;
  const selectedRelated = computeRelatedNodeIds(graph.edges, selected);
  const lanes = makeLaneDefs(graph, mode).map((lane) => ({ ...lane, type: modeToLaneType(mode), cards: [] as TimelineCard[] }));
  const laneById = new Map(lanes.map((lane) => [lane.id, lane]));
  const searchIds = new Set(searchFilter?.resultNodeIds ?? []);
  const hasSearch = Boolean(searchFilter?.query.trim());
  const timelineNodes = graph.nodes.filter((node) => node.kind !== "project" && (shouldIncludeNode(node, mode) || searchIds.has(node.id)));

  timelineNodes.forEach((node, index) => {
    if (filter !== "all" && node.status !== filter) return;
    if (hasSearch && !searchIds.has(node.id)) return;
    const meta = getTimelineMeta(node, graph, index, mode);
    const related = hasSearch ? searchIds.has(node.id) : selected.kind === "empty" || selectedRelated.has(node.id);
    if (onlyRelated && !related) return;
    const laneId = resolveLaneId(node, meta, graph, mode, lanes);
    const lane = laneById.get(laneId) ?? lanes[0];
    if (!lane) return;
    const warnings = collectWarnings(node, meta);
    const width = Math.max(112, baseWidth + Math.max(0, meta.duration - 1) * unit + node.importance * 6);
    const card: TimelineCard = {
      id: `timeline_card_${node.id}`,
      nodeId: node.id,
      title: node.shortTitle ?? node.title,
      subtitle: node.subtitle ?? (meta.beat || kindLabel[node.kind]),
      kind: node.kind,
      status: node.status,
      tags: node.tags,
      order: meta.order,
      duration: meta.duration,
      laneId: lane.id,
      phase: meta.phase,
      storyTime: meta.storyTime,
      chapter: meta.chapter,
      povCharacterId: meta.povCharacterId,
      locationNodeId: meta.locationNodeId,
      participantNodeIds: meta.participantNodeIds,
      beat: meta.beat,
      sceneGoal: meta.sceneGoal,
      conflict: meta.conflict,
      outcome: meta.outcome,
      aiOpen: meta.aiOpen,
      locked: meta.locked,
      confidence: meta.confidence,
      importance: node.importance,
      x: 190 + meta.order * unit,
      width,
      y: lanes.findIndex((l) => l.id === lane.id) * 124,
      warnings,
      related
    };
    lane.cards.push(card);
  });

  for (const lane of lanes) lane.cards.sort((a, b) => a.order - b.order || b.importance - a.importance || a.title.localeCompare(b.title));
  const visibleLanes = lanes.filter((lane) => lane.cards.length > 0 || ["story", "foreshadow"].includes(mode));
  const cards = visibleLanes.flatMap((lane) => lane.cards);
  const cardByNodeId = new Map(cards.map((card) => [card.nodeId, card] as const));
  const links = graph.edges
    .filter((edge) => shouldShowLink(edge, mode))
    .map((edge) => ({ id: `timeline_link_${edge.id}`, edge, sourceCard: cardByNodeId.get(edge.source), targetCard: cardByNodeId.get(edge.target), label: edge.label ?? edge.kind, kind: edge.kind }))
    .filter((link) => link.sourceCard && link.targetCard) as TimelineLink[];
  const maxOrder = Math.max(12, ...cards.map((card) => card.order + card.duration), 30);
  const phases = makePhases(maxOrder);
  const issues = graph.issues.map((issue, i) => {
    const relatedCard = issue.nodeIds.map((id) => cardByNodeId.get(id)).find(Boolean);
    return {
      id: issue.id,
      title: issue.title,
      severity: issue.severity,
      nodeIds: issue.nodeIds,
      order: relatedCard?.order ?? Math.min(maxOrder, 2 + i * 3),
      laneId: relatedCard?.laneId ?? visibleLanes[0]?.id ?? "main"
    };
  });

  return {
    lanes: visibleLanes,
    cards,
    links,
    issues,
    maxOrder,
    phases,
    stats: {
      openForAI: cards.filter((card) => card.aiOpen).length,
      locked: cards.filter((card) => card.locked).length,
      warnings: cards.reduce((sum, card) => sum + card.warnings.length, 0),
      cards: cards.length,
      links: links.length
    }
  };
}

function makeLaneDefs(graph: GraphSnapshot, mode: TimelineViewMode) {
  if (mode === "story") return storyLaneDefs;
  if (mode === "foreshadow") return foreshadowLaneDefs;
  if (mode === "chapter") {
    const chapters = graph.nodes.filter((n) => n.kind === "chapter").sort((a, b) => getOrder(a, 0) - getOrder(b, 0)).slice(0, 8);
    if (chapters.length) return chapters.map((chapter, i) => ({ id: `chapter:${chapter.id}`, title: chapter.shortTitle ?? chapter.title, subtitle: chapter.summary?.slice(0, 28) || "章节/场景线", color: laneColors[i % laneColors.length] }));
    return Array.from({ length: 5 }, (_, i) => ({ id: `chapter:${i + 1}`, title: `第 ${i + 1} 章`, subtitle: "章节/场景线", color: laneColors[i % laneColors.length] }));
  }
  if (mode === "character") {
    const characters = graph.nodes.filter((n) => n.kind === "character").slice(0, 8);
    return characters.length ? characters.map((node, i) => ({ id: node.id, title: node.shortTitle ?? node.title, subtitle: "人物行程 / POV / 状态变化", color: laneColors[i % laneColors.length] })) : storyLaneDefs.slice(0, 3);
  }
  const locations = graph.nodes.filter((n) => n.kind === "location").slice(0, 8);
  return locations.length ? locations.map((node, i) => ({ id: node.id, title: node.shortTitle ?? node.title, subtitle: "地点占用 / 场景发生地", color: laneColors[i % laneColors.length] })) : storyLaneDefs.slice(0, 3);
}

function shouldIncludeNode(node: GraphNode, mode: TimelineViewMode) {
  if (node.kind === "project") return false;
  if (mode === "story") return ["event", "chapter", "proposition", "route", "item", "organization"].includes(node.kind);
  if (mode === "chapter") return ["event", "chapter", "proposition", "route", "item"].includes(node.kind);
  if (mode === "character") return ["event", "chapter", "proposition", "route", "item", "character"].includes(node.kind);
  if (mode === "location") return ["event", "chapter", "route", "location", "proposition", "item"].includes(node.kind);
  return ["event", "proposition", "item", "chapter"].includes(node.kind);
}

function resolveLaneId(node: GraphNode, meta: ReturnType<typeof getTimelineMeta>, graph: GraphSnapshot, mode: TimelineViewMode, lanes: Array<{ id: string }>) {
  if (mode === "story") {
    if (meta.lane && lanes.some((lane) => lane.id === meta.lane)) return meta.lane;
    if (node.kind === "event" || node.kind === "route") return "main";
    if (node.kind === "character" || node.kind === "organization") return "character";
    if (node.kind === "proposition" || node.kind === "item") return "secret";
    if (node.kind === "location") return "space";
    return "chapter";
  }
  if (mode === "foreshadow") {
    const incoming = graph.edges.filter((edge) => edge.target === node.id).map((e) => e.kind);
    const outgoing = graph.edges.filter((edge) => edge.source === node.id).map((e) => e.kind);
    if (incoming.includes("pays_off") || outgoing.includes("pays_off")) return "payoff";
    if (incoming.includes("reveals") || outgoing.includes("reveals")) return "reveal";
    if (incoming.includes("contradicts") || outgoing.includes("contradicts")) return "conflict";
    if (node.tags.some((t) => t.includes("误导"))) return "mislead";
    return "setup";
  }
  if (mode === "chapter") {
    if (meta.chapterNodeId && lanes.some((lane) => lane.id === `chapter:${meta.chapterNodeId}`)) return `chapter:${meta.chapterNodeId}`;
    const chapterNum = Number(String(meta.chapter).replace(/[^0-9]/g, "")) || 1;
    const lane = lanes[(chapterNum - 1) % lanes.length];
    return lane?.id ?? lanes[0]?.id ?? "chapter:1";
  }
  if (mode === "character") {
    const participant = meta.povCharacterId || meta.participantNodeIds.find((id) => lanes.some((lane) => lane.id === id));
    if (participant && lanes.some((lane) => lane.id === participant)) return participant;
    return stableLane(node.id, lanes);
  }
  const location = meta.locationNodeId;
  if (location && lanes.some((lane) => lane.id === location)) return location;
  return stableLane(node.id, lanes);
}

function getTimelineMeta(node: GraphNode, graph: GraphSnapshot, fallbackIndex: number, mode: TimelineViewMode) {
  const props = node.props ?? {};
  const order = getOrder(node, fallbackIndex + 1);
  const locatedEdge = graph.edges.find((edge) => edge.kind === "located_in" && (edge.source === node.id || edge.target === node.id));
  const participantEdges = graph.edges.filter((edge) => edge.kind === "participates_in" && (edge.source === node.id || edge.target === node.id));
  const locationNodeId = stringProp(props.locationNodeId) || resolveLocationIdFromEdge(locatedEdge, graph, node.id);
  const participantNodeIds = arrayProp(props.participantNodeIds);
  for (const edge of participantEdges) {
    const other = edge.source === node.id ? edge.target : edge.source;
    if (graph.nodes.find((n) => n.id === other && n.kind === "character") && !participantNodeIds.includes(other)) participantNodeIds.push(other);
  }
  const phase = stringProp(props.timelinePhase) || phaseForOrder(order);
  const chapter = stringProp(props.chapterNo) || (node.kind === "chapter" ? (node.shortTitle ?? node.title) : `第 ${Math.max(1, Math.ceil(order / 4))} 章`);
  return {
    order,
    duration: Math.max(1, Number(props.timelineDuration ?? (node.kind === "chapter" ? 2 : 1)) || 1),
    lane: stringProp(props.timelineLane),
    phase,
    storyTime: stringProp(props.storyTime),
    chapter,
    chapterNodeId: node.kind === "chapter" ? node.id : stringProp(props.chapterNodeId),
    povCharacterId: stringProp(props.povCharacterId) || participantNodeIds[0] || "",
    locationNodeId,
    participantNodeIds,
    beat: stringProp(props.beat) || defaultBeat(node, order, mode),
    sceneGoal: stringProp(props.sceneGoal),
    conflict: stringProp(props.conflict),
    outcome: stringProp(props.outcome),
    aiOpen: props.aiOpen === false ? false : true,
    locked: props.timelineLocked === true,
    confidence: Math.max(0, Math.min(1, Number(props.timelineConfidence ?? (node.status === "confirmed" ? 0.85 : 0.45))))
  };
}

function getOrder(node: GraphNode, fallback: number) {
  const raw = Number(node.props?.timelineOrder);
  if (Number.isFinite(raw)) return clampOrder(raw);
  const fromId = Number(String(node.id).replace(/\D/g, ""));
  if (Number.isFinite(fromId) && fromId > 0) return clampOrder(Math.ceil(fromId / 2));
  return clampOrder(fallback);
}

function collectWarnings(node: GraphNode, meta: ReturnType<typeof getTimelineMeta>) {
  const warnings: string[] = [];
  if (node.kind === "event" && !meta.sceneGoal) warnings.push("缺少场景目标");
  if (["event", "chapter", "route"].includes(node.kind) && !meta.locationNodeId) warnings.push("未指定地点");
  if (["event", "chapter"].includes(node.kind) && !meta.povCharacterId) warnings.push("未指定 POV/主视角");
  if (meta.confidence < 0.5) warnings.push("结构置信度偏低");
  return warnings;
}

function shouldShowLink(edge: GraphEdge, mode: TimelineViewMode) {
  if (edge.visibility === "hidden") return false;
  if (mode === "foreshadow") return ["foreshadows", "pays_off", "reveals", "contradicts", "causes"].includes(edge.kind);
  if (mode === "character") return ["participates_in", "relationship", "causes", "reveals", "supports", "contradicts"].includes(edge.kind);
  if (mode === "location") return ["located_in", "causes", "reveals", "supports", "contradicts"].includes(edge.kind);
  return ["causes", "foreshadows", "pays_off", "reveals", "supports", "contradicts"].includes(edge.kind);
}

function computeRelatedNodeIds(edges: GraphEdge[], selected: NarrativeSelection) {
  const ids = new Set<string>();
  if (selected.kind === "node") ids.add(selected.nodeId);
  if (selected.kind === "edge") {
    const edge = edges.find((e) => e.id === selected.edgeId);
    if (edge) {
      ids.add(edge.source);
      ids.add(edge.target);
    }
  }
  if (selected.kind === "node") {
    for (const edge of edges) {
      if (edge.source === selected.nodeId) ids.add(edge.target);
      if (edge.target === selected.nodeId) ids.add(edge.source);
    }
  }
  return ids;
}

function makePhases(maxOrder: number): TimelinePhase[] {
  return phaseTemplates.map((phase, index) => {
    const next = phaseTemplates[index + 1];
    return { ...phase, start: Math.min(phase.start, maxOrder), end: Math.min(next?.start ?? maxOrder, maxOrder) };
  }).filter((phase) => phase.end > phase.start || phase.id === "act3");
}

function phaseForOrder(order: number) {
  const match = phaseTemplates.slice().reverse().find((phase) => order >= phase.start);
  return match?.title ?? "开端";
}

function defaultBeat(node: GraphNode, order: number, mode: TimelineViewMode) {
  if (node.kind === "event") return order % 5 === 0 ? "转折" : "推进";
  if (node.kind === "proposition") return mode === "foreshadow" ? "信息投放" : "设定/命题";
  if (node.kind === "chapter") return "章节落点";
  if (node.kind === "route") return "移动/路线";
  return "时间点";
}

function orderToX(order: number, maxOrder: number, width: number) {
  return 190 + (clampOrder(order) / Math.max(1, maxOrder)) * (width - 260);
}

function stableLane(id: string, lanes: Array<{ id: string }>) {
  if (!lanes.length) return "main";
  let hash = 0;
  for (const ch of id) hash += ch.charCodeAt(0);
  return lanes[hash % lanes.length].id;
}

function modeToLaneType(mode: TimelineViewMode): TimelineLane["type"] {
  if (mode === "story") return "story";
  if (mode === "chapter") return "chapter";
  if (mode === "character") return "character";
  if (mode === "location") return "location";
  return "foreshadow";
}

function makeNodeDraft(node: GraphNode): TimelineNodeDraft {
  const props = node.props ?? {};
  return {
    title: node.title,
    shortTitle: node.shortTitle ?? "",
    status: node.status,
    summary: node.summary ?? "",
    tagsText: node.tags.join(", "),
    order: String(getOrder(node, 1)),
    duration: String(Math.max(1, Number(props.timelineDuration ?? (node.kind === "chapter" ? 2 : 1)) || 1)),
    lane: stringProp(props.timelineLane) || (node.kind === "proposition" || node.kind === "item" ? "secret" : node.kind === "chapter" ? "chapter" : "main"),
    phase: stringProp(props.timelinePhase) || phaseForOrder(getOrder(node, 1)),
    storyTime: stringProp(props.storyTime),
    chapter: stringProp(props.chapterNo) || (node.kind === "chapter" ? (node.shortTitle ?? node.title) : ""),
    povCharacterId: stringProp(props.povCharacterId),
    locationNodeId: stringProp(props.locationNodeId),
    participantNodeIds: arrayProp(props.participantNodeIds).join(", "),
    beat: stringProp(props.beat),
    sceneGoal: stringProp(props.sceneGoal),
    conflict: stringProp(props.conflict),
    outcome: stringProp(props.outcome),
    aiOpen: props.aiOpen === false ? "false" : "true",
    locked: props.timelineLocked === true ? "true" : "false",
    confidence: String(Math.max(0, Math.min(1, Number(props.timelineConfidence ?? (node.status === "confirmed" ? 0.85 : 0.45)))))
  };
}

function makeLaneOptions(lanes: TimelineLane[], current: string) {
  const options = lanes.map((lane) => ({ value: lane.id, label: lane.title }));
  if (current && !options.some((item) => item.value === current)) options.unshift({ value: current, label: current });
  return options.length ? options : storyLaneDefs.map((lane) => ({ value: lane.id, label: lane.title }));
}

function makeTimelineNode(order: number): GraphNode {
  const id = `node_timeline_${Date.now()}`;
  return {
    id,
    kind: "event",
    title: "新时间点",
    shortTitle: "新事件",
    subtitle: "关键事件",
    summary: "在这里描述这个时间点发生了什么，以及它如何推进人物目标或主线冲突。",
    importance: 3,
    status: "draft",
    tags: ["主线", "时间轴"],
    x: 520 + (order % 6) * 20,
    y: 360 + (order % 5) * 20,
    props: {
      timelineOrder: order,
      timelineDuration: 1,
      timelineLane: "main",
      timelinePhase: phaseForOrder(order),
      aiOpen: true,
      timelineLocked: false,
      timelineConfidence: 0.4,
      beat: "待设计",
      sceneGoal: "",
      conflict: "",
      outcome: ""
    }
  };
}

function resolveLocationIdFromEdge(edge: GraphEdge | undefined, graph: GraphSnapshot, nodeId: Id) {
  if (!edge) return "";
  const other = edge.source === nodeId ? edge.target : edge.source;
  const otherNode = graph.nodes.find((node) => node.id === other);
  return otherNode?.kind === "location" ? other : "";
}

function stringProp(value: unknown) {
  return typeof value === "string" ? value : value == null ? "" : String(value);
}

function arrayProp(value: unknown) {
  if (Array.isArray(value)) return value.map((item) => String(item)).filter(Boolean);
  if (typeof value === "string") return splitIds(value);
  return [];
}

function splitIds(value: string) {
  return value.split(",").map((item) => item.trim()).filter(Boolean);
}

function clampOrder(value: number) {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(40, Math.round(value)));
}
