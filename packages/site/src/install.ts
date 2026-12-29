import { readFile, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import * as ts from "typescript";

export const PACKAGE_NAME = "@gudlab/gudcal-emdash-site";
export const FACTORY_NAME = "gudcal";
export const CONFIG_FILE = "astro.config.mjs";

const IMPORT_LINE = `import { ${FACTORY_NAME} } from "${PACKAGE_NAME}";`;
const INSERTION = `${FACTORY_NAME}()`;

export interface TransformResult {
	status: "unchanged" | "updated";
	next: string;
}

function visitAll(source: ts.SourceFile, visit: (node: ts.Node) => void): void {
	const walk = (node: ts.Node): void => {
		visit(node);
		ts.forEachChild(node, walk);
	};
	walk(source);
}

function hasNamedImport(source: ts.SourceFile, moduleName: string, name: string): boolean {
	let found = false;
	visitAll(source, (node) => {
		if (!ts.isImportDeclaration(node) || !ts.isStringLiteral(node.moduleSpecifier)) return;
		if (node.moduleSpecifier.text !== moduleName) return;
		const clause = node.importClause;
		if (!clause?.namedBindings || !ts.isNamedImports(clause.namedBindings)) return;
		if (clause.namedBindings.elements.some((el) => el.name.text === name)) found = true;
	});
	return found;
}

function hasFactoryCall(source: ts.SourceFile, name: string): boolean {
	let found = false;
	visitAll(source, (node) => {
		if (
			ts.isCallExpression(node) &&
			ts.isIdentifier(node.expression) &&
			node.expression.text === name
		) {
			found = true;
		}
	});
	return found;
}

function emdashCalls(source: ts.SourceFile): ts.CallExpression[] {
	const calls: ts.CallExpression[] = [];
	visitAll(source, (node) => {
		if (
			ts.isCallExpression(node) &&
			ts.isIdentifier(node.expression) &&
			node.expression.text === "emdash"
		) {
			calls.push(node);
		}
	});
	return calls;
}

function indentOf(original: string, pos: number): string {
	const lineStart = original.lastIndexOf("\n", pos - 1) + 1;
	return original.slice(lineStart, pos).match(/^\s*/)?.[0] ?? "\t";
}

/**
 * Insert `gudcal()` into `emdash({ plugins: [...] })` in an Astro config.
 * Idempotent: a config that already imports and calls `gudcal` is left unchanged.
 */
export function transformAstroConfig(original: string): TransformResult {
	const parse = ts.transpileModule(original, {
		reportDiagnostics: true,
		compilerOptions: { allowJs: true, target: ts.ScriptTarget.ES2022 },
	});
	if (parse.diagnostics?.some((d) => d.category === ts.DiagnosticCategory.Error)) {
		throw new Error("Astro config has syntax errors");
	}

	const source = ts.createSourceFile(
		"astro.config.mjs",
		original,
		ts.ScriptTarget.Latest,
		true,
		ts.ScriptKind.JS,
	);
	const alreadyImported = hasNamedImport(source, PACKAGE_NAME, FACTORY_NAME);
	const alreadyCalled = hasFactoryCall(source, FACTORY_NAME);
	if (alreadyImported && alreadyCalled) {
		return { status: "unchanged", next: original };
	}

	const calls = emdashCalls(source);
	if (calls.length !== 1) {
		throw new Error(
			"Expected exactly one emdash({...}) call; custom configs require manual integration",
		);
	}
	const call = calls[0];
	if (!call)
		throw new Error(
			"Expected exactly one emdash({...}) call; custom configs require manual integration",
		);
	const config = call.arguments[0];
	if (!config || !ts.isObjectLiteralExpression(config)) {
		throw new Error("Expected an inline EmDash configuration object");
	}
	if (config.properties.some((p) => ts.isSpreadAssignment(p))) {
		throw new Error("Spread configuration requires manual integration");
	}

	const plugins = config.properties.find(
		(p) => ts.isPropertyAssignment(p) && p.name.getText(source) === "plugins",
	);
	if (
		plugins &&
		(!ts.isPropertyAssignment(plugins) || !ts.isArrayLiteralExpression(plugins.initializer))
	) {
		throw new Error("Expected a literal plugins array");
	}

	let body = original;
	if (alreadyCalled) {
		// Factory is present; only the import is missing.
	} else if (
		plugins &&
		ts.isPropertyAssignment(plugins) &&
		ts.isArrayLiteralExpression(plugins.initializer)
	) {
		const array = plugins.initializer;
		const content = array.elements.map((e) => e.getText(source));
		if (!content.some((text) => text.includes(INSERTION))) {
			body = `${body.slice(0, array.getStart(source))}[${[...content, INSERTION].join(", ")}]${body.slice(array.end)}`;
		}
	} else {
		const first = config.properties[0];
		const indent = first ? indentOf(original, first.getStart(source)) : "\t";
		const closing = indentOf(original, config.end - 1);
		const properties = config.properties.map((p) => p.getText(source));
		body = `${body.slice(0, config.getStart(source))}{\n${[...properties, `plugins: [${INSERTION}]`].map((p) => indent + p).join(",\n")},\n${closing}}${body.slice(config.end)}`;
	}

	if (!alreadyImported) {
		body = `${IMPORT_LINE}\n${body}`;
	}

	return { status: body === original ? "unchanged" : "updated", next: body };
}

/** Minimal unified diff. Enough for an Astro config (small, few hunks). */
export function unifiedDiff(filename: string, before: string, after: string): string {
	if (before === after) return "";
	const a = before.split("\n");
	const b = after.split("\n");
	const lines = [`--- ${filename}`, `+++ ${filename}`];

	let ai = 0;
	let bi = 0;
	while (ai < a.length || bi < b.length) {
		if (ai < a.length && bi < b.length && a[ai] === b[bi]) {
			ai += 1;
			bi += 1;
			continue;
		}
		const startA = ai;
		const startB = bi;
		while (ai < a.length && !b.slice(bi).includes(a[ai] ?? "")) ai += 1;
		while (bi < b.length && !a.slice(startA).includes(b[bi] ?? "")) bi += 1;
		const removed = a.slice(startA, ai);
		const added = b.slice(startB, bi);
		if (removed.length === 0 && added.length === 0) {
			ai += 1;
			bi += 1;
			continue;
		}
		lines.push(
			`@@ -${startA + 1},${Math.max(removed.length, 1)} +${startB + 1},${Math.max(added.length, 1)} @@`,
		);
		for (const line of removed) lines.push(`-${line}`);
		for (const line of added) lines.push(`+${line}`);
	}
	return `${lines.join("\n")}\n`;
}

export interface CliIo {
	argv: string[];
	cwd: string;
	stdout: { write(chunk: string): unknown };
	stderr: { write(chunk: string): unknown };
	readFile?: (path: string) => Promise<string>;
	writeFile?: (path: string, contents: string) => Promise<void>;
}

export async function runCli(io: CliIo): Promise<number> {
	const usage = "Usage: npx @gudlab/gudcal-emdash-site [--apply]";
	if (io.argv.some((arg) => arg !== "--apply")) {
		io.stderr.write(`${usage}\n`);
		return 1;
	}
	const apply = io.argv.includes("--apply");
	const configPath = resolve(io.cwd, CONFIG_FILE);
	const read = io.readFile ?? ((path: string) => readFile(path, "utf8"));
	const write =
		io.writeFile ?? ((path: string, contents: string) => writeFile(path, contents, "utf8"));

	let original: string;
	try {
		original = await read(configPath);
	} catch {
		io.stderr.write(`No ${CONFIG_FILE} in ${io.cwd}. Run this from an EmDash/Astro site.\n`);
		return 1;
	}

	let result: TransformResult;
	try {
		result = transformAstroConfig(original);
	} catch (error) {
		io.stderr.write(`${error instanceof Error ? error.message : String(error)}\n`);
		return 1;
	}

	if (result.status === "unchanged") {
		io.stdout.write(`Already configured. ${PACKAGE_NAME} is in ${CONFIG_FILE}.\n`);
		return 0;
	}

	const diff = unifiedDiff(CONFIG_FILE, original, result.next);
	if (!apply) {
		io.stdout.write(diff);
		io.stdout.write("\nDry run. Re-run with --apply to write this change.\n");
		return 0;
	}

	const latest = await read(configPath);
	if (latest !== original) {
		io.stderr.write(`${CONFIG_FILE} changed while preparing installation. Try again.\n`);
		return 1;
	}
	await write(configPath, result.next);
	io.stdout.write(`Updated ${CONFIG_FILE}. Rebuild and deploy the site next.\n`);
	return 0;
}
