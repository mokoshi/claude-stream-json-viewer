import { createInterface } from "readline";

export async function* readStdin(): AsyncGenerator<string> {
  const rl = createInterface({ input: process.stdin });
  for await (const line of rl) {
    yield line;
  }
}
