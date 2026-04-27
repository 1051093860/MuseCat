"use client";

import { useMemo, useState } from "react";
import type { DimensionFilter, GraphEdge, GraphNode, GraphSnapshot, NarrativeSelection } from "../core/types";

type TimelineLane = "event" | "chapter" | "proposition" | "issue";

type TimelineItem = {
  id: string;
  nodeId?: string;
  issueId?: string;
  lane: TimelineLane;
  title: string;
  subtitle: string;
  order: number;
  phase: string;
  severity?: string;
  importance: number;
  related: boolean;
  active: boolean;
};

const laneLabels: Record<TimelineLane, string> = {
  event: "主要事件",
  chapter: "章节 / 场景",
  proposition: "命题 / 线索",
  issue: "待协调项"
};

const laneHelp: Record<TimelineLane, string> = {
  event: "事件推进、转折、揭示与回收",
  chapter: "章节大纲或场景落点",
  proposition: "秘密、规则、谣言、误解等信息披露",
  issue: "影响当前阶段的一致性问题"
};

const phaseOrder = ["项目简介", "血色婚礼之前", "血色婚礼之后", "风暴开始"];

export function TimelineStrip({
  graph,
  selected,
  dimensionFilter,
  onSelect,
  onChangePhase
}: {
  graph: GraphSnapshot;
  selected: NarrativeSelection;
  dimensionFilter: DimensionFilter;
  onSelect: (selection: NarrativeSelection) => void;
  onChangePhase: (patch: Partial<DimensionFilter>) => void;
}) {
  const [zoom, setZoom] = useState<"compact" | "normal" | "wide">("normal");
  const [onlyRelated, setOnlyRelated] = useState(false);

  const model = useMemo(
    () => buildTimelineModel(graph, selected, dimensionFilter.eventPhase),
    [graph, selected, dimensionFilter.eventPhase]
  );

  const visibleItems = onlyRelated
    ? model.items.filter((item) => item.related || item.active || item.order === 0)
    : model.items;

  const width = zoom === "compact" ? 980 : zoom === "wide" ? 1680 : 1260;
  const selectedTitle = selected.kind === "node"
    ? graph.nodes.find((n) => n.id === selected.nodeId)?.title
    : selected.kind === "edge"
      ? graph.edges.find((e) => e.id === selected.edgeId)?.label ?? "选中关系"
      : "根节点 / 全局大纲";

  return (
    <div className="nv-timeline-shell">
      <div className="nv-timeline-header">
        <div>
          <div className="nv-timeline-title">故事时间轴</div>
          <div className="nv-timeline-subtitle">
            当前阶段：<strong>{dimensionFilter.eventPhase}</strong> · 聚焦：{selectedTitle}
          </div>
        </div>
        <div className="nv-timeline-actions">
          <button className={`nv-button ${!onlyRelated ? "nv-button-primary" : ""}`} onClick={() => setOnlyRelated(false)}>全部</button>
          <button className={`nv-button ${onlyRelated ? "nv-button-primary" : ""}`} onClick={() => setOnlyRelated(true)}>仅相关</button>
          <button className={`nv-button ${zoom === "compact" ? "nv-button-primary" : ""}`} onClick={() => setZoom("compact")}>紧凑</button>
          <button className={`nv-button ${zoom === "normal" ? "nv-button-primary" : ""}`} onClick={() => setZoom("normal")}>标准</button>
          <button className={`nv-button ${zoom === "wide" ? "nv-button-primary" : ""}`} onClick={() => setZoom("wide")}>展开</button>
        </div>
      </div>

      <div className="nv-timeline-phasebar">
        {phaseOrder.map((phase, index) => {
          const active = phase === dimensionFilter.eventPhase || (dimensionFilter.eventPhase === "全部" && index === 0);
          return (
            <button
              key={phase}
              className={`nv-timeline-phase ${active ? "active" : ""}`}
              onClick={() => onChangePhase({ eventPhase: phase })}
              title={`切换到：${phase}`}
            >
              <span>{index + 1}</span>{phase}
            </button>
          );
        })}
        <button
          className={`nv-timeline-phase ${dimensionFilter.eventPhase === "全部" ? "active" : ""}`}
          onClick={() => onChangePhase({ eventPhase: "全部" })}
        >
          <span>∗</span>全部
        </button>
      </div>

      <div className="nv-timeline-scroll">
        <div className="nv-timeline-board" style={{ width }}>
          <TimelineRuler width={width} activeOrder={model.activeOrder} maxOrder={model.maxOrder} />
          {(Object.keys(laneLabels) as TimelineLane[]).map((lane) => (
            <div className="nv-timeline-lane" key={lane}>
              <div className="nv-timeline-lane-label">
                <strong>{laneLabels[lane]}</strong>
                <small>{laneHelp[lane]}</small>
              </div>
              <div className="nv-timeline-track">
                {visibleItems.filter((item) => item.lane === lane).map((item) => (
                  <TimelineMarker
                    key={item.id}
                    item={item}
                    maxOrder={model.maxOrder}
                    activeOrder={model.activeOrder}
                    onClick={() => {
                      if (item.nodeId) onSelect({ kind: "node", nodeId: item.nodeId });
                      if (item.phase) onChangePhase({ eventPhase: item.phase });
                    }}
                  />
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function TimelineRuler({ width, activeOrder, maxOrder }: { width: number; activeOrder: number; maxOrder: number }) {
  const ticks = Array.from({ length: maxOrder + 1 }, (_, i) => i);
  const activeX = orderToPercent(activeOrder, maxOrder);
  return (
    <div className="nv-timeline-ruler">
      <div className="nv-timeline-active-line" style={{ left: `${activeX}%` }} />
      {ticks.map((tick) => {
        const x = orderToPercent(tick, maxOrder);
        return (
          <div key={tick} className="nv-timeline-tick" style={{ left: `${x}%` }}>
            <span />
            {tick % 2 === 0 ? <small>{tick === 0 ? "起点" : `T${tick}`}</small> : null}
          </div>
        );
      })}
      <div className="nv-timeline-past" style={{ width: `${activeX}%` }} />
      <div className="nv-timeline-width-hint">{width}px</div>
    </div>
  );
}

function TimelineMarker({
  item,
  maxOrder,
  activeOrder,
  onClick
}: {
  item: TimelineItem;
  maxOrder: number;
  activeOrder: number;
  onClick: () => void;
}) {
  const x = orderToPercent(item.order, maxOrder);
  const past = item.order < activeOrder;
  const future = item.order > activeOrder;
  const size = item.active ? "large" : item.related ? "medium" : item.importance >= 4 ? "medium" : "small";
  return (
    <button
      className={`nv-timeline-marker ${item.lane} ${size} ${item.active ? "active" : ""} ${item.related ? "related" : ""} ${past ? "past" : ""} ${future ? "future" : ""} severity-${item.severity ?? "none"}`}
      style={{ left: `${x}%` }}
      onClick={onClick}
      title={`${item.title}\n${item.subtitle}\n阶段：${item.phase}`}
    >
      <span className="nv-timeline-dot" />
      <span className="nv-timeline-card">
        <strong>{item.title}</strong>
        <small>{item.subtitle}</small>
      </span>
    </button>
  );
}

function buildTimelineModel(graph: GraphSnapshot, selected: NarrativeSelection, activePhase: string) {
  const nodeById = new Map(graph.nodes.map((node) => [node.id, node]));
  const relatedNodeIds = computeRelatedNodeIds(graph.edges, selected);
  const items: TimelineItem[] = [];

  const root = graph.nodes.find((node) => node.kind === "project") ?? graph.nodes[0];
  if (root) {
    items.push({
      id: `tl_${root.id}`,
      nodeId: root.id,
      lane: "event",
      title: root.shortTitle ?? root.title,
      subtitle: "项目根节点 / 小说简介",
      order: 0,
      phase: "项目简介",
      importance: root.importance,
      related: selected.kind === "empty" || selected.kind === "node" && selected.nodeId === root.id,
      active: selected.kind === "node" && selected.nodeId === root.id
    });
  }

  const timelineNodes = graph.nodes.filter((node) => ["event", "chapter", "proposition"].includes(node.kind));
  timelineNodes.forEach((node, index) => {
    const order = Number(node.props?.timelineOrder ?? index + 1);
    const lane = node.kind === "chapter" ? "chapter" : node.kind === "proposition" ? "proposition" : "event";
    const phase = phaseForOrder(order);
    items.push({
      id: `tl_${node.id}`,
      nodeId: node.id,
      lane,
      title: node.shortTitle ?? node.title,
      subtitle: node.subtitle ?? node.tags.slice(0, 2).join(" / ") ?? node.kind,
      order,
      phase,
      importance: node.importance,
      related: relatedNodeIds.has(node.id),
      active: selected.kind === "node" && selected.nodeId === node.id
    });
  });

  graph.issues.forEach((issue, index) => {
    const firstNode = issue.nodeIds.map((id) => nodeById.get(id)).find(Boolean);
    const order = Number(firstNode?.props?.timelineOrder ?? 2 + index * 3);
    items.push({
      id: `tl_${issue.id}`,
      issueId: issue.id,
      lane: "issue",
      title: issue.title,
      subtitle: `${issue.severity} · 涉及 ${issue.nodeIds.length} 节点`,
      order,
      phase: phaseForOrder(order),
      severity: issue.severity,
      importance: issue.severity === "critical" ? 5 : issue.severity === "high" ? 4 : issue.severity === "medium" ? 3 : 2,
      related: issue.nodeIds.some((id) => relatedNodeIds.has(id) || (selected.kind === "node" && selected.nodeId === id)),
      active: false
    });
  });

  const maxOrder = Math.max(10, ...items.map((item) => item.order));
  const activeOrder = activePhase === "全部" ? 0 : phaseToOrder(activePhase, maxOrder);
  items.sort((a, b) => a.order - b.order || b.importance - a.importance || a.title.localeCompare(b.title));

  return { items, maxOrder, activeOrder };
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

function phaseForOrder(order: number) {
  if (order <= 1) return "项目简介";
  if (order <= 8) return "血色婚礼之前";
  if (order <= 15) return "血色婚礼之后";
  return "风暴开始";
}

function phaseToOrder(phase: string, maxOrder: number) {
  if (phase === "项目简介") return 0;
  if (phase === "血色婚礼之前") return Math.min(6, maxOrder);
  if (phase === "血色婚礼之后") return Math.min(12, maxOrder);
  if (phase === "风暴开始") return Math.min(18, maxOrder);
  return 0;
}

function orderToPercent(order: number, maxOrder: number) {
  return Math.max(2.2, Math.min(97.8, 4 + (order / Math.max(1, maxOrder)) * 92));
}
