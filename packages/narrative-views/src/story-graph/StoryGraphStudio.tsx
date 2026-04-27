"use client";
import { WorkspaceNav, WorkspaceShell } from "../shell/WorkspaceShell";
import { SearchBox } from "../controls/SearchBox";
import { TypeFilterPanel } from "../controls/TypeFilterPanel";
import { ScopeAxisPanel } from "../controls/ScopeAxisPanel";
import { EdgeInspector } from "../inspector/EdgeInspector";
import { NodeInspector, EmptyInspector } from "../inspector/NodeInspector";
import { useStudioData } from "../core/state/useStudioData";
import { StoryGraphCanvas } from "./StoryGraphCanvas";

export function StoryGraphStudio() {
  const { state, actions } = useStudioData();
  const selectedNodeId = state.selected.kind === "node" ? state.selected.nodeId : undefined;
  const selectedEdgeId = state.selected.kind === "edge" ? state.selected.edgeId : undefined;
  const selectedNode = selectedNodeId ? state.graph.nodes.find((n) => n.id === selectedNodeId) : undefined;
  const selectedEdge = selectedEdgeId ? state.graph.edges.find((e) => e.id === selectedEdgeId) : undefined;
  return <WorkspaceShell
    title="故事图编辑器"
    icon="▣"
    viewName="总览"
    nav={<WorkspaceNav />}
    search={<SearchBox onSearch={actions.search} nodes={state.graph.nodes} results={state.searchResults} onSelectNode={(nodeId) => actions.select({ kind: "node", nodeId })} />}
    leftPanel={<>
      <TypeFilterPanel selected={state.filters.typeFilter.nodeKinds} onChange={actions.setTypeKinds} />
      <ScopeAxisPanel value={state.filters.dimensionFilter} onChange={actions.setDimensionFilter} />
      <div className="nv-section">
        <div className="nv-section-title"><span>层次聚焦</span><small>选中节点邻居</small></div>
        <div className="nv-depth-buttons">
          {[1, 2, 3].map((depth) => (
            <button
              key={depth}
              className={`nv-button ${state.filters.typeFilter.neighborDepth === depth ? "nv-button-primary" : ""}`}
              onClick={() => actions.setNeighborDepth(depth as 1 | 2 | 3)}
            >
              {depth} 层
            </button>
          ))}
        </div>
        <p className="nv-help-text">选中节点后，画布只展开指定深度内的邻居；未选中时以小说简介为中心显示，其它节点沉到背景层。</p>
      </div>
      <div className="nv-section"><div className="nv-section-title"><span>状态 / 图层</span></div><div className="nv-list"><div className="nv-list-row">候选边 <small>45</small></div><div className="nv-list-row">待协调 <small>18</small></div><div className="nv-list-row">引用原作 <small>548</small></div></div></div>
    </>}
    canvas={<StoryGraphCanvas graph={state.graph} selected={state.selected} typeFilter={state.filters.typeFilter} searchFilter={state.filters.searchFilter} onSelect={actions.select} />}
    rightPanel={selectedNode ? <NodeInspector node={selectedNode} onCommit={actions.commit} /> : selectedEdge ? <EdgeInspector edge={selectedEdge} nodes={state.graph.nodes} onCommit={actions.commit} /> : <EmptyInspector title="未选中" text="在故事图中选择一个节点或关系，以查看和编辑详细信息。" />}
    status={<><span>节点 {state.graph.nodes.length} · 边 {state.graph.edges.length}</span><span>Patch {state.patches.length}</span></>}
  />;
}
