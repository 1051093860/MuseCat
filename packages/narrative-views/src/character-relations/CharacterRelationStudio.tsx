"use client";
import { useEffect, useState } from "react";
import { WorkspaceNav, WorkspaceShell } from "../shell/WorkspaceShell";
import { SearchBox } from "../controls/SearchBox";
import { ScopeAxisPanel } from "../controls/ScopeAxisPanel";
import { EmptyInspector } from "../inspector/NodeInspector";
import { SelectRow, TextFieldRow } from "../inspector/FieldRows";
import { useStudioData } from "../core/state/useStudioData";
import type { CharacterRelationship, NarrativePatch } from "../core/types";
import { CharacterRelationCanvas } from "./CharacterRelationCanvas";

const relationLabels: Record<string,string> = { blood:"血缘", ally:"盟友", enemy:"敌对", trust:"信任", hatred:"仇恨", power:"权力", trade:"利益", knowledge:"知道/相信", love:"情感", shared_experience:"共同经历" };

function RelationshipInspector({ rel, onCommit }: { rel?: CharacterRelationship; onCommit: (p: NarrativePatch[]) => void }) {
  const [draft, setDraft] = useState(rel);
  useEffect(() => setDraft(rel), [rel]);
  if (!rel || !draft) return null;
  return <div><div className="nv-tabs"><div className="nv-tab active">关系</div><div className="nv-tab">时空</div><div className="nv-tab">证据</div></div><div className="nv-form"><h3>{rel.label}</h3><TextFieldRow label="标签" value={draft.label} onChange={(v) => setDraft({ ...draft, label:v })} /><SelectRow label="状态" value={draft.status} options={["active", "historical", "broken", "hidden"]} onChange={(v) => setDraft({ ...draft, status:v as any })} /><label className="nv-field"><span>强度：{draft.strength}</span><input type="range" min={-5} max={5} value={draft.strength} onChange={(e) => setDraft({ ...draft, strength:Number(e.target.value) })} /></label></div><div className="nv-actions"><button className="nv-button nv-button-primary" onClick={() => onCommit([{ kind:"update_relationship", relationshipId: rel.id, patch:{ label:draft.label, status:draft.status, strength:draft.strength } }])}>保存关系</button></div></div>;
}

export function CharacterRelationStudio() {
  const { state, actions } = useStudioData();
  const selectedCharacterNodeId = state.selected.kind === "character" ? state.selected.characterNodeId : undefined;
  const selectedRelationshipId = state.selected.kind === "relationship" ? state.selected.relationshipId : undefined;
  const selectedChar = selectedCharacterNodeId ? [...state.characters.characters, ...state.characters.groups].find((c) => c.id === selectedCharacterNodeId) : undefined;
  const selectedRel = selectedRelationshipId ? state.characters.relationships.find((r) => r.id === selectedRelationshipId) : undefined;
  const relationKinds = Object.keys(relationLabels);
  return <WorkspaceShell
    title="人物关系视图"
    icon="☷"
    viewName="人物关系总览"
    nav={<WorkspaceNav />}
    search={<SearchBox placeholder="搜索人物、关系、组织..." onSearch={actions.search} nodes={state.graph.nodes} results={state.searchResults} onSelectNode={(nodeId) => actions.select({ kind: "node", nodeId })} />}
    leftPanel={<><div className="nv-section"><div className="nv-section-title"><span>关系类型</span><button className="nv-button" onClick={() => actions.setRelationshipKinds([])}>全部</button></div><div className="nv-list">{relationKinds.map((k) => <div key={k} className={`nv-list-row ${state.filters.typeFilter.relationshipKinds.includes(k) ? "active" : ""}`} onClick={() => { const cur = state.filters.typeFilter.relationshipKinds; actions.setRelationshipKinds(cur.includes(k) ? cur.filter((x) => x !== k) : [...cur, k]); }}><span>{relationLabels[k]}</span><small>{k}</small></div>)}</div></div><ScopeAxisPanel value={state.filters.dimensionFilter} onChange={actions.setDimensionFilter} /></>}
    canvas={<CharacterRelationCanvas snapshot={state.characters} selected={state.selected} relationshipKinds={state.filters.typeFilter.relationshipKinds} onSelect={actions.select} />}
    rightPanel={selectedChar ? <div><div className="nv-tabs"><div className="nv-tab active">概览</div><div className="nv-tab">关系</div><div className="nv-tab">事件</div><div className="nv-tab">信息</div></div><div className="nv-form"><h2>{selectedChar.title}</h2><span className="nv-pill">{selectedChar.subtitle}</span><p style={{ color:"#94a3b8", lineHeight:1.7 }}>{selectedChar.summary}</p><button className="nv-button nv-button-primary">编辑人物</button></div></div> : selectedRel ? <RelationshipInspector rel={selectedRel} onCommit={actions.commit} /> : <EmptyInspector title="人物关系" text="选择人物或关系边，查看关系列表、关系变化和编辑状态。" />}
    bottomPanel={<><div className="nv-panel"><h4>关系时间轴</h4>{state.characters.events.map((e) => <div key={e.id} className="nv-list-row"><span>{e.title}</span><small>{e.timeLabel}</small></div>)}</div><div className="nv-panel"><h4>动态变化</h4>{state.characters.relationships.slice(0,4).map((r) => <div key={r.id} className="nv-list-row"><span>{r.label}</span><small>{r.status}</small></div>)}</div><div className="nv-panel"><h4>关系统计</h4><p style={{ color:"#94a3b8" }}>总计 {state.characters.relationships.length} 条关系，当前显示 {state.filters.typeFilter.relationshipKinds.length || "全部"}。</p></div></>}
  />;
}
