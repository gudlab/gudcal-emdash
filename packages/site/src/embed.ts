export const GUDCAL_ORIGIN = "https://www.gudcal.com";
export const GUDCAL_EMBED_SCRIPT = `${GUDCAL_ORIGIN}/embed.js`;

export type EmbedTheme = "auto" | "light" | "dark";
export type EmbedMode = "inline" | "popup";
export type FloatingPosition = "bottom-right" | "bottom-left" | "top-right" | "top-left";

export interface Prefill {
	name?: string;
	email?: string;
	notes?: string;
}

export interface EmbedUrlOptions {
	username: string;
	eventSlug?: string;
	theme?: EmbedTheme | string;
	brandColor?: string;
	hideDetails?: boolean;
	prefill?: Prefill;
}

function stripHash(color: string): string {
	return color.replace(/^#/, "");
}

export function embedIframeUrl(opts: EmbedUrlOptions): string {
	const user = encodeURIComponent(opts.username);
	const path = opts.eventSlug
		? `${GUDCAL_ORIGIN}/${user}/${encodeURIComponent(opts.eventSlug)}`
		: `${GUDCAL_ORIGIN}/${user}`;
	const params = new URLSearchParams();
	params.set("embed", "true");
	if (opts.theme && opts.theme !== "auto") params.set("theme", String(opts.theme));
	if (opts.brandColor) params.set("brandColor", stripHash(opts.brandColor));
	if (opts.hideDetails) params.set("hideDetails", "1");
	if (opts.prefill?.name) params.set("name", opts.prefill.name);
	if (opts.prefill?.email) params.set("email", opts.prefill.email);
	if (opts.prefill?.notes) params.set("notes", opts.prefill.notes);
	return `${path}?${params.toString()}`;
}
