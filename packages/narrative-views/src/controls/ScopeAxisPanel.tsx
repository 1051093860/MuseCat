"use client";
import type { DimensionFilter } from "../core/types";

export function ScopeAxisPanel({ value, onChange }: { value: DimensionFilter; onChange: (patch: Partial<DimensionFilter>) => void }) {
  return (
    <div className="nv-section">
      <div className="nv-section-title"><span>时空过滤</span></div>
      <div className="nv-form" style={{ padding: 0 }}>
        <label className="nv-field"><span>时间线</span><select className="nv-select" value={value.timeline} onChange={(e) => onChange({ timeline: e.target.value })}><option>主线时间线</option><option>同人分支</option><option>隐藏世界线</option></select></label>
        <label className="nv-field"><span>地点范围</span><select className="nv-select" value={value.space} onChange={(e) => onChange({ space: e.target.value })}><option>全部地点</option><option>临冬城</option><option>君临城</option><option>北境</option></select></label>
        <label className="nv-field"><span>事件阶段</span><select className="nv-select" value={value.eventPhase} onChange={(e) => onChange({ eventPhase: e.target.value })}><option>全部</option><option>项目简介</option><option>血色婚礼之前</option><option>血色婚礼之后</option><option>风暴开始</option></select></label>
        <label style={{ display: "flex", gap: 8, alignItems: "center" }}><input type="checkbox" checked={value.includeHistorical} onChange={(e) => onChange({ includeHistorical: e.target.checked })} /> 显示历史状态</label>
      </div>
    </div>
  );
}
