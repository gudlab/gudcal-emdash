import { describe, expect, it } from "vitest";
import { GUDCAL_EMBED_SCRIPT, GUDCAL_ORIGIN, embedIframeUrl } from "../src/embed";

describe("embedIframeUrl", () => {
	it("always uses https://www.gudcal.com and embed=true", () => {
		const url = embedIframeUrl({
			username: "jane",
			eventSlug: "intro-call",
			theme: "light",
			brandColor: "#0069FF",
			hideDetails: true,
			prefill: { name: "Ada", email: "ada@example.com", notes: "hello" },
		});
		expect(url).toBe(
			`${GUDCAL_ORIGIN}/jane/intro-call?embed=true&theme=light&brandColor=0069FF&hideDetails=1&name=Ada&email=ada%40example.com&notes=hello`,
		);
		expect(url).not.toContain("://gudcal.com/");
		expect(GUDCAL_EMBED_SCRIPT).toBe("https://www.gudcal.com/embed.js");
	});

	it("omits auto theme and allows a username-only URL", () => {
		expect(embedIframeUrl({ username: "jane", theme: "auto" })).toBe(
			`${GUDCAL_ORIGIN}/jane?embed=true`,
		);
	});
});
