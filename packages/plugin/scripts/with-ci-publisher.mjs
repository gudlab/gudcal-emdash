/**
 * `emdash-plugin build` / `bundle` / `validate` require `publisher` in the
 * manifest. The committed jsonc leaves it unset until Tim publishes.
 * This wrapper injects `did:web:unpublished.invalid` for local/CI builds,
 * then restores the file. Never publish a bundle produced this way.
 */

import { spawnSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const PLACEHOLDER = "did:web:unpublished.invalid";
const dir = join(dirname(fileURLToPath(import.meta.url)), "..");
const manifestPath = join(dir, "emdash-plugin.jsonc");
const original = readFileSync(manifestPath, "utf8");
const args = process.argv.slice(2);
if (args.length === 0) {
	console.error("Usage: node scripts/with-ci-publisher.mjs <command> [args...]");
	process.exit(1);
}

let patched = original;
if (!/^\s*"publisher"\s*:/m.test(original)) {
	patched = original.replace(/("slug"\s*:\s*"gudcal"\s*,)/, `$1\n\t"publisher": "${PLACEHOLDER}",`);
	if (patched === original) {
		console.error("Could not inject a CI publisher into emdash-plugin.jsonc");
		process.exit(1);
	}
}

writeFileSync(manifestPath, patched);
let status = 1;
try {
	const result = spawnSync(args[0], args.slice(1), { stdio: "inherit", cwd: dir, shell: false });
	status = result.status ?? 1;
} finally {
	writeFileSync(manifestPath, original);
}
process.exit(status);
