import { mkdtemp, readFile, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { PACKAGE_NAME, runCli, transformAstroConfig, unifiedDiff } from "../src/install";

const BASE = `import { defineConfig } from "astro/config";
import emdash from "emdash/astro";

export default defineConfig({
	output: "server",
	adapter: {},
	integrations: [
		emdash({
			collections: [],
		}),
	],
});
`;

const WITH_PLUGINS = `import { defineConfig } from "astro/config";
import emdash from "emdash/astro";

export default defineConfig({
	integrations: [
		emdash({
			plugins: [other()],
		}),
	],
});
`;

describe("transformAstroConfig", () => {
	it("adds the named import and plugins: [gudcal()] when plugins is missing", () => {
		const result = transformAstroConfig(BASE);
		expect(result.status).toBe("updated");
		expect(result.next.startsWith(`import { gudcal } from "${PACKAGE_NAME}";\n`)).toBe(true);
		expect(result.next).toContain("plugins: [gudcal()]");
		expect(result.next).toContain("collections: []");
	});

	it("appends gudcal() to an existing plugins array", () => {
		const result = transformAstroConfig(WITH_PLUGINS);
		expect(result.next).toContain("plugins: [other(), gudcal()]");
	});

	it("is idempotent once import and factory are present", () => {
		const once = transformAstroConfig(BASE);
		const twice = transformAstroConfig(once.next);
		expect(twice.status).toBe("unchanged");
		expect(twice.next).toBe(once.next);
		expect(twice.next.split(PACKAGE_NAME).length - 1).toBe(1);
		expect(twice.next.split("gudcal()").length - 1).toBe(1);
	});
});

describe("unifiedDiff", () => {
	it("prints a unified diff of the planned change", () => {
		const next = transformAstroConfig(BASE).next;
		const diff = unifiedDiff("astro.config.mjs", BASE, next);
		expect(diff).toContain("--- astro.config.mjs");
		expect(diff).toContain("+++ astro.config.mjs");
		expect(diff).toContain(`+import { gudcal } from "${PACKAGE_NAME}";`);
		expect(diff).toContain("+");
		expect(diff).toContain("gudcal()");
	});
});

describe("runCli", () => {
	it("dry-run prints the diff and --apply writes the file", async () => {
		const dir = await mkdtemp(join(tmpdir(), "gudcal-install-"));
		const configPath = join(dir, "astro.config.mjs");
		await writeFile(configPath, BASE, "utf8");

		let stdout = "";
		let stderr = "";
		const io = {
			cwd: dir,
			stdout: {
				write(chunk: string) {
					stdout += chunk;
				},
			},
			stderr: {
				write(chunk: string) {
					stderr += chunk;
				},
			},
		};

		const dry = await runCli({ ...io, argv: [] });
		expect(dry).toBe(0);
		expect(stderr).toBe("");
		expect(stdout).toContain("--- astro.config.mjs");
		expect(stdout).toContain("Dry run");
		expect(await readFile(configPath, "utf8")).toBe(BASE);

		stdout = "";
		const applied = await runCli({ ...io, argv: ["--apply"] });
		expect(applied).toBe(0);
		const written = await readFile(configPath, "utf8");
		expect(written).toContain("gudcal()");
		expect(written).toContain(PACKAGE_NAME);

		stdout = "";
		const again = await runCli({ ...io, argv: ["--apply"] });
		expect(again).toBe(0);
		expect(stdout).toContain("Already configured");
		expect(await readFile(configPath, "utf8")).toBe(written);
	});
});
