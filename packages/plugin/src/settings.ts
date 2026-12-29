import type { PluginContext } from "emdash/plugin";
import { API_KEY_SETTING } from "./constants";

export async function loadApiKey(ctx: PluginContext): Promise<string | null> {
	const entries = await ctx.settings.list();
	const found = entries.find((entry) => entry.key === API_KEY_SETTING);
	if (typeof found?.value === "string" && found.value.trim().length > 0) {
		return found.value.trim();
	}
	return null;
}
