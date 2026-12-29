import { GUDCAL_EMBED_SCRIPT, GUDCAL_ORIGIN } from "./constants";

export type EmbedTheme = "auto" | "light" | "dark";
export type EmbedMode = "inline" | "popup" | "floating";
export type FloatingPosition = "bottom-right" | "bottom-left" | "top-right" | "top-left";

export interface Prefill {
	name?: string;
	email?: string;
	notes?: string;
}

export interface EmbedOptions {
	username: string;
	eventSlug?: string;
	theme?: EmbedTheme;
	brandColor?: string;
	hideDetails?: boolean;
	buttonText?: string;
	buttonColor?: string;
	position?: FloatingPosition;
	prefill?: Prefill;
}

function stripHash(color: string): string {
	return color.replace(/^#/, "");
}

export function embedIframeUrl(opts: EmbedOptions): string {
	const path = opts.eventSlug
		? `${GUDCAL_ORIGIN}/${encodeURIComponent(opts.username)}/${encodeURIComponent(opts.eventSlug)}`
		: `${GUDCAL_ORIGIN}/${encodeURIComponent(opts.username)}`;
	const params = new URLSearchParams();
	params.set("embed", "true");
	if (opts.theme && opts.theme !== "auto") params.set("theme", opts.theme);
	if (opts.brandColor) params.set("brandColor", stripHash(opts.brandColor));
	if (opts.hideDetails) params.set("hideDetails", "1");
	if (opts.prefill?.name) params.set("name", opts.prefill.name);
	if (opts.prefill?.email) params.set("email", opts.prefill.email);
	if (opts.prefill?.notes) params.set("notes", opts.prefill.notes);
	return `${path}?${params.toString()}`;
}

function jsString(value: string): string {
	return JSON.stringify(value);
}

function optionalLines(entries: Array<[string, string | undefined]>): string {
	return entries
		.filter(([, value]) => value !== undefined && value !== "")
		.map(([key, value]) => `    ${key}: ${value},`)
		.join("\n");
}

export function siteComponentSnippet(opts: EmbedOptions & { mode: EmbedMode }): string {
	const mode = opts.mode;
	const component =
		mode === "popup" ? "GudCalPopup" : mode === "floating" ? "GudCalFloating" : "GudCalInline";
	const extra: string[] = [];
	if (opts.theme && opts.theme !== "auto") extra.push(`theme="${opts.theme}"`);
	if (opts.brandColor) extra.push(`brandColor="${opts.brandColor}"`);
	if (opts.hideDetails && mode === "inline") extra.push("hideDetails={true}");
	if (opts.buttonText && mode !== "inline") extra.push(`buttonText="${opts.buttonText}"`);
	const attrs = [
		`username="${opts.username}"`,
		opts.eventSlug ? `eventSlug="${opts.eventSlug}"` : "",
		...extra,
	]
		.filter(Boolean)
		.join(" ");
	return `---
import ${component} from "@gudlab/gudcal-emdash-site/${component}";
---
<${component} ${attrs} />`;
}

export function inlineScriptSnippet(opts: EmbedOptions): string {
	const extra = optionalLines([
		["theme", opts.theme ? jsString(opts.theme) : undefined],
		["brandColor", opts.brandColor ? jsString(opts.brandColor) : undefined],
		["hideDetails", opts.hideDetails ? "true" : undefined],
	]);
	return `<div id="gudcal-inline"></div>
<script src="${GUDCAL_EMBED_SCRIPT}" async></script>
<script>
  GudCal.inline({
    username: ${jsString(opts.username)},
    eventSlug: ${jsString(opts.eventSlug ?? "")},
    target: "#gudcal-inline",
${extra}
  });
</script>`;
}

export function popupScriptSnippet(opts: EmbedOptions): string {
	const extra = optionalLines([
		["theme", opts.theme ? jsString(opts.theme) : undefined],
		["brandColor", opts.brandColor ? jsString(opts.brandColor) : undefined],
		["buttonText", opts.buttonText ? jsString(opts.buttonText) : undefined],
	]);
	return `<button data-gudcal-popup=${jsString(opts.username)} data-event=${jsString(opts.eventSlug ?? "")}>
  ${opts.buttonText ?? "Book a meeting"}
</button>
<script src="${GUDCAL_EMBED_SCRIPT}" async></script>
<script>
  GudCal.popup({
    username: ${jsString(opts.username)},
    eventSlug: ${jsString(opts.eventSlug ?? "")},
    trigger: "[data-gudcal-popup]",
${extra}
  });
</script>`;
}

export function floatingScriptSnippet(opts: EmbedOptions): string {
	const extra = optionalLines([
		["buttonText", opts.buttonText ? jsString(opts.buttonText) : undefined],
		[
			"buttonColor",
			opts.buttonColor || opts.brandColor
				? jsString(opts.buttonColor || opts.brandColor || "")
				: undefined,
		],
		["position", opts.position ? jsString(opts.position) : undefined],
		["theme", opts.theme ? jsString(opts.theme) : undefined],
	]);
	return `<script src="${GUDCAL_EMBED_SCRIPT}" async></script>
<script>
  GudCal.floatingButton({
    username: ${jsString(opts.username)},
    eventSlug: ${jsString(opts.eventSlug ?? "")},
${extra}
  });
</script>`;
}

export function attributeInlineSnippet(opts: EmbedOptions): string {
	const attrs = [
		`data-gudcal="${opts.username}"`,
		opts.eventSlug ? `data-event="${opts.eventSlug}"` : "",
		`data-theme="${opts.theme ?? "auto"}"`,
		opts.brandColor ? `data-brand-color="${opts.brandColor}"` : "",
		opts.hideDetails ? `data-hide-details="true"` : "",
	]
		.filter(Boolean)
		.join(" ");
	return `<div ${attrs}></div>
<script src="${GUDCAL_EMBED_SCRIPT}" async></script>`;
}
