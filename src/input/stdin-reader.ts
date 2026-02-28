export async function* readStdin(): AsyncGenerator<string> {
  const decoder = new TextDecoder();
  let buffer = "";

  for await (const chunk of Bun.stdin.stream()) {
    buffer += decoder.decode(chunk, { stream: true });
    const lines = buffer.split("\n");
    // Keep the last incomplete line in buffer
    buffer = lines.pop() ?? "";
    for (const line of lines) {
      yield line;
    }
  }
  // Flush remaining buffer
  if (buffer.trim()) {
    yield buffer;
  }
}
