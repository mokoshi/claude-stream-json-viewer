export interface AgentNode {
  toolUseId: string;
  taskId: string;
  description: string;
  depth: number;
}

export class AgentTracker {
  // Maps tool_use_id -> AgentNode
  private agents = new Map<string, AgentNode>();

  registerTask(toolUseId: string, taskId: string, description: string): void {
    // Find parent depth: look for the tool_use that spawned the Task call.
    // The tool_use_id in task_started corresponds to the tool_use block's id.
    // Events inside that sub-agent will have parent_tool_use_id = this toolUseId.
    // For nested sub-agents, we'd need to track the chain, but typically depth is 1.
    this.agents.set(toolUseId, {
      toolUseId,
      taskId,
      description,
      depth: 1, // Will be refined if we see nesting
    });
  }

  /**
   * Get the display depth for an event based on its parent_tool_use_id.
   * Returns 0 for main agent events.
   */
  getDepth(parentToolUseId: string | null): number {
    if (!parentToolUseId) return 0;
    const agent = this.agents.get(parentToolUseId);
    return agent ? agent.depth : 1;
  }

  getAgent(toolUseId: string): AgentNode | undefined {
    return this.agents.get(toolUseId);
  }

  getAgentByParent(parentToolUseId: string | null): AgentNode | undefined {
    if (!parentToolUseId) return undefined;
    return this.agents.get(parentToolUseId);
  }
}
