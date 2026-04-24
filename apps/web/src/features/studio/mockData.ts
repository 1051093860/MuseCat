import type {
  AgentContextSnapshot,
  AgentMessage,
  AgentReplyInput,
  AgentThread,
  CharacterSummary,
  ChapterOutlineSummary,
  MapRegionSummary,
  ResourceViewStateMap,
  StoryEntitySummary,
  StoryRelationSummary,
  StudioProjectPayload,
  StudioResource,
  StudioViewType,
  StudioWorkspaceState,
  TimelineEventSummary,
} from "@/features/studio/types";

function nowIso() {
  return new Date().toISOString();
}

function clone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

const baseResources: StudioResource[] = [
  {
    id: "story-main",
    kind: "story-outline",
    title: "世界主纲",
    summary: "世界规则、核心冲突、关键角色与主时间线。",
    supportedViews: ["graph", "timeline", "map", "characters"],
  },
  {
    id: "chapter-1",
    kind: "chapter-outline",
    title: "主线章节纲",
    summary: "主线推进版章节结构。",
    supportedViews: ["outline"],
  },
  {
    id: "chapter-2",
    kind: "chapter-outline",
    title: "支线章节纲",
    summary: "支线与角色支撑线组织。",
    supportedViews: ["outline"],
  },
  {
    id: "chapter-3",
    kind: "chapter-outline",
    title: "重构版章节纲",
    summary: "用于节奏重排与版本对照。",
    supportedViews: ["outline"],
  },
];

const baseEntities: StoryEntitySummary[] = [
  { id: "char-lin", name: "林砚", type: "character", description: "调查记者，执着追查父亲留下的黑塔事故。", x: 40, y: 40 },
  { id: "char-qiu", name: "秋澄", type: "character", description: "前站务员，知道封锁区内部路线，但隐瞒过往。", x: 360, y: 80 },
  { id: "loc-blacktower", name: "黑塔站", type: "location", description: "异常事件爆发中心，现处于半封锁状态。", x: 220, y: 280 },
  { id: "loc-oldport", name: "旧港区", type: "location", description: "物资与消息的灰色流通地带。", x: 540, y: 300 },
  { id: "event-accident", name: "黑塔事故", type: "event", description: "七年前的列车折返事故，后被官方封存。", x: 120, y: 480 },
  { id: "item-ledger", name: "缺页台账", type: "item", description: "记录失踪名单与货运流向的关键道具。", x: 460, y: 500 },
];

const baseRelations: StoryRelationSummary[] = [
  { id: "rel-1", sourceId: "char-lin", targetId: "event-accident", label: "追查真相", type: "causes" },
  { id: "rel-2", sourceId: "char-qiu", targetId: "loc-blacktower", label: "熟悉内部结构", type: "related_to" },
  { id: "rel-3", sourceId: "item-ledger", targetId: "loc-oldport", label: "最后出现于", type: "happens_at" },
  { id: "rel-4", sourceId: "char-lin", targetId: "char-qiu", label: "合作但互不完全信任", type: "conflicts_with" },
];

const baseTimelineEvents: TimelineEventSummary[] = [
  { id: "te-1", label: "黑塔事故爆发", axis: "time", timeLabel: "七年前 / 冬夜", description: "官方结论与民间传言严重不一致。" },
  { id: "te-2", label: "缺页台账现身旧港", axis: "space", timeLabel: "三周前 / 旧港区", description: "疑似有人重新启用封存运输线。" },
  { id: "te-3", label: "林砚收到匿名录音", axis: "character", timeLabel: "昨天 / 清晨", description: "录音指向秋澄掌握第二入口。" },
  { id: "te-4", label: "黑塔站逆行列车再现", axis: "time", timeLabel: "今天 / 夜间", description: "异常重新出现，推动故事进入主线。" },
];

const baseMapRegions: MapRegionSummary[] = [
  { id: "zone-inner", name: "内城区", zone: "城域核心", description: "信息公开面与媒体活动的主要区域。" },
  { id: "zone-oldport", name: "旧港区", zone: "边缘物流带", description: "非正式交易频繁，适合线索交换。" },
  { id: "zone-blacktower", name: "黑塔站封锁圈", zone: "异常带", description: "空间错位高发，常态地图不可靠。" },
];

const baseCharacters: CharacterSummary[] = [
  { id: "char-lin", name: "林砚", role: "主视角调查者", state: "对父亲旧案高度执念", goal: "找到事故真相与失踪名单" },
  { id: "char-qiu", name: "秋澄", role: "引路者 / 不稳定盟友", state: "对重返黑塔站有明显抗拒", goal: "控制损失，不让更多人进入封锁圈" },
  { id: "char-su", name: "苏苇", role: "档案管理员", state: "表面中立，实际在筛选可公开材料", goal: "拖延真相公开时间" },
];

const baseChapterOutlines: ChapterOutlineSummary[] = [
  {
    id: "chapter-1",
    premise: "林砚在灰雾夜收到匿名录音，第一次被引向黑塔站封锁圈。",
    beatList: ["收到录音", "追查发件来源", "与秋澄初次交锋", "决定夜探黑塔站"],
    risk: "信息量过大，需控制首章的设定抛出节奏。",
  },
  {
    id: "chapter-2",
    premise: "调查从媒体线转向物流线，旧港区成为新的关键空间节点。",
    beatList: ["进入旧港区", "交换缺页台账情报", "确认第二入口", "旧案名单出现第一个熟人名字"],
    risk: "需要兼顾空间扩张与角色关系推进。",
  },
  {
    id: "chapter-3",
    premise: "黑塔站出现逆行列车，现实时间与站内时间开始分裂。",
    beatList: ["逆行列车出现", "时序错位", "角色分队", "第一轮撤离失败"],
    risk: "时空设定复杂，需保证读者可跟踪。",
  },
];

function createDefaultViewStates(): Record<string, ResourceViewStateMap> {
  return {
    "story-main": {
      graph: { selectedEntityId: "char-lin", connectMode: false },
      timeline: { laneMode: "time", rangeStart: "七年前", rangeEnd: "今天夜间", selectedEventId: "te-4" },
      map: { zoom: 1.15, activeZoneId: "zone-blacktower", activeLayer: "regions" },
      characters: { selectedCharacterId: "char-lin", sortBy: "importance" },
    },
    "chapter-1": { outline: { activeSection: "goal" } },
    "chapter-2": { outline: { activeSection: "beats" } },
    "chapter-3": { outline: { activeSection: "notes" } },
  };
}

function createDefaultWorkspace(): StudioWorkspaceState {
  return {
    activeResourceId: "story-main",
    activeViewByResourceId: {
      "story-main": "graph",
      "chapter-1": "outline",
      "chapter-2": "outline",
      "chapter-3": "outline",
    },
    helperOpen: false,
    helperWidth: 360,
    viewStatesByResourceId: createDefaultViewStates(),
  };
}

function createDefaultThread(projectId: string): AgentThread {
  const initialContext: AgentContextSnapshot = {
    projectId,
    resourceId: "story-main",
    resourceKind: "story-outline",
    activeView: "graph",
    selectedEntityIds: ["char-lin"],
    visibleRange: { editor: "graph" },
  };

  return {
    id: "thread-default",
    title: "默认协作会话",
    messages: [
      {
        id: "msg-a1",
        role: "assistant",
        content:
          "我会基于当前项目、当前资源和当前视图来协助你。现在你在故事总纲的知识图谱视图，可以直接让我补关系、找冲突，或给当前节点生成新的事件链。",
        createdAt: nowIso(),
        contextSnapshot: initialContext,
      },
    ],
  };
}

function buildProject(projectId: string): StudioProjectPayload {
  return {
    project: {
      id: projectId,
      title: "黑塔逆行录",
      summary: "一部围绕异常铁路、封存事故与角色关系撕裂展开的长篇悬疑小说。",
      status: "outline",
    },
    resources: clone(baseResources),
    storyData: {
      entities: clone(baseEntities),
      relations: clone(baseRelations),
      timelineEvents: clone(baseTimelineEvents),
      mapRegions: clone(baseMapRegions),
      characters: clone(baseCharacters),
      chapterOutlines: clone(baseChapterOutlines),
    },
    workspace: createDefaultWorkspace(),
    helper: {
      thread: createDefaultThread(projectId),
    },
  };
}

export function getStudioProject(projectId: string): StudioProjectPayload {
  return buildProject(projectId);
}

function describeContext(input: AgentReplyInput, resources: StudioResource[]): string {
  const resource = resources.find((item) => item.id === input.context.resourceId);
  const resourceLabel = resource ? resource.title : "当前资源";
  const viewLabelMap: Record<StudioViewType, string> = {
    graph: "知识图谱视图",
    timeline: "时空事件视图",
    map: "地图视图",
    characters: "角色视图",
    outline: "章节提纲视图",
  };
  const selected = input.context.selectedEntityIds?.length
    ? `当前关注对象：${input.context.selectedEntityIds.join("、")}。`
    : "当前没有显式选中的对象。";

  return `${resourceLabel} / ${viewLabelMap[input.context.activeView ?? "outline"]}。${selected}`;
}

function buildAssistantReply(project: StudioProjectPayload, input: AgentReplyInput): string {
  const contextLine = describeContext(input, project.resources);
  const message = input.message.trim();

  if (!message) {
    return `我已连接到 ${contextLine} 这一上下文。你可以让我总结当前结构、检查设定冲突，或给当前对象补一个推进方案。`;
  }

  if (message.includes("节点") || message.includes("关系") || message.includes("图谱")) {
    return `基于 ${contextLine}，这张图现在最值得补的是“角色—事件—地点”的闭环。优先确认每个核心角色至少连接一个关键事件和一个关键地点，这样主线会更稳。`;
  }

  if (message.includes("角色") || message.includes("人物")) {
    return `从 ${contextLine} 来看，林砚与秋澄最适合保持“合作—试探—再合作”的波动关系。你可以在图谱里把他们共同参与的事件节点再补 1 到 2 个。`;
  }

  if (message.includes("下一步") || message.includes("推进")) {
    return `对于 ${contextLine}，建议下一步优先补三类信息：1）当前异常的直接后果；2）角色对此的立场分歧；3）这一节点如何把读者推向下一个空间或事件节点。`;
  }

  return `我已收到你的问题：“${message}”。基于 ${contextLine}，我建议优先让当前资源的目标、风险和与主线的连接关系更明确。对于知识图谱来说，就是先补实体，再补因果和冲突边。`;
}

export function buildAgentReply(projectId: string, input: AgentReplyInput): AgentMessage {
  const project = buildProject(projectId);
  return {
    id: `msg-assistant-${Date.now()}`,
    role: "assistant",
    content: buildAssistantReply(project, input),
    createdAt: nowIso(),
    contextSnapshot: clone(input.context),
  };
}
