"use client";
import type { MapDocument } from "../core/types";

export function MapTreePanel({ maps, activeMapId, onSelect, onCreateChild }: { maps: MapDocument[]; activeMapId: string; onSelect: (id: string) => void; onCreateChild: (parentId?: string) => void }) {
  const render = (parentId?: string, depth = 0) => maps.filter((m) => m.parentId === parentId).map((m) => <div key={m.id}>
    <div className={`nv-list-row ${m.id === activeMapId ? "active" : ""}`} style={{ paddingLeft: 8 + depth * 14 }} onClick={() => onSelect(m.id)}><span>{depth ? "↳ " : "▾ "}{m.title}</span><small>{m.kind}</small></div>
    {render(m.id, depth + 1)}
  </div>);
  return <div className="nv-section"><div className="nv-section-title"><span>地图树</span><button className="nv-button" onClick={() => onCreateChild(activeMapId)}>＋</button></div><input className="nv-input" style={{ width: "100%", minWidth: 0, marginBottom: 8 }} placeholder="搜索地图..." /><div className="nv-list">{render()}</div></div>;
}
