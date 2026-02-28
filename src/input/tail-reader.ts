import { watch } from "fs";

export async function* tailFile(path: string): AsyncGenerator<string> {
  const file = Bun.file(path);

  // Read existing content first
  let offset = 0;
  if (await file.exists()) {
    const text = await file.text();
    offset = new TextEncoder().encode(text).length;
    const lines = text.split("\n");
    for (const line of lines) {
      yield line;
    }
  }

  // Watch for changes and read new content
  let buffer = "";
  const decoder = new TextDecoder();

  yield* watchForChanges(path, offset, buffer, decoder);
}

async function* watchForChanges(
  path: string,
  startOffset: number,
  buffer: string,
  decoder: TextDecoder
): AsyncGenerator<string> {
  let offset = startOffset;
  let pendingResolve: ((value: string[]) => void) | null = null;

  const watcher = watch(path, async () => {
    const file = Bun.file(path);
    const size = file.size;
    if (size <= offset) return;

    const slice = file.slice(offset, size);
    const bytes = await slice.arrayBuffer();
    offset = size;

    const newText = decoder.decode(new Uint8Array(bytes), { stream: true });
    buffer += newText;
    const lines = buffer.split("\n");
    buffer = lines.pop() ?? "";

    if (lines.length > 0 && pendingResolve) {
      pendingResolve(lines);
      pendingResolve = null;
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
