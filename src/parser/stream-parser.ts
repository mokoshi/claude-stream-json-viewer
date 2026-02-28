import type { StreamEvent } from "../types.js";

export async function* parseStream(
  lines: AsyncIterable<string>
): AsyncGenerator<StreamEvent> {
  for await (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    try {
      const event = JSON.parse(trimmed) as StreamEvent;
      if (event && typeof event === "object" && "type" in event) {
        yield event;
      }
    } catch {
      // Skip malformed JSON lines
    }
  }
}
