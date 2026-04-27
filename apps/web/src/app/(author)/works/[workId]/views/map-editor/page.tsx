import Link from "next/link";

export default async function MapEditorClosedPage({
  params,
}: {
  params: Promise<{ workId: string }>;
}) {
  const { workId } = await params;

  return (
    <main style={{ minHeight: "100vh", padding: 28, background: "#080b12", color: "#e5e7eb" }}>
      <div style={{ maxWidth: 920, margin: "0 auto" }}>
        <div style={{ marginBottom: 18, color: "#94a3b8", fontSize: 13 }}>Work: {workId}</div>
        <section
          style={{
            padding: 28,
            borderRadius: 22,
            border: "1px solid rgba(251, 191, 36, 0.34)",
            background: "linear-gradient(145deg, rgba(30, 20, 8, 0.74), rgba(15, 23, 42, 0.92))",
            boxShadow: "0 22px 70px rgba(0, 0, 0, 0.32)",
          }}
        >
          <div style={{ display: "inline-flex", border: "1px solid rgba(251, 191, 36, 0.45)", borderRadius: 999, padding: "5px 11px", color: "#fbbf24", fontSize: 13 }}>
            未开放
          </div>
          <h1 style={{ margin: "16px 0 0", fontSize: 32 }}>地图编辑器暂不开放</h1>
          <p style={{ marginTop: 14, color: "#cbd5e1", lineHeight: 1.8 }}>
            地图初始功能已经保留在 <code>packages/narrative-views</code> 内，但当前产品入口先关闭。现阶段地图数据不会被 AI 使用，也不进入主创作链路。
          </p>
          <div style={{ marginTop: 22, padding: 18, borderRadius: 16, background: "rgba(15, 23, 42, 0.72)", border: "1px solid rgba(148, 163, 184, 0.18)" }}>
            <h2 style={{ margin: 0, fontSize: 18 }}>未来预留方向</h2>
            <ul style={{ margin: "12px 0 0", paddingLeft: 20, color: "#aeb7c7", lineHeight: 1.9 }}>
              <li>把故事图中的地点节点标记到地图上。</li>
              <li>模拟角色、势力、事件在地点之间的移动。</li>
              <li>辅助 AI 理解地点距离、空间阻隔、地点占用与事件发生位置。</li>
              <li>在时间轴稳定后，再把空间维度作为辅助视图接回。</li>
            </ul>
          </div>
          <div style={{ display: "flex", gap: 12, marginTop: 24 }}>
            <Link href={`/works/${workId}/views/timeline`} style={{ color: "#0f172a", background: "#93c5fd", borderRadius: 999, padding: "10px 16px", textDecoration: "none", fontWeight: 700 }}>进入时间轴</Link>
            <Link href={`/works/${workId}/views/story-graph`} style={{ color: "#dbeafe", border: "1px solid rgba(147, 197, 253, 0.35)", borderRadius: 999, padding: "10px 16px", textDecoration: "none" }}>进入故事图</Link>
            <Link href={`/works/${workId}/views`} style={{ color: "#cbd5e1", border: "1px solid rgba(148, 163, 184, 0.28)", borderRadius: 999, padding: "10px 16px", textDecoration: "none" }}>返回视图中心</Link>
          </div>
        </section>
      </div>
    </main>
  );
}
