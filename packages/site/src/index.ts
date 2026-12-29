import { definePlugin } from "emdash";
import { PLUGIN_ID, PLUGIN_VERSION, bookingCalendarBlocks } from "./plugin-descriptor";

export { BOOKING_BLOCK_TYPE, bookingFields, type BookingCalendarNode } from "./block";
export { embedIframeUrl, GUDCAL_EMBED_SCRIPT, GUDCAL_ORIGIN } from "./embed";
export {
	PLUGIN_ID,
	PLUGIN_VERSION,
	bookingCalendarBlock,
	bookingCalendarBlocks,
	gudcal,
} from "./plugin-descriptor";

export function createPlugin() {
	return definePlugin({
		id: PLUGIN_ID,
		version: PLUGIN_VERSION,
		admin: { portableTextBlocks: bookingCalendarBlocks },
	});
}
