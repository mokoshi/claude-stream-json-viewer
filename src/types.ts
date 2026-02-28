// ── Top-level discriminated union ──

export type StreamEvent =
  | SystemEvent
  | AssistantEvent
  | UserEvent
  | RateLimitEvent
  | ResultEvent;

// ── System events ──

export interface SystemInitEvent {
  type: "system";
  subtype: "init";
  cwd: string;
  session_id: string;
  tools: string[];
  model: string;
  mcp_servers: Array<{ name: string; status: string }>;
  claude_code_version: string;
  permissionMode: string;
  uuid: string;
}

export interface SystemHookStartedEvent {
  type: "system";
  subtype: "hook_started";
  hook_id: string;
  hook_name: string;
  hook_event: string;
  uuid: string;
  session_id: string;
}

export interface SystemHookResponseEvent {
  type: "system";
  subtype: "hook_response";
  hook_id: string;
  hook_name: string;
  hook_event: string;
  output: string;
  stdout: string;
  stderr: string;
  exit_code: number;
  outcome: string;
  uuid: string;
  session_id: string;
}

export interface SystemTaskStartedEvent {
  type: "system";
  subtype: "task_started";
  task_id: string;
  tool_use_id: string;
  description: string;
  task_type: string;
  uuid: string;
  session_id: string;
}

export type SystemEvent =
  | SystemInitEvent
  | SystemHookStartedEvent
  | SystemHookResponseEvent
  | SystemTaskStartedEvent;

// ── Content blocks ──

export interface ThinkingBlock {
  type: "thinking";
  thinking: string;
  signature: string;
}

export interface TextBlock {
  type: "text";
  text: string;
}

export interface ToolUseBlock {
  type: "tool_use";
  id: string;
  name: string;
  input: Record<string, unknown>;
  caller?: unknown;
}

export type ContentBlock = ThinkingBlock | TextBlock | ToolUseBlock;

// ── Usage ──

export interface Usage {
  input_tokens: number;
  output_tokens: number;
  cache_creation_input_tokens: number;
  cache_read_input_tokens: number;
}

// ── Assistant event ──

export interface AssistantEvent {
  type: "assistant";
  message: {
    model: string;
    id: string;
    type: "message";
    role: "assistant";
    content: ContentBlock[];
    usage: Usage;
    stop_reason: string | null;
  };
  parent_tool_use_id: string | null;
  session_id: string;
  uuid: string;
}

// ── User event ──

export interface UserTextContent {
  type: "text";
  text: string;
}

export interface UserToolResultContent {
  type: "tool_result";
  tool_use_id: string;
  content: string;
  is_error?: boolean;
}

export type UserContentBlock = UserTextContent | UserToolResultContent;

export interface UserEvent {
  type: "user";
  message: {
    role: "user";
    content: UserContentBlock[];
  };
  parent_tool_use_id: string | null;
  session_id: string;
  uuid: string;
  tool_use_result?: unknown;
  isSynthetic?: boolean;
}

// ── Rate limit event ──

export interface RateLimitEvent {
  type: "rate_limit_event";
  rate_limit_info: {
    status: string;
    resetsAt: number;
    rateLimitType: string;
    overageStatus: string;
    overageResetsAt: number;
    isUsingOverage: boolean;
  };
  uuid: string;
  session_id: string;
}

// ── Result event ──

export interface ModelUsage {
  inputTokens: number;
  outputTokens: number;
  cacheReadInputTokens: number;
  cacheCreationInputTokens: number;
  webSearchRequests: number;
  costUSD: number;
  contextWindow: number;
  maxOutputTokens: number;
}

export interface ResultEvent {
  type: "result";
  subtype: "success" | "error";
  is_error: boolean;
  duration_ms: number;
  duration_api_ms: number;
  num_turns: number;
  result: string;
  total_cost_usd: number;
  usage: Record<string, unknown>;
  modelUsage: Record<string, ModelUsage>;
  session_id: string;
  uuid: string;
}
