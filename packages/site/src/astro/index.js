import BookingCalendar from "./BookingCalendar.astro";

export const blockComponents = {
	"gudcal-booking": BookingCalendar,
};

export { default as GudCalFloating } from "./GudCalFloating.astro";
export { default as GudCalInline } from "./GudCalInline.astro";
export { default as GudCalPopup } from "./GudCalPopup.astro";
