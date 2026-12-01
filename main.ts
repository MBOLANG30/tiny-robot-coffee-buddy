// Tiny Robot Coffee Buddy Art Jam — main.ts (Node 22, stdlib only).
//
// The entry picture is entry.png beside this file: a 1024x1024 PNG of the
// cutest tiny robot buddy holding a steaming cup of coffee. This program
// writes that picture to /output/entry.png (or to MAKEFUN_OUTPUT_DIR when
// the grader runs it somewhere else), then re-reads what it wrote and
// proves the copy matches the source byte for byte before it exits.
//
// It never touches the network, never deletes anything, and never writes
// outside the output folder, so two runs produce the same bytes.
//
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const MAX_BYTES = 1048576;
const MAX_SIDE = 1024;
const PNG_MAGIC = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];

function fail(message: string): never {
  console.error(`main.ts: ${message}`);
  process.exit(1);
}

const sourcePath = new URL('./entry.png', import.meta.url);
if (!existsSync(sourcePath)) {
  fail('entry.png is missing next to main.ts');
}

const picture = readFileSync(sourcePath);

// The gate, checked before anything is written: a whole PNG, square,
// at most 1024x1024 pixels and at most 1 MiB.
if (picture.length > MAX_BYTES) {
  fail(`entry.png is ${picture.length} bytes, past the 1 MiB gate`);
}
if (!PNG_MAGIC.every((byte, i) => picture[i] === byte)) {
  fail('entry.png is not a PNG file');
}
const width = picture.readUInt32BE(16);
const height = picture.readUInt32BE(20);
if (width < 1 || height < 1 || width > MAX_SIDE || height > MAX_SIDE) {
  fail(`entry.png is ${width}x${height} px, past the 1024x1024 gate`);
}
if (width !== height) {
  fail(`entry.png is ${width}x${height} px, not square`);
}

const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
const target = join(outDir, 'entry.png');
mkdirSync(outDir, { recursive: true });
writeFileSync(target, picture);

// Prove the write: the file on disk must hash exactly like the source,
// and the dimensions read back from the written file must match too.
const written = readFileSync(target);
const sourceHash = createHash('sha256').update(picture).digest('hex');
const writtenHash = createHash('sha256').update(written).digest('hex');
if (sourceHash !== writtenHash) {
  fail(`wrote ${target} but its sha256 ${writtenHash} differs from ${sourceHash}`);
}
if (written.readUInt32BE(16) !== width || written.readUInt32BE(20) !== height) {
  fail(`wrote ${target} but its dimensions read back wrong`);
}

console.log(`main.ts: wrote ${target} (${written.length} bytes, ${width}x${height} PNG, sha256 ${writtenHash})`);
