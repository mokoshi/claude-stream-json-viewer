import { THEME } from "../theme.js";

export interface TableColumn {
  header: string;
  align?: "left" | "right";
  width?: number;
}

export function formatTable(
  columns: TableColumn[],
  rows: string[][]
): string[] {
  const box = THEME.summaryBox;

  // Calculate column widths
  const widths = columns.map((col, i) => {
    const headerWidth = col.header.length;
    const maxDataWidth = rows.reduce(
      (max, row) => Math.max(max, (row[i] ?? "").length),
      0
    );
    return col.width ?? Math.max(headerWidth, maxDataWidth);
  });

  const pad = (text: string, width: number, align: "left" | "right" = "left") => {
    if (align === "right") return text.padStart(width);
    return text.padEnd(width);
  };

  const makeLine = (
    left: string,
    mid: string,
    right: string,
    fill: string
  ) => {
    const cells = widths.map((w) => fill.repeat(w + 2));
    return left + cells.join(mid) + right;
  };

  const makeRow = (cells: string[]) => {
    const paddedCells = cells.map((cell, i) =>
      ` ${pad(cell, widths[i], columns[i].align)} `
    );
    return box.vertical + paddedCells.join(box.vertical) + box.vertical;
  };

  const lines: string[] = [];
  lines.push(makeLine(box.topLeft, box.teeDown, box.topRight, box.horizontal));
  lines.push(makeRow(columns.map((c) => c.header)));
  lines.push(makeLine(box.teeRight, box.cross, box.teeLeft, box.horizontal));
  for (const row of rows) {
    lines.push(makeRow(row));
  }
  lines.push(
    makeLine(box.bottomLeft, box.teeUp, box.bottomRight, box.horizontal)
  );
  return lines;
}

export function formatNumber(n: number): string {
  return n.toLocaleString("en-US");
}

export function formatCost(usd: number): string {
  return `$${usd.toFixed(4)}`;
}

export function formatDuration(ms: number): string {
  const seconds = Math.floor(ms / 1000);
  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = seconds % 60;
  if (minutes === 0) return `${seconds}s`;
  return `${minutes}m ${remainingSeconds}s`;
}
