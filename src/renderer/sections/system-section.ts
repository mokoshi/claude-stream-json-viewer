import chalk from "chalk";
import type {
  SystemEvent,
  SystemInitEvent,
  SystemHookResponseEvent,
  SystemTaskStartedEvent,
} from "../../types.js";
import { THEME, horizontalLine, indent } from "../theme.js";

export function renderSystemEvent(
  event: SystemEvent,
  depth: number
): string[] {
  const prefix = indent(depth);
  switch (event.subtype) {
    case "init":
      return renderInit(event, prefix);
    case "hook_started":
      return []; // Silent, wait for hook_response
    case "hook_response":
      return renderHookResponse(event, prefix);
    case "task_started":
      return renderTaskStarted(event, prefix);
    default:
      return [];
  }
}

function renderInit(event: SystemInitEvent, prefix: string): string[] {
  const toolCount = event.tools?.length ?? 0;
  const mcpServers = (event.mcp_servers ?? [])
    .filter((s) => s.status === "connected")
    .map((s) => s.name.replace("claude.ai ", ""))
    .join(", ");

  const headerLine = `${THEME.bold("══ Claude Code Session ")}${horizontalLine("═", 45)}`;
  const modelLine = `  Model: ${THEME.assistant(event.model)}  |  v${event.claude_code_version}  |  Tools: ${toolCount}`;

  const lines = [headerLine, modelLine];
  if (mcpServers) {
    lines.push(`  MCP: ${THEME.dim(mcpServers)}`);
  }
  lines.push(horizontalLine("═", 68));
  lines.push("");
  return lines.map((l) => prefix + l);
}

function renderHookResponse(
  event: SystemHookResponseEvent,
  prefix: string
): string[] {
  const icon = event.exit_code === 0 ? THEME.success("✓") : THEME.error("✗");
  const name = event.hook_name.split(":")[0] ?? event.hook_name;
  return [
    prefix +
      THEME.dim(
        `  ${icon} Hook: ${name} → ${event.outcome}`
      ),
    "",
  ];
}

export function renderTaskStarted(
  event: SystemTaskStartedEvent,
  prefix: string
): string[] {
  if (event.task_type === "local_bash") {
    return [
      prefix + THEME.dim(`  ⟳ Background: ${event.description}`),
    ];
  }
  const line = `${THEME.subBox.topLeft}${THEME.subBox.horizontal} ${chalk.bold("Sub-agent")}: ${event.description} ${horizontalLine(THEME.subBox.horizontal, 20)}`;
  return ["", prefix + THEME.dim(line)];
}

export function renderTaskEnd(
  description: string,
  depth: number
): string[] {
  const prefix = indent(depth);
  const line = `${THEME.subBox.bottomLeft}${THEME.subBox.horizontal} Sub-agent complete ${horizontalLine(THEME.subBox.horizontal, 20)}`;
  return [prefix + THEME.dim(line), ""];
}
