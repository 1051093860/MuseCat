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

---

## Narrative Views 合并说明

本版本已把独立的 `musecat-narrative-views` 视图包合并到主 MuseCat monorepo：

```txt
packages/narrative-views
apps/web/public/mock-tilesets
apps/web/src/app/(author)/works/[workId]/views
```

### 当前已接入的视图

- `/works/[workId]/views`：叙事视图中心
- `/works/[workId]/views/story-graph`：故事图
- `/works/[workId]/views/timeline`：时间轴，当前优先完善
- `/works/[workId]/views/character-relations`：人物关系
- `/works/[workId]/views/review`：一致性审阅
- `/works/[workId]/views/map-editor`：地图编辑器入口，当前标记为未开放

地图编辑器代码和 MageCity 默认图块资源仍保留在工程中，但当前地图数据不参与 AI 生成。后续可以在时间轴和故事图稳定后，再把地图作为地点标记、角色移动模拟、事件空间约束和空间辅助推理视图接回。

### 运行

```bash
pnpm install
pnpm web:dev
```

如果因为旧 lockfile 与新增 workspace package 不一致导致安装失败，可以先执行：

```bash
pnpm install --no-frozen-lockfile
```

### 合并边界

当前合并只完成前端视图层和主 Web 路由接入，仍使用 `packages/narrative-views` 内部 mock 数据和本地 patch。暂未接入真实数据库、后端 API、Agent 调用或协同编辑。
