/**
 * Fails when the registry bundle exceeds the caps:
 * 128 KB per file, 256 KB total, 20 files. Run after `emdash-plugin bundle`.
 */

import { readFileSync, readdirSync, statSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { gunzipSync } from "node:zlib";

const KB = 1024;
const PER_FILE = 128 * KB;
const TOTAL = 256 * KB;
const MAX_FILES = 20;

const here = dirname(fileURLToPath(import.meta.url));
const dist = join(here, "..", "dist");
const tarball = readdirSync(dist).find((f) => f.endsWith(".tar.gz"));
if (!tarball) {
	console.error("No tarball in dist/. Run `pnpm bundle` first.");
	process.exit(1);
}

const tar = gunzipSync(readFileSync(join(dist, tarball)));
const files = [];
for (let off = 0; off + 512 <= tar.length; ) {
	const name = tar
		.subarray(off, off + 100)
		.toString("utf8")
		.replace(/\0.*$/s, "");
	if (!name) break;
	const size = Number.parseInt(
		tar
			.subarray(off + 124, off + 136)
			.toString("utf8")
			.replace(/\0.*$/s, "")
			.trim() || "0",
		8,
	);
	if (!name.endsWith("/")) files.push({ name, size });
	off += 512 + Math.ceil(size / 512) * 512;
}

let total = 0;
let failed = false;
for (const f of files) {
	total += f.size;
	const over = f.size > PER_FILE;
	failed ||= over;
	console.log(
		`${(f.size / KB).toFixed(1).padStart(7)} KB  ${f.name}${over ? "  OVER 128 KB" : ""}`,
	);
}
console.log(
	`${(total / KB).toFixed(1).padStart(7)} KB  total (cap 256 KB), ${files.length} files (cap ${MAX_FILES}), tarball ${(statSync(join(dist, tarball)).size / KB).toFixed(1)} KB gzipped`,
);
if (total > TOTAL) failed = true;
if (files.length > MAX_FILES) {
	console.error(`Too many files: ${files.length} (cap ${MAX_FILES})`);
	failed = true;
}
process.exit(failed ? 1 : 0);
