"use client";
import type { NodeKind } from "../core/types";

const labels: Record<NodeKind, string> = {
  project: "项目",
  character: "人物", event: "事件", location: "地点", organization: "组织", item: "物品", proposition: "命题", chapter: "章节", route: "路线"
};

export function TypeFilterPanel({ selected, onChange }: { selected: NodeKind[]; onChange: (kinds: NodeKind[]) => void }) {
  const kinds = Object.keys(labels) as NodeKind[];
  return (
    <div className="nv-section">
      <div className="nv-section-title"><span>类型过滤</span><button className="nv-button" onClick={() => onChange([])}>全部</button></div>
      <div className="nv-list">
        {kinds.map((kind) => {
          const active = selected.includes(kind);
          return <div key={kind} className={`nv-list-row ${active ? "active" : ""}`} onClick={() => onChange(active ? selected.filter((k) => k !== kind) : [...selected, kind])}><span>{labels[kind]}</span><small>{kind}</small></div>;
        })}
      </div>
    </div>
  );
}
