/**
 * GudCal sandboxed plugin. Admin pages and the dashboard widget talk to
 * hosted GudCal over ctx.http.fetch (www.gudcal.com only). Site rendering
 * lives in @gudlab/gudcal-emdash-site; this bundle never returns HTML/JS
 * to public routes.
 */

import type { SandboxedPlugin } from "emdash/plugin";
import { handleAdmin } from "./admin";

const plugin: SandboxedPlugin = {
	routes: {
		admin: {
			permission: "plugins:manage",
			handler: async (routeCtx, ctx) => handleAdmin(ctx, routeCtx.input),
		},
	},
};

export default plugin;
