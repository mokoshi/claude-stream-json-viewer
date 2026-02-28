import type { Usage } from "../types.js";

export interface CumulativeStats {
  inputTokens: number;
  outputTokens: number;
  cacheCreationTokens: number;
  cacheReadTokens: number;
  messageCount: number;
}

export class TokenTracker {
  private seenMessageIds = new Set<string>();
  private cumulative: CumulativeStats = {
    inputTokens: 0,
    outputTokens: 0,
    cacheCreationTokens: 0,
    cacheReadTokens: 0,
    messageCount: 0,
  };

  /**
   * Track usage from an assistant event.
   * Returns true if this is a new message (first time seeing this message.id).
   */
  track(messageId: string, usage: Usage): boolean {
    if (this.seenMessageIds.has(messageId)) {
      return false;
    }
    this.seenMessageIds.add(messageId);
    this.cumulative.inputTokens += usage.input_tokens;
    this.cumulative.outputTokens += usage.output_tokens;
    this.cumulative.cacheCreationTokens += usage.cache_creation_input_tokens;
    this.cumulative.cacheReadTokens += usage.cache_read_input_tokens;
    this.cumulative.messageCount++;
    return true;
  }

  getCumulative(): CumulativeStats {
    return { ...this.cumulative };
  }
}
