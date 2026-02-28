import chalk from "chalk";
import type {
  UserEvent,
  UserContentBlock,
  UserTextContent,
  UserToolResultContent,
} from "../../types.js";
import { THEME, indent } from "../theme.js";
import type { ToolUseInfo } from "../../tracker/tool-tracker.js";
import { truncateContent, summarizeContent } from "../formatter/truncator.js";

export function renderUserEvent(
  event: UserEvent,
  depth: number,
  matchTool: (toolUseId: string) => ToolUseInfo | undefined,
  maxToolOutput: number,
  isSubAgentPrompt: boolean = false
): string[] {
  const prefix = indent(depth);
  const lines: string[] = [];

  for (const block of event.message.content) {
    if (block.type === "text") {
      lines.push(
        ...renderUserText(
          block,
          event.isSynthetic ?? false,
          prefix,
          isSubAgentPrompt
        )
      );
    } else if (block.type === "tool_result") {
      lines.push(
        ...renderToolResult(block, matchTool, prefix, maxToolOutput)
      );
    }
  }

  return lines;
}

function renderUserText(
  block: UserTextContent,
  isSynthetic: boolean,
  prefix: string,
  isSubAgentPrompt: boolean
): string[] {
  const text = block.text.trim();
  if (!text) return [];

  if (isSynthetic || isSubAgentPrompt) {
    const charCount = text.length;
    const label = isSynthetic ? "Synthetic" : "Sub-agent prompt";
    return [
      prefix + THEME.dim(`  [${label}: ${charCount} chars]`),
    ];
  }

  // Regular user text
  const lines = text.split("\n");
  if (lines.length > 5) {
    const truncated = truncateContent(text, 10);
    const truncatedLines = truncated.split("\n");
    return [
      "",
      prefix + THEME.user("  User:"),
      ...truncatedLines.map((l) => prefix + "  " + l),
      "",
    ];
  }
  return [
    "",
    prefix + THEME.user("  User: ") + lines[0],
    ...lines.slice(1).map((l) => prefix + "  " + l),
    "",
  ];
}

function renderToolResult(
  block: UserToolResultContent,
  matchTool: (toolUseId: string) => ToolUseInfo | undefined,
  prefix: string,
  maxToolOutput: number
): string[] {
  const toolInfo = matchTool(block.tool_use_id);
  const toolName = toolInfo?.name ?? "unknown";
  const isError = block.is_error ?? false;
  const rawContent = typeof block.content === "string" ? block.content : "";
  const content = stripXmlTags(rawContent);

  const icon = isError ? THEME.error("✗") : THEME.success("✓");
  const nameDisplay = isError
    ? THEME.errorBold(toolName)
    : THEME.dim(toolName);

  const summary = buildToolResultSummary(toolName, content, isError);

  const lines: string[] = [];
  lines.push(prefix + `  ${icon} ${nameDisplay}: ${summary}`);

  // Show expanded error content only for non-trivial errors
  if (isError && content && !isTrivialError(content)) {
    const truncated = truncateContent(content, Math.min(maxToolOutput, 5));
    for (const line of truncated.split("\n")) {
      lines.push(prefix + THEME.error(`    ${line}`));
    }
  }

  return lines;
}

function stripXmlTags(text: string): string {
  return text.replace(/<\/?[a-z_-]+>/gi, "").trim();
}

function isTrivialError(content: string): boolean {
  const lower = content.toLowerCase();
  return (
    lower.includes("sibling tool call errored") ||
    content.length < 20
  );
}

function buildToolResultSummary(
  toolName: string,
  content: string,
  isError: boolean
): string {
  if (isError) {
    const firstLine = content.split("\n")[0] ?? "";
    return THEME.error(firstLine.slice(0, 80));
  }

  const lineCount = content.split("\n").filter((l) => l.trim()).length;

  switch (toolName) {
    case "Read":
      return THEME.dim(`${lineCount} lines`);
    case "Bash": {
      const firstLine = content.split("\n")[0] ?? "";
      if (lineCount <= 1) return THEME.dim(firstLine.slice(0, 80) || "(no output)");
      return THEME.dim(`${lineCount} lines`);
    }
    case "Glob":
      return THEME.dim(`${lineCount} files`);
    case "Grep":
      return THEME.dim(`${lineCount} matches`);
    case "Write":
    case "Edit":
      return THEME.dim("ok");
    case "Skill":
      return THEME.dim(content.slice(0, 60));
    case "TodoWrite":
      return THEME.dim("updated");
    default:
      if (content.length < 80) return THEME.dim(content);
      return summarizeContent(content);
  }
}
