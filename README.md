# MuseCat

重组后的 MuseCat monorepo。旧的 Next.js UI 已移动到 `apps/web`，叙事数据内核和 Agent 框架已提升到根目录 `packages`。

## 目录结构

```txt
apps/web                 Next.js 前端和 server actions
packages/narrative-graph 叙事数据内核、PostgreSQL schema、RAG、分支、审计
packages/agents          Agent API/stub/权限声明，不包含真实 LLM 实现
docs                     设计文档
```

## 启动数据库

```powershell
docker compose up -d
```

PowerShell:

```powershell
$env:DATABASE_URL="postgres://syousetu:syousetu_pass@localhost:5432/syousetu_test"
$env:TEST_DATABASE_URL="postgres://syousetu:syousetu_pass@localhost:5432/syousetu_test"
```

## 安装

```powershell
pnpm install
```

## 构建 / 测试

```powershell
pnpm graph:test:db
pnpm agents:test
pnpm web:build
```

全部构建：

```powershell
pnpm build
```

## 启动 Web

```powershell
pnpm web:dev
```

打开：

```txt
http://localhost:3000
```

## 迁移说明

- 原根目录 `src/` 已移动到 `apps/web/src/`。
- 原根目录 Next 配置已移动到 `apps/web/`。
- `syousetu-narrative-graph-v4-agent-framework/packages/*` 已移动到根目录 `packages/*`。
- `syousetu-narrative-graph-v4-agent-framework/apps/web` 只是旧 demo，没有作为主前端保留。
- 新增 `apps/web/src/server/narrative/*` 用于在 server action 中调用 `@syousetu/narrative-graph`。

## 重要约束

- 前端 client component 不要直接 import `@syousetu/narrative-graph`。
- 所有数据库访问通过 server action / route handler / server module 执行。
- 故事数据层由 `@syousetu/narrative-graph` 管理，不再新增独立 Drizzle 故事图 schema。
