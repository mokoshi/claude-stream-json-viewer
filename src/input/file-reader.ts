import { readFile as fsReadFile } from "fs/promises";

export async function* readFile(path: string): AsyncGenerator<string> {
  const text = await fsReadFile(path, "utf-8");
  const lines = text.split("\n");
  for (const line of lines) {
    yield line;
  }
}
