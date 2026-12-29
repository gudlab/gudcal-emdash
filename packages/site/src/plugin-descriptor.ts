import type { PluginDescriptor, PortableTextBlockConfig } from "emdash";
import { BOOKING_BLOCK_TYPE } from "./block";

export const PLUGIN_ID = "gudcal-embed";
export const PLUGIN_VERSION = "0.1.0";
export const ENTRYPOINT = "@gudlab/gudcal-emdash-site";

export const bookingCalendarBlock: PortableTextBlockConfig = {
	type: BOOKING_BLOCK_TYPE,
	label: "Booking calendar",
	icon: "calendar",
	description: "Embed a GudCal booking calendar (inline or popup). No API key on the site.",
	fields: [
		{ type: "text_input", action_id: "username", label: "GudCal username", placeholder: "jane" },
		{
			type: "text_input",
			action_id: "eventSlug",
			label: "Event slug",
			placeholder: "intro-call",
		},
		{
			type: "select",
			action_id: "mode",
			label: "Mode",
			options: [
				{ label: "Inline calendar", value: "inline" },
				{ label: "Popup button", value: "popup" },
			],
			initial_value: "inline",
		},
		{
			type: "select",
			action_id: "theme",
			label: "Theme",
			options: [
				{ label: "Auto", value: "auto" },
				{ label: "Light", value: "light" },
				{ label: "Dark", value: "dark" },
			],
			initial_value: "auto",
		},
		{
			type: "text_input",
			action_id: "brandColor",
			label: "Brand color",
			placeholder: "#0069FF",
		},
		{
			type: "toggle",
			action_id: "hideDetails",
			label: "Hide event details (inline only)",
			initial_value: false,
		},
		{
			type: "text_input",
			action_id: "buttonText",
			label: "Button text (popup)",
			placeholder: "Book a meeting",
		},
	],
};

export const bookingCalendarBlocks: PortableTextBlockConfig[] = [bookingCalendarBlock];

/** Native plugin for astro.config: PT block + Astro renderers. No API key. */
export function gudcal(): PluginDescriptor {
	return {
		id: PLUGIN_ID,
		version: PLUGIN_VERSION,
		format: "native",
		entrypoint: ENTRYPOINT,
		componentsEntry: `${ENTRYPOINT}/astro`,
		portableTextBlocks: bookingCalendarBlocks,
	};
}
