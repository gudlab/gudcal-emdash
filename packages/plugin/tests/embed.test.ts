import { describe, expect, it } from "vitest";
import { GUDCAL_EMBED_SCRIPT, GUDCAL_ORIGIN } from "../src/constants";
import {
	attributeInlineSnippet,
	embedIframeUrl,
	floatingScriptSnippet,
	inlineScriptSnippet,
	popupScriptSnippet,
	siteComponentSnippet,
} from "../src/embed";

describe("embedIframeUrl", () => {
	it("builds a www iframe URL with embed=true", () => {
		expect(
			embedIframeUrl({
				username: "jane",
				eventSlug: "intro-call",
				theme: "dark",
				brandColor: "#0069FF",
				hideDetails: true,
				prefill: { name: "Ada", email: "ada@example.com" },
			}),
		).toBe(
			`${GUDCAL_ORIGIN}/jane/intro-call?embed=true&theme=dark&brandColor=0069FF&hideDetails=1&name=Ada&email=ada%40example.com`,
		);
	});

	it("never uses the apex host", () => {
		const url = embedIframeUrl({ username: "jane", eventSlug: "intro-call" });
		expect(url.startsWith(`${GUDCAL_ORIGIN}/`)).toBe(true);
		expect(url).not.toContain("://gudcal.com/");
	});
});

describe("snippets", () => {
	const opts = { username: "jane", eventSlug: "intro-call", theme: "auto" as const };

	it("emits site-package component usage", () => {
		const snippet = siteComponentSnippet({ ...opts, mode: "inline" });
		expect(snippet).toContain("@gudlab/gudcal-emdash-site/GudCalInline");
		expect(snippet).toContain('username="jane"');
		expect(snippet).toContain('eventSlug="intro-call"');
	});

	it("emits embed.js inline, popup, and floating snippets on www", () => {
		expect(inlineScriptSnippet(opts)).toContain(GUDCAL_EMBED_SCRIPT);
		expect(inlineScriptSnippet(opts)).toContain("GudCal.inline");
		expect(floatingScriptSnippet(opts)).toContain("GudCal.floatingButton");
		expect(attributeInlineSnippet(opts)).toContain('data-gudcal="jane"');
		expect(attributeInlineSnippet(opts)).toContain('data-event="intro-call"');
		for (const snippet of [
			inlineScriptSnippet(opts),
			popupScriptSnippet(opts),
			floatingScriptSnippet(opts),
			attributeInlineSnippet(opts),
		]) {
			expect(snippet).toContain("www.gudcal.com");
			expect(snippet).not.toContain("://gudcal.com/embed.js");
		}
	});

	it("binds popup with data-gudcal-popup auto-init only (no GudCal.popup)", () => {
		const snippet = popupScriptSnippet(opts);
		expect(snippet).toContain("data-gudcal-popup=");
		expect(snippet).toContain('"jane"');
		expect(snippet).toContain("data-event=");
		expect(snippet).toContain(GUDCAL_EMBED_SCRIPT);
		expect(snippet).not.toContain("GudCal.popup");
		expect(snippet).not.toContain("trigger:");
	});
});
