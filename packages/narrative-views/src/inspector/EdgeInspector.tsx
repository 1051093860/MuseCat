"use client";
import { useEffect, useState } from "react";
import type { GraphEdge, GraphNode, NarrativePatch } from "../core/types";
import { SelectRow, TextFieldRow } from "./FieldRows";

export function EdgeInspector({ edge, nodes, onCommit }: { edge?: GraphEdge; nodes: GraphNode[]; onCommit: (patches: NarrativePatch[]) => void }) {
  const [draft, setDraft] = useState(edge);
  useEffect(() => setDraft(edge), [edge]);
  if (!edge || !draft) return null;
  const source = nodes.find((n) => n.id === edge.source)?.title ?? edge.source;
  const target = nodes.find((n) => n.id === edge.target)?.title ?? edge.target;
  return (
    <div>
      <div className="nv-tabs"><div className="nv-tab active">关系</div><div className="nv-tab">时空</div><div className="nv-tab">影响</div></div>
      <div className="nv-form">
        <h3 style={{ margin: 0 }}>{source} → {target}</h3>
        <span className="nv-pill">{edge.kind}</span>
        <TextFieldRow label="显示标签" value={draft.label ?? ""} onChange={(v) => setDraft({ ...draft, label: v })} />
        <SelectRow label="状态" value={draft.status ?? "active"} options={["active", "historical", "hypothetical", "deprecated", "contradicted"]} onChange={(v) => setDraft({ ...draft, status: v as any })} />
        <label className="nv-field"><span>强度：{draft.strength ?? 1}</span><input type="range" min={1} max={5} value={draft.strength ?? 1} onChange={(e) => setDraft({ ...draft, strength: Number(e.target.value) })} /></label>
        <SelectRow label="可见性" value={draft.visibility ?? "graph"} options={["graph", "inspector", "hidden", "retrieval_only"]} onChange={(v) => setDraft({ ...draft, visibility: v as any })} />
      </div>
      <div className="nv-actions"><button className="nv-button nv-button-primary" onClick={() => onCommit([{ kind: "update_edge", edgeId: edge.id, patch: { label: draft.label, status: draft.status, strength: draft.strength, visibility: draft.visibility } }])}>保存关系</button></div>
    </div>
  );
}
