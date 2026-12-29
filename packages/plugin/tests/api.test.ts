import { describe, expect, it } from "vitest";
import {
	authHeader,
	gudcalGet,
	gudcalUrl,
	parseBookings,
	parseEventTypes,
	parseMe,
	payloadContainsKey,
	sortBookingsByCreatedAt,
} from "../src/api";
import { GUDCAL_API_BASE } from "../src/constants";

const KEY = "gck_test_secret_key_do_not_leak";

function jsonResponse(status: number, body: unknown, headers: Record<string, string> = {}) {
	return new Response(JSON.stringify(body), {
		status,
		headers: { "content-type": "application/json", ...headers },
	});
}

describe("gudcalUrl", () => {
	it("always uses https://www.gudcal.com/api/v1", () => {
		expect(gudcalUrl("/me")).toBe(`${GUDCAL_API_BASE}/me`);
		expect(gudcalUrl("/event-types")).toBe(`${GUDCAL_API_BASE}/event-types`);
		expect(gudcalUrl("/bookings", { filter: "upcoming", limit: 8 })).toBe(
			`${GUDCAL_API_BASE}/bookings?filter=upcoming&limit=8`,
		);
		expect(gudcalUrl("/me")).not.toContain("://gudcal.com/");
		expect(gudcalUrl("/me")).toContain("www.gudcal.com");
	});

	it("rejects paths that could leave www", () => {
		expect(() => gudcalUrl("https://gudcal.com/api/v1/me")).toThrow(/must start/);
		expect(() => gudcalUrl("//evil.example/me")).toThrow(/must start/);
		expect(() => gudcalUrl("me")).toThrow(/must start/);
	});
});

describe("auth header", () => {
	it("sends Bearer with the given key (any prefix)", () => {
		expect(authHeader("gck_abc")).toEqual({ Authorization: "Bearer gck_abc" });
		expect(authHeader("fc_abc")).toEqual({ Authorization: "Bearer fc_abc" });
		expect(authHeader("plain-key")).toEqual({ Authorization: "Bearer plain-key" });
	});
});

describe("gudcalGet", () => {
	it("GETs www with Authorization and never returns the key", async () => {
		const calls: Array<{ url: string; init?: RequestInit }> = [];
		const fetchFn = async (url: string, init?: RequestInit) => {
			calls.push({ url, init });
			return jsonResponse(200, { username: "jane" });
		};
		const result = await gudcalGet(fetchFn, KEY, "/me");
		expect(result.ok).toBe(true);
		expect(calls[0]?.url).toBe(`${GUDCAL_API_BASE}/me`);
		expect(calls[0]?.init?.method).toBe("GET");
		expect((calls[0]?.init?.headers as Record<string, string>).Authorization).toBe(`Bearer ${KEY}`);
		expect(payloadContainsKey(result, KEY)).toBe(false);
	});

	it("maps missing key, 401, 429, and network errors without leaking the key", async () => {
		const empty = await gudcalGet(async () => jsonResponse(200, {}), "", "/me");
		expect(empty).toMatchObject({ ok: false, code: "no_key" });

		const unauthorized = await gudcalGet(
			async () => jsonResponse(401, { error: "bad key" }),
			KEY,
			"/me",
		);
		expect(unauthorized).toMatchObject({ ok: false, code: "unauthorized", status: 401 });
		expect(payloadContainsKey(unauthorized, KEY)).toBe(false);

		const limited = await gudcalGet(
			async () => jsonResponse(429, { error: "slow down" }, { "retry-after": "30" }),
			KEY,
			"/me",
		);
		expect(limited).toMatchObject({ ok: false, code: "rate_limited", retryAfter: "30" });

		const network = await gudcalGet(
			async () => {
				throw new Error("ECONNRESET");
			},
			KEY,
			"/me",
		);
		expect(network).toMatchObject({ ok: false, code: "network" });
		expect(payloadContainsKey(network, KEY)).toBe(false);
	});
});

describe("response shapes", () => {
	it("parses /me username", () => {
		expect(parseMe({ username: "tim", name: "Tim" })).toEqual({
			id: undefined,
			name: "Tim",
			email: undefined,
			username: "tim",
			timezone: undefined,
		});
		expect(parseMe({})).toBeNull();
	});

	it("parses event-types as an array, including inactive", () => {
		const events = parseEventTypes([
			{ title: "Intro", slug: "intro", duration: 30, isActive: true },
			{ title: "Old", slug: "old", isActive: false },
		]);
		expect(events).toHaveLength(2);
		expect(events[1]?.isActive).toBe(false);
	});

	it("parses bookings as a wrapped page or a bare array", () => {
		const wrapped = parseBookings({
			bookings: [{ uid: "a", guestName: "Ada", startTime: "2026-01-01T10:00:00.000Z" }],
			total: 3,
			limit: 8,
			offset: 0,
		});
		expect(wrapped.total).toBe(3);
		expect(wrapped.bookings[0]?.uid).toBe("a");

		const bare = parseBookings([{ uid: "b", guestName: "Ben" }]);
		expect(bare.bookings).toHaveLength(1);
		expect(bare.total).toBe(1);
	});

	it("sorts by createdAt descending", () => {
		const sorted = sortBookingsByCreatedAt([
			{ uid: "old", createdAt: "2026-01-01T00:00:00.000Z" },
			{ uid: "new", createdAt: "2026-06-01T00:00:00.000Z" },
		]);
		expect(sorted.map((b) => b.uid)).toEqual(["new", "old"]);
	});
});
