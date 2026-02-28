export interface ToolUseInfo {
  name: string;
  input: Record<string, unknown>;
}

export class ToolTracker {
  private pendingTools = new Map<string, ToolUseInfo>();

  register(id: string, name: string, input: Record<string, unknown>): void {
    this.pendingTools.set(id, { name, input });
  }

  match(toolUseId: string): ToolUseInfo | undefined {
    const info = this.pendingTools.get(toolUseId);
    if (info) {
      this.pendingTools.delete(toolUseId);
    }
    return info;
  }
}
