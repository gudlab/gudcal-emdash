import { describe, expect, it } from "vitest";
import { BOOKING_BLOCK_TYPE, bookingFields } from "../src/block";
import { bookingCalendarBlock, gudcal } from "../src/plugin-descriptor";

describe("bookingFields", () => {
	it("reads top-level fields and node.value (ProductEmbedBlock shape)", () => {
		expect(
			bookingFields({
				_type: BOOKING_BLOCK_TYPE,
				username: "jane",
				eventSlug: "intro-call",
				mode: "popup",
			}),
		).toMatchObject({ username: "jane", eventSlug: "intro-call", mode: "popup" });

		expect(
			bookingFields({
				_type: BOOKING_BLOCK_TYPE,
				value: {
					username: "tim",
					eventSlug: "office-hours",
					theme: "dark",
					hideDetails: true,
					buttonText: "Book",
				},
			}),
		).toMatchObject({
			username: "tim",
			eventSlug: "office-hours",
			theme: "dark",
			hideDetails: true,
			buttonText: "Book",
			mode: "inline",
		});
	});
});

describe("gudcal native plugin", () => {
	it("declares the Booking calendar PT block and astro componentsEntry", () => {
		const descriptor = gudcal();
		expect(descriptor.id).toBe("gudcal-embed");
		expect(descriptor.format).toBe("native");
		expect(descriptor.componentsEntry).toBe("@gudlab/gudcal-emdash-site/astro");
		expect(descriptor.portableTextBlocks?.[0]?.type).toBe("gudcal-booking");
		expect(descriptor.portableTextBlocks?.[0]?.label).toBe("Booking calendar");
		expect(bookingCalendarBlock.fields?.map((f) => f.action_id)).toEqual([
			"username",
			"eventSlug",
			"mode",
			"theme",
			"brandColor",
			"hideDetails",
			"buttonText",
		]);
	});
});
