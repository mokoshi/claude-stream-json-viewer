export async function* readFile(path: string): AsyncGenerator<string> {
  const file = Bun.file(path);
  const text = await file.text();
  const lines = text.split("\n");
  for (const line of lines) {
    yield line;
  }
}
