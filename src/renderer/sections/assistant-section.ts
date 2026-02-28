import chalk from "chalk";
import type {
  AssistantEvent,
  ContentBlock,
  ThinkingBlock,
  TextBlock,
  ToolUseBlock,
  Usage,
} from "../../types.js";
import { THEME, boxTop, boxBottom, boxLine, indent } from "../theme.js";

export function renderAssistantHeader(
  event: AssistantEvent,
  depth: number
): string[] {
  const prefix = indent(depth);
  const model = event.message.model;
  const usage = event.message.usage;
  const usageStr = formatUsageBrief(usage);
  const label = THEME.assistant(`Assistant (${model})`);
  const header = boxTop(`${label} ${THEME.dim(usageStr)}`, 68);
  return [prefix + header];
}

export function renderAssistantContent(
  block: ContentBlock,
  depth: number
): string[] {
  const prefix = indent(depth);
  switch (block.type) {
    case "thinking":
      return renderThinking(block, prefix);
    case "text":
      return renderText(block, prefix);
    case "tool_use":
      return renderToolUse(block, prefix);
    default:
      return [];
  }
}

export function renderAssistantFooter(depth: number): string[] {
  const prefix = indent(depth);
  return [prefix + boxBottom(68), ""];
}

function renderThinking(block: ThinkingBlock, prefix: string): string[] {
  const text = block.thinking;
  const charCount = text.length;
  return [prefix + boxLine(THEME.thinking(`[thinking: ${charCount} chars]`))];
}

function renderText(block: TextBlock, prefix: string): string[] {
  const text = block.text.trim();
  if (!text) return [];
  const lines = text.split("\n");
  return lines.map((line) => prefix + boxLine(line));
}

function renderToolUse(block: ToolUseBlock, prefix: string): string[] {
  const name = THEME.toolName(block.name);
  const summary = formatToolInput(block.name, block.input);
  return [prefix + boxLine(`${THEME.toolArrow} ${name}(${THEME.toolInput(summary)})`)];
}

function formatToolInput(
  name: string,
  input: Record<string, unknown>
): string {
  switch (name) {
    case "Bash":
      return truncateStr(String(input.command ?? ""), 80);
    case "Read":
      return shortPath(String(input.file_path ?? ""));
    case "Write":
      return shortPath(String(input.file_path ?? ""));
    case "Edit":
      return shortPath(String(input.file_path ?? ""));
    case "Glob":
      return String(input.pattern ?? "");
    case "Grep":
      return `"${truncateStr(String(input.pattern ?? ""), 40)}"`;
    case "Task":
      return `"${truncateStr(String(input.description ?? input.prompt ?? ""), 60)}"`;
    case "Skill":
      return String(input.skill ?? "");
    case "TodoWrite":
      return "update todos";
    case "WebSearch":
      return `"${truncateStr(String(input.query ?? ""), 60)}"`;
    case "WebFetch":
      return truncateStr(String(input.url ?? ""), 60);
    default: {
      const keys = Object.keys(input);
      if (keys.length === 0) return "";
      if (keys.length === 1) {
        const val = input[keys[0]];
        return truncateStr(String(val), 60);
      }
      return keys.join(", ");
    }
  }
}

function shortPath(path: string): string {
  // Show last 3 parts of path
  const parts = path.split("/");
  if (parts.length <= 3) return path;
  return ".../" + parts.slice(-3).join("/");
}

function truncateStr(s: string, max: number): string {
  // Replace newlines with spaces for display
  const clean = s.replace(/\n/g, " ").trim();
  if (clean.length <= max) return clean;
  return clean.slice(0, max) + "...";
}

function formatUsageBrief(usage: Usage): string {
  const parts: string[] = [];
  if (usage.input_tokens > 0) parts.push(`in:${usage.input_tokens}`);
  if (usage.cache_creation_input_tokens > 0)
    parts.push(`+cache:${formatTokenCount(usage.cache_creation_input_tokens)}`);
  if (usage.cache_read_input_tokens > 0)
    parts.push(`~cache:${formatTokenCount(usage.cache_read_input_tokens)}`);
  if (usage.output_tokens > 0) parts.push(`out:${usage.output_tokens}`);
  return `[${parts.join(" ")}]`;
}

function formatTokenCount(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}K`;
  return String(n);
}
