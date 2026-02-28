import type { StreamEvent, AssistantEvent, ContentBlock } from "../types.js";
import { TokenTracker } from "../tracker/token-tracker.js";
import { ToolTracker } from "../tracker/tool-tracker.js";
import { AgentTracker } from "../tracker/agent-tracker.js";
import { renderSystemEvent, renderTaskStarted, renderTaskEnd } from "./sections/system-section.js";
import {
  renderAssistantHeader,
  renderAssistantContent,
  renderAssistantFooter,
} from "./sections/assistant-section.js";
import { renderUserEvent } from "./sections/user-section.js";
import { renderResultEvent } from "./sections/result-section.js";
import { indent } from "./theme.js";

export interface RendererOptions {
  showThinking: boolean;
  maxToolOutput: number;
}

export class Renderer {
  private tokenTracker = new TokenTracker();
  private toolTracker = new ToolTracker();
  private agentTracker = new AgentTracker();
  private lastMessageId: string | null = null;
  private openAssistantDepth: number | null = null;
  private activeSubAgents = new Set<string>();
  private subAgentFirstMessage = new Set<string>(); // Track first user msg per sub-agent
  private options: RendererOptions;

  constructor(options: Partial<RendererOptions> = {}) {
    this.options = {
      showThinking: options.showThinking ?? true,
      maxToolOutput: options.maxToolOutput ?? 30,
    };
  }

  async render(events: AsyncIterable<StreamEvent>): Promise<void> {
    for await (const event of events) {
      this.renderEvent(event);
    }
  }

  private renderEvent(event: StreamEvent): void {
    switch (event.type) {
      case "system":
        this.handleSystem(event);
        break;
      case "assistant":
        this.handleAssistant(event);
        break;
      case "user":
        this.handleUser(event);
        break;
      case "rate_limit_event":
        // Silent by default
        break;
      case "result":
        this.closeAssistantBox();
        this.closeAllSubAgents();
        this.output(renderResultEvent(event));
        break;
    }
  }

  private handleSystem(event: StreamEvent & { type: "system" }): void {
    if (event.subtype === "task_started") {
      const depth = this.agentTracker.getDepth(null);
      // Only track local_agent as sub-agents (not local_bash background tasks)
      if (event.task_type === "local_agent") {
        this.agentTracker.registerTask(
          event.tool_use_id,
          event.task_id,
          event.description
        );
        this.activeSubAgents.add(event.tool_use_id);
        this.subAgentFirstMessage.add(event.tool_use_id);
      }
      this.output(renderSystemEvent(event, depth));
    } else {
      this.output(renderSystemEvent(event, 0));
    }
  }

  private handleAssistant(event: AssistantEvent): void {
    const depth = this.agentTracker.getDepth(event.parent_tool_use_id);
    const messageId = event.message.id;
    const isNewMessage = this.tokenTracker.track(
      messageId,
      event.message.usage
    );

    if (isNewMessage) {
      // Close previous assistant box if open
      this.closeAssistantBox();
      // Open new assistant box
      this.output(renderAssistantHeader(event, depth));
      this.lastMessageId = messageId;
      this.openAssistantDepth = depth;
    }

    // Render each content block
    for (const block of event.message.content) {
      if (block.type === "thinking" && !this.options.showThinking) continue;

      // Register tool uses for later matching
      if (block.type === "tool_use") {
        this.toolTracker.register(block.id, block.name, block.input);
      }

      this.output(renderAssistantContent(block, depth));
    }
  }

  private handleUser(event: StreamEvent & { type: "user" }): void {
    // Close assistant box before user content
    this.closeAssistantBox();

    const depth = this.agentTracker.getDepth(event.parent_tool_use_id);

    // Check if this user message is the first message in a sub-agent (the prompt)
    let isSubAgentPrompt = false;
    if (
      event.parent_tool_use_id &&
      this.subAgentFirstMessage.has(event.parent_tool_use_id)
    ) {
      isSubAgentPrompt = true;
      this.subAgentFirstMessage.delete(event.parent_tool_use_id);
    }

    // Check if this is a sub-agent result (tool_result for a Task)
    for (const block of event.message.content) {
      if (block.type === "tool_result") {
        const toolInfo = this.toolTracker.match(block.tool_use_id);
        if (toolInfo?.name === "Task") {
          this.closeSubAgent(block.tool_use_id);
        }
        // Re-register since match() consumed it
        if (toolInfo) {
          this.toolTracker.register(block.tool_use_id, toolInfo.name, toolInfo.input);
        }
      }
    }

    this.output(
      renderUserEvent(
        event,
        depth,
        (id) => this.toolTracker.match(id),
        this.options.maxToolOutput,
        isSubAgentPrompt
      )
    );
  }

  private closeAssistantBox(): void {
    if (this.openAssistantDepth !== null) {
      this.output(renderAssistantFooter(this.openAssistantDepth));
      this.openAssistantDepth = null;
      this.lastMessageId = null;
    }
  }

  private closeSubAgent(toolUseId: string): void {
    const agent = this.agentTracker.getAgent(toolUseId);
    if (agent && this.activeSubAgents.has(toolUseId)) {
      this.activeSubAgents.delete(toolUseId);
      // Render at parent's depth (0 for main agent)
      this.output(renderTaskEnd(agent.description, 0));
    }
  }

  private closeAllSubAgents(): void {
    for (const toolUseId of this.activeSubAgents) {
      const agent = this.agentTracker.getAgent(toolUseId);
      if (agent) {
        this.output(renderTaskEnd(agent.description, 0));
      }
    }
    this.activeSubAgents.clear();
  }

  private output(lines: string[]): void {
    for (const line of lines) {
      process.stdout.write(line + "\n");
    }
  }
}
