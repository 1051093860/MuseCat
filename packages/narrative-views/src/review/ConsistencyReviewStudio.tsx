"use client";
import { WorkspaceNav, WorkspaceShell } from "../shell/WorkspaceShell";
import { SearchBox } from "../controls/SearchBox";
import { useStudioData } from "../core/state/useStudioData";
import { IssueGraphCanvas } from "./IssueGraphCanvas";

const sevClass: Record<string,string> = { critical:"nv-issue-critical", high:"nv-issue-high", medium:"nv-issue-medium", low:"nv-issue-low" };

export function ConsistencyReviewStudio() {
  const { state, actions } = useStudioData();
  const issue = state.review.issues.find((i) => i.id === state.activeIssueId) ?? state.review.issues[0];
  const impacts = state.review.impacts.filter((i) => i.issueId === issue?.id);
  const proposals = state.review.proposals.filter((p) => p.issueId === issue?.id);
  return <WorkspaceShell
    title="协调 / 一致性审阅"
    icon="⚖"
    viewName="问题审阅"
    nav={<WorkspaceNav />}
    search={<SearchBox placeholder="搜索节点、事件、关系或问题..." onSearch={actions.search} nodes={state.graph.nodes} results={state.searchResults} onSelectNode={(nodeId) => actions.select({ kind: "node", nodeId })} />}
    leftPanel={<div className="nv-section"><div className="nv-section-title"><span>问题列表 ({state.review.issues.length})</span></div><div className="nv-list">{state.review.issues.map((i) => <div key={i.id} className={`nv-list-row ${state.activeIssueId === i.id ? "active" : ""}`} onClick={() => actions.setActiveIssue(i.id)}><span className={sevClass[i.severity]}>● {i.title}</span><small>{i.status}</small></div>)}</div><button className="nv-button nv-button-primary" style={{ width:"100%", marginTop:12 }}>＋ 新建问题/建议</button></div>}
    canvas={<IssueGraphCanvas graph={state.graph} issue={issue} />}
    rightPanel={issue ? <div><div className="nv-tabs"><div className="nv-tab active">描述</div><div className="nv-tab">证据</div><div className="nv-tab">影响</div><div className="nv-tab">建议</div></div><div className="nv-form"><h2 className={sevClass[issue.severity]}>⚠ {issue.title}</h2><span className="nv-pill">{issue.type} · {issue.severity}</span><p style={{ color:"#cbd5e1", lineHeight:1.8 }}>{issue.summary}</p><div className="nv-panel"><strong>涉及范围</strong><p>节点 {issue.involvedNodeIds.length} · 边 {issue.involvedEdgeIds.length}</p></div></div><div className="nv-actions"><button className="nv-button" onClick={() => actions.commit([{ kind:"mark_issue_decision", issueId: issue.id, status:"intentional" }])}>标记有意设计</button><button className="nv-button nv-button-primary" onClick={() => proposals[0] && actions.commit([{ kind:"apply_fix_proposal", proposalId: proposals[0].id, issueId: issue.id }])}>应用推荐方案</button></div></div> : null}
    bottomPanel={<><div className="nv-panel"><h4>影响路径</h4>{impacts.map((s) => <div className="nv-list-row" key={s.id}><span>{s.title}</span><small className={sevClass[s.severity]}>{s.severity}</small></div>)}</div><div className="nv-panel"><h4>修复方案</h4>{proposals.map((p) => <div className="nv-list-row" key={p.id}><span>{p.title}</span><small>{p.confidence}</small></div>)}</div><div className="nv-panel"><h4>变更预览</h4>{proposals[0]?.preview.map((p, idx) => <div key={idx} className="nv-list-row"><span>{p.target}.{p.field}</span><small>{p.before} → {p.after}</small></div>)}</div></>}
    status={<><span>问题 {state.review.issues.length} · 当前 {issue?.title}</span><span>状态 {issue?.status}</span></>}
  />;
}
