import Link from "next/link";

const cards = [
  {
    href: "story-graph",
    title: "故事图",
    status: "开放",
    description: "管理人物、地点、事件、线索、关系与图谱上下文。",
  },
  {
    href: "timeline",
    title: "时间轴",
    status: "开放 · 当前重点",
    description: "编排总时间线、章节节奏、人物行程、地点占用与伏笔回收。",
  },
  {
    href: "character-relations",
    title: "人物关系",
    status: "实验",
    description: "查看人物关系强度、状态变化与关键关系事件。",
  },
  {
    href: "review",
    title: "一致性审阅",
    status: "实验",
    description: "查看冲突、候选修复方案和结构影响范围。",
  },
  {
    href: "map-editor",
    title: "地图编辑器",
    status: "未开放",
    description: "地图数据当前不参与 AI 生成；仅保留为未来地点模拟、角色移动轨迹和空间辅助推理预留。",
    disabled: true,
  },
];

export default async function NarrativeViewsIndexPage({
  params,
}: {
  params: Promise<{ workId: string }>;
}) {
  const { workId } = await params;

  return (
    <main style={{ minHeight: "100vh", padding: 28, background: "#080b12", color: "#e5e7eb" }}>
      <div style={{ maxWidth: 1180, margin: "0 auto" }}>
        <div style={{ marginBottom: 24 }}>
          <div style={{ color: "#94a3b8", fontSize: 13, marginBottom: 8 }}>Work: {workId}</div>
          <h1 style={{ margin: 0, fontSize: 30 }}>叙事视图中心</h1>
          <p style={{ marginTop: 10, color: "#aeb7c7", lineHeight: 1.8 }}>
            这里把独立的 narrative-views 视图包接入主 MuseCat 工程。当前阶段先使用本地 mock 数据和本地 patch，后续再通过 adapter 接入 narrative-graph、后端 API 和 Agent 输出。
          </p>
        </div>

        <section style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: 16 }}>
          {cards.map((card) => {
            const body = (
              <article
                style={{
                  minHeight: 178,
                  padding: 18,
                  borderRadius: 18,
                  border: "1px solid rgba(148, 163, 184, 0.22)",
                  background: card.disabled ? "rgba(15, 23, 42, 0.54)" : "linear-gradient(145deg, rgba(15, 23, 42, 0.96), rgba(17, 24, 39, 0.82))",
                  boxShadow: "0 18px 45px rgba(0, 0, 0, 0.22)",
                  opacity: card.disabled ? 0.72 : 1,
                }}
              >
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12 }}>
                  <h2 style={{ margin: 0, fontSize: 20 }}>{card.title}</h2>
                  <span style={{ fontSize: 12, color: card.disabled ? "#fbbf24" : "#93c5fd", border: "1px solid rgba(148, 163, 184, 0.32)", borderRadius: 999, padding: "4px 9px" }}>{card.status}</span>
                </div>
                <p style={{ marginTop: 14, color: "#aeb7c7", lineHeight: 1.7 }}>{card.description}</p>
                <div style={{ marginTop: 18, color: card.disabled ? "#fbbf24" : "#bfdbfe", fontSize: 13 }}>{card.disabled ? "暂不开放编辑" : "进入视图 →"}</div>
              </article>
            );

            if (card.disabled) return <div key={card.href}>{body}</div>;
            return (
              <Link key={card.href} href={`/works/${workId}/views/${card.href}`} style={{ color: "inherit", textDecoration: "none" }}>
                {body}
              </Link>
            );
          })}
        </section>
      </div>
    </main>
  );
}
