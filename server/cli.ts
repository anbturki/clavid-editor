#!/usr/bin/env bun
import { existsSync } from "node:fs";
import path from "node:path";
import { parseArgs } from "node:util";
import { APP_DIR, startEditor } from "./server";

const DEFAULT_PORT = 3940;
const USAGE_EXIT_CODE = 2;
const USAGE = `Usage: clavid-editor <folder> [--port ${DEFAULT_PORT}] [--allow-remote-media]

Opens the videos in <folder> in your browser. Nothing leaves this computer.
Videos are in timelines/, exports go to renders/, and your own files belong in media/.

--allow-remote-media lets a video use pictures, clips and sound from web addresses.
CLAVID_FFMPEG, CLAVID_FFPROBE and CLAVID_CHROMIUM override the binaries used.`;

const print = (line: string) => process.stdout.write(`${line}\n`);
const printError = (line: string) => process.stderr.write(`${line}\n`);

const readArguments = () =>
  parseArgs({
    args: Bun.argv.slice(2),
    allowPositionals: true,
    options: {
      port: { type: "string", default: String(DEFAULT_PORT) },
      "allow-remote-media": { type: "boolean", default: false },
      help: { type: "boolean", short: "h", default: false },
    },
  });

const start = (root: string, port: number, allowRemote: boolean) => {
  const { CLAVID_FFMPEG: ffmpeg, CLAVID_FFPROBE: ffprobe, CLAVID_CHROMIUM: chromium } = process.env;
  const editor = startEditor({ root, port, allowRemote, binaries: { ffmpeg, ffprobe, chromium } });
  print(`Editing ${path.resolve(root)}`);
  print(`Open ${editor.url}`);

  let stopping = false;
  const stop = async () => {
    if (stopping) return;
    stopping = true;
    await editor.close();
    process.exit(0);
  };
  process.once("SIGINT", stop);
  process.once("SIGTERM", stop);
};

const main = () => {
  const { values, positionals } = readArguments();
  const [root] = positionals;
  if (values.help) return print(USAGE);
  const port = Number(values.port);
  if (!root || !Number.isInteger(port)) {
    printError(USAGE);
    process.exitCode = USAGE_EXIT_CODE;
    return;
  }
  if (!existsSync(APP_DIR)) throw new Error('Run "bun run build" once before you open the editor.');
  start(root, port, values["allow-remote-media"]);
};

try {
  main();
} catch (error) {
  printError(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
}
