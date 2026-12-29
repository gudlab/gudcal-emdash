import type { Block, BlockResponse } from "@emdash-cms/blocks/server";
import type { PluginContext } from "emdash/plugin";
import { eventTypeLabel, getBookings, getEventTypes, getMe, sortBookingsByCreatedAt } from "./api";
import { metered } from "./budget";
import { BOOKING_LIMIT, GUDCAL_DASHBOARD_URL, RECENT_BOOKINGS_WIDGET } from "./constants";
import {
	attributeInlineSnippet,
	floatingScriptSnippet,
	inlineScriptSnippet,
	popupScriptSnippet,
	siteComponentSnippet,
} from "./embed";
import { loadApiKey } from "./settings";
import type { BookingFilter, GudCalEventType, GudCalRequestError } from "./types";

function asObject(value: unknown): Record<string, unknown> {
	return typeof value === "object" && value !== null && !Array.isArray(value)
		? (value as Record<string, unknown>)
		: {};
}

function asString(value: unknown): string | undefined {
	return typeof value === "string" && value.length > 0 ? value : undefined;
}

function fetchFn(ctx: PluginContext) {
	const http = ctx.http;
	if (!http) {
		throw new Error("GudCal plugin is missing ctx.http (network:request).");
	}
	return (url: string, init?: RequestInit) => http.fetch(url, init);
}

function errorBlocks(error: GudCalRequestError): Block[] {
	const variant = error.code === "no_key" ? "alert" : "error";
	const title =
		error.code === "no_key"
			? "No API key"
			: error.code === "unauthorized"
				? "API key rejected"
				: error.code === "rate_limited"
					? "Rate limited"
					: error.code === "network"
						? "Could not reach GudCal"
						: "GudCal request failed";
	return [
		{
			type: "banner",
			variant,
			title,
			description: error.message,
		},
	];
}

function keyHelp(): Block {
	return {
		type: "context",
		text: "GudCal API keys are unscoped (full account access). v1 of this plugin only reads: GET /me, /event-types, and /bookings. Create a key in GudCal Dashboard > Settings > API Keys, then paste it into this plugin's settings. The key is never shown again in the admin UI.",
	};
}

function dashboardLink(): Block {
	return {
		type: "actions",
		elements: [
			{
				type: "link",
				label: "Open GudCal dashboard",
				target: { kind: "external", url: GUDCAL_DASHBOARD_URL },
				appearance: "primary",
			},
		],
	};
}

function eventOptions(events: GudCalEventType[]): Array<{ label: string; value: string }> {
	if (events.length === 0) {
		return [{ label: "No event types yet", value: "" }];
	}
	return events.map((event) => ({ label: eventTypeLabel(event), value: event.slug }));
}

export async function handleAdmin(rawCtx: PluginContext, input: unknown): Promise<BlockResponse> {
	const ctx = metered(rawCtx);
	const interaction = asObject(input);
	const type = interaction.type;

	if (type === "page_load") {
		const page = asString(interaction.page) ?? "/gudcal";
		if (page === `widget:${RECENT_BOOKINGS_WIDGET}`) {
			return renderBookingsWidget(ctx, "upcoming");
		}
		return renderAdminPage(ctx);
	}

	if (type === "form_submit" && interaction.action_id === "show_snippets") {
		const values = asObject(interaction.values);
		return renderAdminPage(ctx, asString(values.eventSlug));
	}

	if (type === "block_action") {
		const actionId = asString(interaction.action_id) ?? "";
		if (actionId === "widget_upcoming") return renderBookingsWidget(ctx, "upcoming");
		if (actionId === "widget_recent") return renderBookingsWidget(ctx, "recent");
		if (actionId === "widget_bookings_page") return renderBookingsWidget(ctx, "upcoming");
	}

	return { blocks: [] };
}

async function renderAdminPage(ctx: PluginContext, selectedSlug?: string): Promise<BlockResponse> {
	const apiKey = await loadApiKey(ctx);
	if (!apiKey) {
		return {
			blocks: [
				{ type: "header", text: "GudCal" },
				...errorBlocks({
					ok: false,
					code: "no_key",
					message: "Add a GudCal API key in plugin settings, then reopen this page.",
				}),
				keyHelp(),
			],
		};
	}

	const me = await getMe(fetchFn(ctx), apiKey);
	if (!me.ok) {
		return {
			blocks: [{ type: "header", text: "GudCal" }, ...errorBlocks(me), keyHelp()],
		};
	}

	const eventsResult = await getEventTypes(fetchFn(ctx), apiKey);
	if (!eventsResult.ok) {
		return {
			blocks: [
				{ type: "header", text: "GudCal" },
				{
					type: "fields",
					fields: [
						{ label: "Connected as", value: me.data.username },
						{ label: "Name", value: me.data.name ?? "-" },
					],
				},
				...errorBlocks(eventsResult),
			],
		};
	}

	const events = eventsResult.data;
	const selected =
		events.find((event) => event.slug === selectedSlug) ??
		events.find((event) => event.isActive !== false) ??
		events[0];

	const blocks: Block[] = [
		{ type: "header", text: "GudCal" },
		{
			type: "banner",
			title: `Connected as ${me.data.username}`,
			description: me.data.name
				? `${me.data.name} · www.gudcal.com/${me.data.username}`
				: `www.gudcal.com/${me.data.username}`,
		},
		{
			type: "form",
			block_id: "event-picker",
			fields: [
				{
					type: "select",
					action_id: "eventSlug",
					label: "Event type",
					options: eventOptions(events),
					initial_value: selected?.slug ?? "",
				},
			],
			submit: { label: "Show embed snippets", action_id: "show_snippets" },
		},
	];

	if (selected) {
		const snippetOpts = {
			username: me.data.username,
			eventSlug: selected.slug,
			theme: "auto" as const,
		};
		blocks.push(
			{
				type: "section",
				text: `Snippets for **${selected.title}** (\`${selected.slug}\`). Site rendering uses the npm package; the registry plugin cannot ship HTML to visitors.`,
			},
			{ type: "header", text: "Site package" },
			{
				type: "code",
				language: "tsx",
				code: siteComponentSnippet({ ...snippetOpts, mode: "inline" }),
			},
			{ type: "header", text: "embed.js - inline" },
			{ type: "code", language: "tsx", code: inlineScriptSnippet(snippetOpts) },
			{ type: "header", text: "embed.js - popup" },
			{ type: "code", language: "tsx", code: popupScriptSnippet(snippetOpts) },
			{ type: "header", text: "embed.js - floating button" },
			{ type: "code", language: "tsx", code: floatingScriptSnippet(snippetOpts) },
			{ type: "header", text: "Data attribute (inline)" },
			{ type: "code", language: "tsx", code: attributeInlineSnippet(snippetOpts) },
		);
	} else {
		blocks.push({
			type: "empty",
			title: "No event types",
			description: "Create an event type in the GudCal dashboard, then reopen this page.",
		});
	}

	blocks.push(keyHelp(), dashboardLink());
	return { blocks };
}

async function renderBookingsWidget(
	ctx: PluginContext,
	view: "upcoming" | "recent",
): Promise<BlockResponse> {
	const apiKey = await loadApiKey(ctx);
	if (!apiKey) {
		return {
			blocks: [
				...errorBlocks({
					ok: false,
					code: "no_key",
					message: "Add a GudCal API key in plugin settings to list bookings.",
				}),
				dashboardLink(),
			],
		};
	}

	const filter: BookingFilter = view === "recent" ? "all" : "upcoming";
	const result = await getBookings(fetchFn(ctx), apiKey, { filter, limit: BOOKING_LIMIT });
	if (!result.ok) {
		return { blocks: [...errorBlocks(result), dashboardLink()] };
	}

	const bookings =
		view === "recent"
			? sortBookingsByCreatedAt(result.data.bookings).slice(0, BOOKING_LIMIT)
			: result.data.bookings;

	return {
		blocks: [
			{
				type: "actions",
				elements: [
					{
						type: "button",
						action_id: "widget_upcoming",
						label: "Upcoming",
						style: view === "upcoming" ? "primary" : "secondary",
					},
					{
						type: "button",
						action_id: "widget_recent",
						label: "Recent",
						style: view === "recent" ? "primary" : "secondary",
					},
				],
			},
			{
				type: "table",
				page_action_id: "widget_bookings_page",
				empty_text: view === "recent" ? "No bookings yet" : "No upcoming bookings",
				columns: [
					{ key: "guest", label: "Guest" },
					{ key: "event", label: "Event" },
					{ key: "when", label: "When", format: "relative_time" },
					{ key: "status", label: "Status", format: "badge" },
				],
				rows: bookings.map((booking) => ({
					guest: booking.guestName ?? booking.guestEmail ?? booking.uid,
					event: booking.eventType ?? booking.eventSlug ?? "-",
					when: booking.startTime ?? booking.createdAt ?? "",
					status: booking.status ?? "",
				})),
			},
			dashboardLink(),
		],
	};
}
