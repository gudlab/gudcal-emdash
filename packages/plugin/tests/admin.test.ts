import type { PluginContext } from "emdash/plugin";
import { describe, expect, it } from "vitest";
import { handleAdmin } from "../src/admin";
import { payloadContainsKey } from "../src/api";
import { used } from "../src/budget";
import { GUDCAL_API_BASE } from "../src/constants";

const KEY = "gck_admin_secret_should_never_appear";

interface HttpCall {
	url: string;
	headers: Record<string, string>;
}

function makeCtx(opts: {
	apiKey?: string | null;
	handlers?: Record<string, { status: number; body: unknown; headers?: Record<string, string> }>;
	failNetwork?: boolean;
}) {
	const settings = new Map<string, unknown>();
	if (opts.apiKey) settings.set("apiKey", opts.apiKey);
	const httpCalls: HttpCall[] = [];

	const ctx = {
		settings: {
			list: async () => [...settings.entries()].map(([key, value]) => ({ key, value })),
			get: async (key: string) => settings.get(key) ?? null,
			set: async (key: string, value: unknown) => void settings.set(key, value),
			delete: async (key: string) => settings.delete(key),
		},
		http: {
			fetch: async (url: string, init?: RequestInit) => {
				const headers = (init?.headers ?? {}) as Record<string, string>;
				httpCalls.push({ url, headers });
				if (opts.failNetwork) throw new Error("offline");
				const path = url.replace(GUDCAL_API_BASE, "").split("?")[0] ?? "";
				const stub = opts.handlers?.[path] ?? { status: 404, body: { error: "missing stub" } };
				return new Response(JSON.stringify(stub.body), {
					status: stub.status,
					headers: { "content-type": "application/json", ...(stub.headers ?? {}) },
				});
			},
		},
		log: { debug() {}, info() {}, warn() {}, error() {} },
		plugin: { id: "gudcal", version: "0.1.0" },
		site: { url: "https://example.com", locale: "en" },
	} as unknown as PluginContext;

	return { ctx, httpCalls };
}

const connected = {
	"/me": { status: 200, body: { username: "jane", name: "Jane Doe" } },
	"/event-types": {
		status: 200,
		body: [
			{ title: "Intro call", slug: "intro-call", duration: 30, isActive: true },
			{ title: "Legacy", slug: "legacy", duration: 60, isActive: false },
		],
	},
	"/bookings": {
		status: 200,
		body: {
			bookings: [
				{
					uid: "b1",
					eventType: "Intro call",
					guestName: "Ada",
					startTime: "2026-02-01T10:00:00.000Z",
					status: "CONFIRMED",
					createdAt: "2026-01-20T10:00:00.000Z",
				},
			],
			total: 1,
			limit: 8,
			offset: 0,
		},
	},
};

describe("admin page", () => {
	it("asks for a key when none is stored", async () => {
		const { ctx } = makeCtx({ apiKey: null });
		const res = await handleAdmin(ctx, { type: "page_load", page: "/gudcal" });
		expect(JSON.stringify(res)).toContain("No API key");
		expect(JSON.stringify(res)).toContain("unscoped");
		expect(payloadContainsKey(res, KEY)).toBe(false);
		expect(used(ctx)).toBeLessThanOrEqual(10);
	});

	it("shows username and fills event-type options from /event-types", async () => {
		const { ctx, httpCalls } = makeCtx({ apiKey: KEY, handlers: connected });
		const res = await handleAdmin(ctx, { type: "page_load", page: "/gudcal" });
		const text = JSON.stringify(res);
		expect(text).toContain("Connected as jane");
		expect(text).toContain("intro-call");
		expect(text).toContain("(inactive)");
		expect(text).toContain("GudCalInline");
		expect(text).toContain("GudCal.inline");
		expect(text).toContain("www.gudcal.com/embed.js");
		expect(payloadContainsKey(res, KEY)).toBe(false);
		expect(httpCalls.every((c) => c.url.startsWith(GUDCAL_API_BASE))).toBe(true);
		expect(httpCalls.every((c) => c.url.includes("www.gudcal.com"))).toBe(true);
		expect(used(ctx)).toBeGreaterThan(0);
		expect(used(ctx)).toBeLessThanOrEqual(10);
	});

	it("shows 401 and 429 without echoing the key", async () => {
		const unauthorized = makeCtx({
			apiKey: KEY,
			handlers: { "/me": { status: 401, body: { error: "nope" } } },
		});
		const res401 = await handleAdmin(unauthorized.ctx, { type: "page_load", page: "/gudcal" });
		expect(JSON.stringify(res401)).toContain("API key rejected");
		expect(payloadContainsKey(res401, KEY)).toBe(false);

		const limited = makeCtx({
			apiKey: KEY,
			handlers: {
				"/me": { status: 429, body: { error: "slow" }, headers: { "retry-after": "12" } },
			},
		});
		const res429 = await handleAdmin(limited.ctx, { type: "page_load", page: "/gudcal" });
		expect(JSON.stringify(res429)).toContain("Rate limited");
		expect(payloadContainsKey(res429, KEY)).toBe(false);
	});
});

describe("bookings widget", () => {
	it("lists upcoming bookings and links to the dashboard", async () => {
		const { ctx } = makeCtx({ apiKey: KEY, handlers: connected });
		const res = await handleAdmin(ctx, { type: "page_load", page: "widget:recent-bookings" });
		const text = JSON.stringify(res);
		expect(text).toContain("Ada");
		expect(text).toContain("www.gudcal.com/dashboard");
		expect(payloadContainsKey(res, KEY)).toBe(false);
		expect(used(ctx)).toBeLessThanOrEqual(10);
	});
});
