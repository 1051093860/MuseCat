"use client";
import type { ReactNode } from "react";

export type WorkspaceShellProps = {
  title: string;
  icon: string;
  viewName: string;
  search?: ReactNode;
  leftPanel: ReactNode;
  canvas: ReactNode;
  rightPanel: ReactNode;
  bottomPanel?: ReactNode;
  status?: ReactNode;
  nav?: ReactNode;
};

export function WorkspaceShell({ title, icon, viewName, search, leftPanel, canvas, rightPanel, bottomPanel, status, nav }: WorkspaceShellProps) {
  return (
    <div className="nv-root">
      <div className="nv-workspace">
        <header className="nv-topbar">
          <div className="nv-logo">{icon}</div>
          <div className="nv-title">{title}</div>
          <select className="nv-select" defaultValue="ice-fire"><option value="ice-fire">冰与火之歌（示例项目）</option></select>
          <select className="nv-select" defaultValue="main"><option value="main">主线分支</option><option value="draft">草稿分支</option></select>
          <span className="nv-pill">当前视图：{viewName}</span>
          {nav}
          {search}
          <button className="nv-button">保存快照</button>
          <button className="nv-button nv-button-primary">提交变更</button>
          <span className="nv-pill">M</span>
        </header>
        <main className={`nv-content ${bottomPanel ? "" : "nv-no-bottom"}`}>
          <aside className="nv-left">{leftPanel}</aside>
          <section className="nv-canvas-wrap">{canvas}</section>
          <aside className="nv-right">{rightPanel}</aside>
          {bottomPanel ? <section className="nv-bottom">{bottomPanel}</section> : null}
        </main>
        <footer className="nv-statusbar">{status ?? <><span>已保存到草稿</span><span>Mock 模式 · 本地 patch</span></>}</footer>
      </div>
    </div>
  );
}

function getViewsBasePath() {
  if (typeof window === "undefined") return "/works/demo/views";
  const pathname = window.location.pathname;
  const marker = "/views";
  const index = pathname.indexOf(marker);
  if (index >= 0) return pathname.slice(0, index + marker.length);
  return "/works/demo/views";
}

export function WorkspaceNav() {
  const basePath = getViewsBasePath();
  return (
    <div style={{ display: "flex", gap: 6 }}>
      <a className="nv-button" href={`${basePath}/story-graph`}>故事图</a>
      <a className="nv-button" href={`${basePath}/timeline`}>时间轴</a>
      <a className="nv-button nv-button-unreleased" href={`${basePath}/map-editor`}>地图</a>
      <a className="nv-button" href={`${basePath}/character-relations`}>人物关系</a>
      <a className="nv-button" href={`${basePath}/review`}>协调</a>
    </div>
  );
}
