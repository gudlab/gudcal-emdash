import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const astro = readFileSync(
	join(dirname(fileURLToPath(import.meta.url)), "../src/astro/GudCalPopup.astro"),
	"utf8",
);

describe("GudCalPopup bind", () => {
	it("uses GudCal.popup({ trigger }) and not data-gudcal-popup auto-init", () => {
		expect(astro).toContain("GudCal.popup");
		expect(astro).toContain("trigger:");
		expect(astro).not.toContain("data-gudcal-popup");
	});
});
