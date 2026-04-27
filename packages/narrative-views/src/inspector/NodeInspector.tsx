"use client";
import { useEffect, useState } from "react";
import type { GraphNode, NarrativePatch } from "../core/types";
import { SelectRow, TextareaRow, TextFieldRow } from "./FieldRows";

export function NodeInspector({ node, onCommit }: { node?: GraphNode; onCommit: (patches: NarrativePatch[]) => void }) {
  const [draft, setDraft] = useState(node);
  useEffect(() => setDraft(node), [node]);
  if (!node || !draft) return <EmptyInspector title="未选中" text="在画布中选择一个节点，以查看和编辑详细信息。" />;
  return (
    <div>
      <div className="nv-tabs"><div className="nv-tab active">概览</div><div className="nv-tab">关系</div><div className="nv-tab">时空</div><div className="nv-tab">引用</div></div>
      <div className="nv-form">
        <h3 style={{ margin: 0 }}>{node.title}</h3>
        <span className="nv-pill">{node.kind}</span>
        <TextFieldRow label="名称" value={draft.title} onChange={(v) => setDraft({ ...draft, title: v })} />
        <TextFieldRow label="短名" value={draft.shortTitle ?? ""} onChange={(v) => setDraft({ ...draft, shortTitle: v })} />
        <SelectRow label="状态" value={draft.status} options={["confirmed", "draft", "candidate", "review", "deprecated"]} onChange={(v) => setDraft({ ...draft, status: v as any })} />
        <label className="nv-field"><span>重要性：{draft.importance}</span><input type="range" min={1} max={5} value={draft.importance} onChange={(e) => setDraft({ ...draft, importance: Number(e.target.value) })} /></label>
        <TextareaRow label="摘要" value={draft.summary ?? ""} onChange={(v) => setDraft({ ...draft, summary: v })} />
        <TextFieldRow label="标签（逗号分隔）" value={draft.tags.join(", ")} onChange={(v) => setDraft({ ...draft, tags: v.split(",").map((x) => x.trim()).filter(Boolean) })} />
      </div>
      <div className="nv-actions">
        <button className="nv-button" onClick={() => setDraft(node)}>重置</button>
        <button className="nv-button nv-button-primary" onClick={() => onCommit([{ kind: "update_node", nodeId: node.id, patch: { title: draft.title, shortTitle: draft.shortTitle, status: draft.status, importance: draft.importance, summary: draft.summary, tags: draft.tags } }])}>保存节点</button>
      </div>
    </div>
  );
}

export function EmptyInspector({ title, text }: { title?: string; text?: string }) {
  return <div className="nv-section" style={{ borderBottom: 0, paddingTop: 24 }}><h2>{title ?? "未选中"}</h2><p style={{ color: "#94a3b8", lineHeight: 1.7 }}>{text ?? "选择一个对象进行编辑。"}</p><div className="nv-list"><button className="nv-button">＋ 新增节点</button><button className="nv-button">🔗 新增关系</button><button className="nv-button">🛡 运行一致性检查</button></div></div>;
}
