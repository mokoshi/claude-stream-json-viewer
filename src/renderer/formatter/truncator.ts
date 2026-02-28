import chalk from "chalk";

const DEFAULT_MAX_LINES = 30;
const HEAD_LINES = 10;
const TAIL_LINES = 5;
const MAX_LINE_LENGTH = 200;

export function truncateContent(
  content: string,
  maxLines: number = DEFAULT_MAX_LINES
): string {
  const lines = content.split("\n");

  // Truncate individual long lines
  const truncatedLines = lines.map((line) => {
    if (line.length > MAX_LINE_LENGTH) {
      return line.slice(0, MAX_LINE_LENGTH) + chalk.dim("...");
    }
    return line;
  });

  if (truncatedLines.length <= maxLines) {
    return truncatedLines.join("\n");
  }

  const head = truncatedLines.slice(0, HEAD_LINES);
  const tail = truncatedLines.slice(-TAIL_LINES);
  const hidden = truncatedLines.length - HEAD_LINES - TAIL_LINES;

  return [
    ...head,
    chalk.dim(`    ... [${hidden} lines hidden] ...`),
    ...tail,
  ].join("\n");
}

export function summarizeContent(content: string): string {
  const lines = content.split("\n").filter((l) => l.trim());
  const chars = content.length;
  return chalk.dim(`[${lines.length} lines, ${formatSize(chars)}]`);
}

function formatSize(chars: number): string {
  if (chars < 1024) return `${chars} chars`;
  if (chars < 1024 * 1024) return `${(chars / 1024).toFixed(1)}KB`;
  return `${(chars / (1024 * 1024)).toFixed(1)}MB`;
}
