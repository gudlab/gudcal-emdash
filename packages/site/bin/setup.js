#!/usr/bin/env node
import { runCli } from "../dist/install.js";

const code = await runCli({
	argv: process.argv.slice(2),
	cwd: process.cwd(),
	stdout: process.stdout,
	stderr: process.stderr,
});
process.exit(code);
