import yargs from "yargs";
import { hideBin } from "yargs/helpers";
import { readFile } from "./input/file-reader.js";
import { readStdin } from "./input/stdin-reader.js";
import { tailFile } from "./input/tail-reader.js";
import { parseStream } from "./parser/stream-parser.js";
import { Renderer } from "./renderer/renderer.js";

const argv = await yargs(hideBin(process.argv))
  .usage("Usage: $0 [options] [file]")
  .option("f", {
    alias: "follow",
    type: "boolean",
    describe: "Follow file for new content (like tail -f)",
    default: false,
  })
  .option("thinking", {
    type: "boolean",
    describe: "Show thinking blocks (default: true)",
    default: true,
  })
  .option("max-tool-output", {
    type: "number",
    describe: "Max lines of tool output to show",
    default: 30,
  })
  .example("$0 output.txt", "View a saved stream-json file")
  .example("$0 -f output.txt", "Follow a file being written to")
  .example("$0 --no-thinking output.txt", "Hide thinking blocks")
  .example(
    'claude -p "hello" --output-format stream-json | $0',
    "Pipe from claude"
  )
  .help()
  .parse();

const filePath = argv._[0] as string | undefined;
const follow = argv.f;
const showThinking = argv.thinking;
const maxToolOutput = argv["maxToolOutput"] as number;

// Determine input source
let lines: AsyncIterable<string>;

if (filePath) {
  if (follow) {
    lines = tailFile(filePath);
  } else {
    lines = readFile(filePath);
  }
} else if (!process.stdin.isTTY) {
  lines = readStdin();
} else {
  console.error(
    "Usage: csvw [options] [file]\n\nProvide a file path or pipe stdin. Use --help for more info."
  );
  process.exit(1);
}

const renderer = new Renderer({ showThinking, maxToolOutput });
const events = parseStream(lines);
await renderer.render(events);
