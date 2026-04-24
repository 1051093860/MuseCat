import type {
  Agent,
  AgentDefinition,
  AgentInputBase,
  AgentName,
  AgentOutputBase,
  AgentRegistry,
  AgentRuntime,
  AgentRuntimeContext,
  AgentToolCallRequest,
  AgentToolCallResult,
  AgentToolDescriptor,
  ToolRegistry,
} from "../types.js";

export class InMemoryAgentRegistry implements AgentRegistry {
  private readonly agents = new Map<AgentName, Agent>();

  register(agent: Agent): void {
    this.agents.set(agent.definition.name, agent);
  }

  get(name: AgentName): Agent {
    const agent = this.agents.get(name);
    if (!agent) {
      throw new Error(`Agent not registered: ${name}`);
    }
    return agent;
  }

  list(): AgentDefinition[] {
    return Array.from(this.agents.values()).map((agent) => agent.definition);
  }
}

export class InMemoryToolRegistry implements ToolRegistry {
  private readonly descriptors = new Map<string, AgentToolDescriptor>();
  private readonly handlers = new Map<string, (input: unknown, runId?: string) => Promise<unknown> | unknown>();

  register<TInput = unknown, TOutput = unknown>(
    descriptor: AgentToolDescriptor,
    handler?: (input: TInput, runId?: string) => Promise<TOutput> | TOutput,
  ): void {
    this.descriptors.set(descriptor.name, descriptor);
    if (handler) {
      this.handlers.set(descriptor.name, handler as (input: unknown, runId?: string) => Promise<unknown> | unknown);
    }
  }

  list(): AgentToolDescriptor[] {
    return Array.from(this.descriptors.values());
  }

  async call<TInput = unknown, TOutput = unknown>(request: AgentToolCallRequest<TInput>): Promise<AgentToolCallResult<TOutput>> {
    const handler = this.handlers.get(request.toolName);
    if (!handler) {
      return {
        toolName: request.toolName,
        error: `Tool is declared but not implemented: ${request.toolName}`,
      };
    }
    const output = await handler(request.input, request.runId);
    return {
      toolName: request.toolName,
      output: output as TOutput,
    };
  }
}

export class DefaultAgentRuntime implements AgentRuntime {
  constructor(
    public readonly registry: AgentRegistry = new InMemoryAgentRegistry(),
    public readonly tools: ToolRegistry = new InMemoryToolRegistry(),
  ) {}

  async run<I extends AgentInputBase, O extends AgentOutputBase>(name: AgentName, input: I, context: AgentRuntimeContext): Promise<O> {
    const agent = this.registry.get(name);
    return agent.run(input, context) as Promise<O>;
  }
}
