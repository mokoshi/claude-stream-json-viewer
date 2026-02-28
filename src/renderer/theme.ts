import chalk from "chalk";

export const THEME = {
  // Role colors
  assistant: chalk.cyan,
  assistantDim: chalk.cyan.dim,
  user: chalk.green,
  userDim: chalk.green.dim,
  system: chalk.gray,
  thinking: chalk.dim.italic,
  error: chalk.red,
  errorBold: chalk.red.bold,
  success: chalk.green,

  // Section headers
  header: chalk.bold,
  subHeader: chalk.dim,

  // Tool names
  toolName: chalk.yellow.bold,
  toolInput: chalk.dim,
  toolArrow: chalk.yellow(">>"),
  resultArrow: chalk.green("<"),

  // Token display
  tokenCount: chalk.blue,
  cost: chalk.magenta,
  cacheHit: chalk.green,
  cacheMiss: chalk.yellow,

  // Dim
  dim: chalk.dim,
  bold: chalk.bold,

  // Box drawing
  box: {
    topLeft: "╭",
    topRight: "╮",
    bottomLeft: "╰",
    bottomRight: "╯",
    horizontal: "─",
    vertical: "│",
    teeRight: "├",
    teeLeft: "┤",
  },

  // Sub-agent box (different style)
  subBox: {
    topLeft: "┌",
    bottomLeft: "└",
    horizontal: "─",
    vertical: "│",
  },

  // Summary box
  summaryBox: {
    topLeft: "┌",
    topRight: "┐",
    bottomLeft: "└",
    bottomRight: "┘",
    horizontal: "─",
    vertical: "│",
    teeRight: "├",
    teeLeft: "┤",
    cross: "┼",
    teeDown: "┬",
    teeUp: "┴",
  },
} as const;

export function horizontalLine(char: string, width: number): string {
  return char.repeat(width);
}

export function boxTop(label: string, width: number, style = THEME.box): string {
  const labelPart = ` ${label} `;
  const remaining = Math.max(0, width - labelPart.length - 2);
  return `${style.topLeft}${style.horizontal}${labelPart}${horizontalLine(style.horizontal, remaining)}`;
}

export function boxBottom(width: number, style = THEME.box): string {
  return `${style.bottomLeft}${horizontalLine(style.horizontal, width)}`;
}

export function boxLine(content: string, style = THEME.box): string {
  return `${style.vertical}  ${content}`;
}

export function indent(depth: number): string {
  let prefix = "";
  for (let i = 0; i < depth; i++) {
    prefix += `${THEME.dim(THEME.subBox.vertical)} `;
  }
  return prefix;
}
