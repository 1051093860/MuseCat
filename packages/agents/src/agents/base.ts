import type { Agent, AgentDefinition, AgentInputBase, AgentOutputBase, AgentRuntimeContext } from "../types.js";
import { notImplementedOutput } from "../runtime/not-implemented.js";

/**
 * Base class for framework stubs.
 *
 * This class deliberately does not call an LLM and does not mutate the story database.
 * Application packages should subclass it or wrap it with prompt/model implementations.
 */
export abstract class StubAgent<I extends AgentInputBase = AgentInputBase, O extends AgentOutputBase = AgentOutputBase>
  implements Agent<I, O>
{
  public abstract readonly definition: AgentDefinition;

  async run(_input: I, _context: AgentRuntimeContext): Promise<O> {
    return notImplementedOutput(this.definition.name) as O;
  }
}
