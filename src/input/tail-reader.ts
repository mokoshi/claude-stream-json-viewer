import { readFile } from "fs/promises";
import { createReadStream, watch, statSync } from "fs";
import { createInterface } from "readline";

export async function* tailFile(path: string): AsyncGenerator<string> {
  // Read existing content first
  let offset = 0;
  try {
    const text = await readFile(path, "utf-8");
    offset = Buffer.byteLength(text, "utf-8");
    const lines = text.split("\n");
    for (const line of lines) {
      yield line;
    }
  } catch {
    // File doesn't exist yet, start from 0
  }

  // Watch for changes and read new content
  yield* watchForChanges(path, offset);
}

async function* watchForChanges(
  path: string,
  startOffset: number
): AsyncGenerator<string> {
  let offset = startOffset;
  let buffer = "";
  let pendingResolve: ((value: string[]) => void) | null = null;

  const watcher = watch(path, () => {
    try {
      const stat = statSync(path);
      const size = stat.size;
      if (size <= offset) return;

      const stream = createReadStream(path, { start: offset, encoding: "utf-8" });
      let newData = "";
      stream.on("data", (chunk: string) => {
        newData += chunk;
      });
      stream.on("end", () => {
        offset = size;
        buffer += newData;
        const lines = buffer.split("\n");
        buffer = lines.pop() ?? "";

        if (lines.length > 0 && pendingResolve) {
          pendingResolve(lines);
          pendingResolve = null;
        }
      });
    } catch {
      // File may be temporarily unavailable
    }
  });

  try {
    while (true) {
      const lines = await new Promise<string[]>((resolve) => {
        pendingResolve = resolve;
      });
      for (const line of lines) {
        yield line;
      }
    }
  } finally {
    watcher.close();
  }
}
