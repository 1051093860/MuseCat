import type { AgentOutputBase, AgentRunStatus } from "../types.js";

export class AgentNotImplementedError extends Error {
  public readonly agentName: string;
  public readonly methodName: string;

  constructor(agentName: string, methodName = "run") {
    super(`${agentName}.${methodName} is a framework stub. Implement this method in the agent service layer.`);
    this.name = "AgentNotImplementedError";
    this.agentName = agentName;
    this.methodName = methodName;
  }
}

export function notImplementedOutput(agentName: string): AgentOutputBase {
  return {
    status: "not_implemented" satisfies AgentRunStatus,
    message: `${agentName} is registered, but no model/prompt implementation has been attached yet.`,
    decisionNotes: [
      {
        kind: "assumption",
        message: "This package only defines contracts, stubs and orchestration boundaries. Business logic belongs in the application agent service.",
      },
    ],
  };
}
