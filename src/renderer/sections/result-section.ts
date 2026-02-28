import chalk from "chalk";
import type { ResultEvent } from "../../types.js";
import { THEME, horizontalLine } from "../theme.js";
import {
  formatTable,
  formatNumber,
  formatCost,
  formatDuration,
} from "../formatter/table-formatter.js";

export function renderResultEvent(event: ResultEvent): string[] {
  const lines: string[] = [];
  const box = THEME.summaryBox;
  const width = 66;

  const statusIcon = event.is_error ? THEME.error("✗") : THEME.success("✓");
  const statusText = event.is_error ? "error" : "success";

  // Header
  lines.push("");
  lines.push(
    `${box.topLeft}${box.horizontal} ${THEME.bold("Session Summary")} ${horizontalLine("═", width - 19)}`
  );

  // Status line
  lines.push(
    `${box.vertical}  ${statusIcon} ${statusText}  |  Duration: ${formatDuration(event.duration_ms)}  |  Turns: ${event.num_turns}  |  Cost: ${THEME.cost(formatCost(event.total_cost_usd))}`
  );
  lines.push(`${box.vertical}`);

  // Model usage table
  const modelEntries = Object.entries(event.modelUsage);
  if (modelEntries.length > 0) {
    const columns = [
      { header: "Model", width: 25 },
      { header: "Input", align: "right" as const, width: 10 },
      { header: "Output", align: "right" as const, width: 10 },
      { header: "Cache Read", align: "right" as const, width: 12 },
      { header: "Cost", align: "right" as const, width: 10 },
    ];

    const rows = modelEntries.map(([model, usage]) => [
      shortenModelName(model),
      formatNumber(usage.inputTokens),
      formatNumber(usage.outputTokens),
      formatNumber(usage.cacheReadInputTokens),
      formatCost(usage.costUSD),
    ]);

    const table = formatTable(columns, rows);
    for (const line of table) {
      lines.push(`${box.vertical}  ${line}`);
    }
  }

  // Cache efficiency
  const totalCacheRead = modelEntries.reduce(
    (sum, [, u]) => sum + u.cacheReadInputTokens,
    0
  );
  const totalCacheCreate = modelEntries.reduce(
    (sum, [, u]) => sum + u.cacheCreationInputTokens,
    0
  );
  const totalInput = modelEntries.reduce(
    (sum, [, u]) => sum + u.inputTokens + u.cacheReadInputTokens + u.cacheCreationInputTokens,
    0
  );
  if (totalInput > 0) {
    const hitRate = ((totalCacheRead / totalInput) * 100).toFixed(1);
    lines.push(`${box.vertical}`);
    lines.push(
      `${box.vertical}  Cache: ${THEME.cacheHit(formatTokenShort(totalCacheRead))} read / ${THEME.cacheMiss(formatTokenShort(totalCacheCreate))} created (${hitRate}% hit)`
    );
  }

  // Footer
  lines.push(
    `${box.bottomLeft}${horizontalLine("═", width)}`
  );
  lines.push("");

  return lines;
}

function shortenModelName(model: string): string {
  return model
    .replace("claude-", "")
    .replace("-20251001", "");
}

function formatTokenShort(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}K`;
  return String(n);
}
