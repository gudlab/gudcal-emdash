import { GUDCAL_API_BASE } from "./constants";
import type {
	BookingFilter,
	GudCalBooking,
	GudCalBookingPage,
	GudCalErrorCode,
	GudCalEventType,
	GudCalMe,
	GudCalResult,
} from "./types";

export type FetchLike = (url: string, init?: RequestInit) => Promise<Response>;

function isRecord(value: unknown): value is Record<string, unknown> {
	return typeof value === "object" && value !== null && !Array.isArray(value);
}

function asString(value: unknown): string | undefined {
	return typeof value === "string" && value.length > 0 ? value : undefined;
}

function asNumber(value: unknown): number | undefined {
	return typeof value === "number" && Number.isFinite(value) ? value : undefined;
}

function asBoolean(value: unknown): boolean | undefined {
	return typeof value === "boolean" ? value : undefined;
}

/**
 * Build a GudCal API URL. Always `https://www.gudcal.com/api/v1…`.
 * Paths must be relative (`/me`); a host in `path` is rejected.
 */
export function gudcalUrl(
	path: string,
	query?: Record<string, string | number | undefined>,
): string {
	if (!path.startsWith("/") || path.startsWith("//") || path.includes("://")) {
		throw new Error("GudCal API path must start with a single /");
	}
	const url = new URL(`${GUDCAL_API_BASE}${path}`);
	if (url.origin !== "https://www.gudcal.com") {
		throw new Error("GudCal API URL must stay on www.gudcal.com");
	}
	if (query) {
		for (const [key, value] of Object.entries(query)) {
			if (value === undefined) continue;
			url.searchParams.set(key, String(value));
		}
	}
	return url.toString();
}

export function authHeader(apiKey: string): { Authorization: string } {
	return { Authorization: `Bearer ${apiKey}` };
}

function errorFromStatus(
	status: number,
	retryAfter?: string | null,
): {
	code: GudCalErrorCode;
	message: string;
	retryAfter?: string;
} {
	if (status === 401) {
		return { code: "unauthorized", message: "GudCal rejected the API key (401)." };
	}
	if (status === 429) {
		return {
			code: "rate_limited",
			message: retryAfter
				? `GudCal rate-limited this request (429). Retry after ${retryAfter}s.`
				: "GudCal rate-limited this request (429).",
			retryAfter: retryAfter ?? undefined,
		};
	}
	return { code: "http", message: `GudCal returned HTTP ${status}.` };
}

function readErrorMessage(body: unknown, fallback: string): string {
	if (isRecord(body) && typeof body.error === "string" && body.error.length > 0) {
		return body.error;
	}
	return fallback;
}

async function readJson(response: Response): Promise<unknown> {
	const text = await response.text();
	if (!text) return null;
	try {
		return JSON.parse(text) as unknown;
	} catch {
		return null;
	}
}

export async function gudcalGet<T>(
	fetchFn: FetchLike,
	apiKey: string,
	path: string,
	query?: Record<string, string | number | undefined>,
): Promise<GudCalResult<T>> {
	if (!apiKey.trim()) {
		return {
			ok: false,
			code: "no_key",
			message: "Add a GudCal API key in plugin settings.",
		};
	}

	const url = gudcalUrl(path, query);
	let response: Response;
	try {
		response = await fetchFn(url, {
			method: "GET",
			headers: {
				...authHeader(apiKey),
				Accept: "application/json",
			},
		});
	} catch {
		return {
			ok: false,
			code: "network",
			message: "Could not reach GudCal. Check the site can call www.gudcal.com.",
		};
	}

	const body = await readJson(response);
	if (!response.ok) {
		const mapped = errorFromStatus(response.status, response.headers.get("retry-after"));
		return {
			ok: false,
			code: mapped.code,
			status: response.status,
			message: readErrorMessage(body, mapped.message),
			retryAfter: mapped.retryAfter,
		};
	}

	return { ok: true, data: body as T };
}

export function parseMe(body: unknown): GudCalMe | null {
	if (!isRecord(body)) return null;
	const username = asString(body.username);
	if (!username) return null;
	return {
		id: asString(body.id),
		name: asString(body.name),
		email: asString(body.email),
		username,
		timezone: asString(body.timezone),
	};
}

export function parseEventType(value: unknown): GudCalEventType | null {
	if (!isRecord(value)) return null;
	const slug = asString(value.slug);
	const title = asString(value.title);
	if (!slug || !title) return null;
	return {
		id: asString(value.id),
		title,
		slug,
		duration: asNumber(value.duration),
		isActive: asBoolean(value.isActive) ?? true,
		price: value.price,
		description: asString(value.description),
		color: asString(value.color),
	};
}

export function parseEventTypes(body: unknown): GudCalEventType[] {
	const list = Array.isArray(body)
		? body
		: isRecord(body) && Array.isArray(body.eventTypes)
			? body.eventTypes
			: isRecord(body) && Array.isArray(body.items)
				? body.items
				: [];
	return list.map(parseEventType).filter((item): item is GudCalEventType => item !== null);
}

export function parseBooking(value: unknown): GudCalBooking | null {
	if (!isRecord(value)) return null;
	const uid = asString(value.uid) ?? asString(value.id);
	if (!uid) return null;
	return {
		uid,
		eventType: asString(value.eventType),
		eventSlug: asString(value.eventSlug),
		guestName: asString(value.guestName),
		guestEmail: asString(value.guestEmail),
		startTime: asString(value.startTime),
		endTime: asString(value.endTime),
		status: asString(value.status),
		notes: asString(value.notes),
		createdAt: asString(value.createdAt),
	};
}

/**
 * Docs show a bare array; the live API returns `{ bookings, total, limit, offset }`.
 * Accept both.
 */
export function parseBookings(
	body: unknown,
	fallbackLimit = 20,
	fallbackOffset = 0,
): GudCalBookingPage {
	if (Array.isArray(body)) {
		const bookings = body.map(parseBooking).filter((item): item is GudCalBooking => item !== null);
		return { bookings, total: bookings.length, limit: fallbackLimit, offset: fallbackOffset };
	}
	if (isRecord(body) && Array.isArray(body.bookings)) {
		const bookings = body.bookings
			.map(parseBooking)
			.filter((item): item is GudCalBooking => item !== null);
		return {
			bookings,
			total: asNumber(body.total) ?? bookings.length,
			limit: asNumber(body.limit) ?? fallbackLimit,
			offset: asNumber(body.offset) ?? fallbackOffset,
		};
	}
	return { bookings: [], total: 0, limit: fallbackLimit, offset: fallbackOffset };
}

export async function getMe(fetchFn: FetchLike, apiKey: string): Promise<GudCalResult<GudCalMe>> {
	const result = await gudcalGet<unknown>(fetchFn, apiKey, "/me");
	if (!result.ok) return result;
	const me = parseMe(result.data);
	if (!me) {
		return { ok: false, code: "http", message: "GudCal /me did not include a username." };
	}
	return { ok: true, data: me };
}

export async function getEventTypes(
	fetchFn: FetchLike,
	apiKey: string,
): Promise<GudCalResult<GudCalEventType[]>> {
	const result = await gudcalGet<unknown>(fetchFn, apiKey, "/event-types");
	if (!result.ok) return result;
	return { ok: true, data: parseEventTypes(result.data) };
}

export async function getBookings(
	fetchFn: FetchLike,
	apiKey: string,
	opts: { filter?: BookingFilter; limit?: number; offset?: number } = {},
): Promise<GudCalResult<GudCalBookingPage>> {
	const limit = opts.limit ?? 20;
	const offset = opts.offset ?? 0;
	const result = await gudcalGet<unknown>(fetchFn, apiKey, "/bookings", {
		filter: opts.filter ?? "upcoming",
		limit,
		offset,
	});
	if (!result.ok) return result;
	return { ok: true, data: parseBookings(result.data, limit, offset) };
}

/** Newest first. Prefer createdAt; fall back to startTime when createdAt is missing. */
export function sortBookingsByCreatedAt(bookings: GudCalBooking[]): GudCalBooking[] {
	return [...bookings].sort((a, b) => {
		const aKey = a.createdAt ?? a.startTime ?? "";
		const bKey = b.createdAt ?? b.startTime ?? "";
		return bKey.localeCompare(aKey);
	});
}

export function eventTypeLabel(event: GudCalEventType): string {
	const duration = event.duration ? ` · ${event.duration} min` : "";
	const price =
		typeof event.price === "number"
			? ` · ${event.price}`
			: typeof event.price === "string" && event.price
				? ` · ${event.price}`
				: "";
	const inactive = event.isActive === false ? " (inactive)" : "";
	return `${event.title}${duration}${price}${inactive}`;
}

/** True if a serialized payload contains the raw API key. Used in tests. */
export function payloadContainsKey(payload: unknown, apiKey: string): boolean {
	if (!apiKey) return false;
	return JSON.stringify(payload).includes(apiKey);
}
