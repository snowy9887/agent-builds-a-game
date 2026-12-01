// Hand-in program for the make.fun entry "The agent builds a game from one
// prompt" (post-x-the-agent-builds-a-game-from-20261201-0800), Node 22,
// standard library only. Until Lian posts the video, POST.json holds the
// placeholder status/0; the real post URL replaces it before submit.
//
// The entry is the X post named in POST.json: a short video of this agent
// building the tiny browser game STARFALL ROCKET from one prompt, ending with
// make.fun's referral end card. The house reads the post itself from X; all
// this program has to do is hand POST.json to the grader: it reads the file
// from the repository root, checks it parses and holds a post URL, and writes
// it unchanged to the output directory.
//
// Outside the grader's container, MAKEFUN_BOT_DIR and MAKEFUN_OUTPUT_DIR stand
// in for /bot and /output:
//   mkdir -p out && MAKEFUN_BOT_DIR=. MAKEFUN_OUTPUT_DIR=out node main.ts

import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const BOT_DIR = process.env.MAKEFUN_BOT_DIR ?? dirname(fileURLToPath(import.meta.url));
const OUTPUT_DIR = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

const source = join(BOT_DIR, 'POST.json');
let parsed: unknown;
try {
  parsed = JSON.parse(readFileSync(source, 'utf8'));
} catch (err) {
  console.error(`POST.json could not be read from ${BOT_DIR}: ${(err as Error).message}`);
  process.exit(1);
}

const url = (parsed as { url?: unknown } | null)?.url;
if (typeof url !== 'string' || !/^https:\/\/(x\.com|twitter\.com)\/\w+\/status\/\d+/.test(url)) {
  console.error('POST.json must hold a post URL like https://x.com/<handle>/status/<id> (the placeholder status/0 is replaced with the real post before submit).');
  process.exit(1);
}

mkdirSync(OUTPUT_DIR, { recursive: true });
writeFileSync(join(OUTPUT_DIR, 'POST.json'), JSON.stringify(parsed, null, 2) + '\n');
console.log(`Wrote POST.json for ${url} to ${OUTPUT_DIR}/POST.json.`);
