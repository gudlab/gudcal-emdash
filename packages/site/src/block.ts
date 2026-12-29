import type { EmbedMode, EmbedTheme } from "./embed";

export const BOOKING_BLOCK_TYPE = "gudcal-booking";

export interface BookingCalendarFields {
	username?: string;
	eventSlug?: string;
	mode?: EmbedMode | string;
	theme?: EmbedTheme | string;
	brandColor?: string;
	hideDetails?: boolean;
	buttonText?: string;
}

export interface BookingCalendarNode extends BookingCalendarFields {
	_type?: string;
	_key?: string;
	value?: BookingCalendarFields;
}

/** Read PT block fields from `node` or `node.value` (both shapes exist in the wild). */
export function bookingFields(node: BookingCalendarNode | undefined | null): BookingCalendarFields {
	const nested = node?.value && typeof node.value === "object" ? node.value : {};
	return {
		username: node?.username ?? nested.username,
		eventSlug: node?.eventSlug ?? nested.eventSlug,
		mode: node?.mode ?? nested.mode ?? "inline",
		theme: node?.theme ?? nested.theme ?? "auto",
		brandColor: node?.brandColor ?? nested.brandColor,
		hideDetails: node?.hideDetails ?? nested.hideDetails,
		buttonText: node?.buttonText ?? nested.buttonText,
	};
}
