# 代码重组说明

## 目标

把旧 Next.js 项目和新生成的叙事数据包、Agent 框架合并成一个真正的 pnpm monorepo。

## 新结构

```txt
MuseCat/
├─ apps/web/
│  ├─ src/
│  ├─ package.json
│  ├─ next.config.ts
│  └─ tsconfig.json
├─ packages/narrative-graph/
├─ packages/agents/
├─ docs/
├─ docker-compose.yml
├─ package.json
└─ pnpm-workspace.yaml
```

## 处理原则

1. 旧 UI 保留为主 Web 应用。
2. 新生成的 demo Web 不保留，避免和旧 UI 重复。
3. 数据包和 Agent 包成为根 workspace package。
4. 旧的空页面已补占位组件，避免 Next.js 构建报缺少 default export。
5. 新增 server-only 数据访问层：`apps/web/src/server/narrative`。
6. 新增 server actions：`apps/web/src/app/actions`。

## 后续建议

1. 先用 `features/works/api.ts` 接 `novel_registry`，替换 mock works。
2. 再用 `features/studio/api.ts` 接 `novel.graph.preview()`，替换 mock studio 数据。
3. 保持 `packages/narrative-graph` 作为唯一故事数据层。
