/**
 * Subrequest budget.
 *
 * EmDash counts every `ctx.settings`, `ctx.kv`, `ctx.storage`, and
 * `ctx.http.fetch` call toward the sandbox bridge cap. EmDash 1.5+ allows
 * 30; this plugin stays at 10 so it still runs on earlier hosts.
 *
 * `metered(ctx)` wraps a context so tests and handlers can see how many
 * calls were used. Wrapping twice is a no-op.
 */

import type { PluginContext } from "emdash/plugin";

export const SANDBOX_SUBREQUEST_CAP = 10;
export const HEADROOM = 2;
export const SUBREQUEST_BUDGET = SANDBOX_SUBREQUEST_CAP - HEADROOM;

interface Meter {
	limit: number;
	used: number;
}

const meters = new WeakMap<object, Meter>();
const COUNTED = new Set<PropertyKey>(["settings", "kv", "http", "log"]);

function countCalls<T extends object>(target: T, meter: Meter): T {
	return new Proxy(target, {
		get(t, prop, receiver) {
			const value = Reflect.get(t, prop, receiver);
			if (typeof value !== "function") return value;
			return (...args: unknown[]) => {
				meter.used += 1;
				return (value as (...a: unknown[]) => unknown).apply(t, args);
			};
		},
	});
}

export function metered(ctx: PluginContext, limit = SUBREQUEST_BUDGET): PluginContext {
	if (meters.has(ctx)) return ctx;
	const meter: Meter = { limit, used: 0 };
	const cache = new Map<PropertyKey, unknown>();
	const proxy = new Proxy(ctx, {
		get(t, prop, receiver) {
			const value = Reflect.get(t, prop, receiver);
			if (!value || typeof value !== "object") return value;
			if (prop === "storage") {
				if (!cache.has(prop)) {
					cache.set(
						prop,
						new Proxy(value as object, {
							get(s, name, r) {
								const collection = Reflect.get(s, name, r);
								if (!collection || typeof collection !== "object") return collection;
								return countCalls(collection as object, meter);
							},
						}),
					);
				}
				return cache.get(prop);
			}
			if (!COUNTED.has(prop)) return value;
			if (!cache.has(prop)) cache.set(prop, countCalls(value as object, meter));
			return cache.get(prop);
		},
	});
	meters.set(ctx, meter);
	meters.set(proxy, meter);
	return proxy;
}

export function remaining(ctx: PluginContext): number {
	const meter = meters.get(ctx);
	return meter ? meter.limit - meter.used : SUBREQUEST_BUDGET;
}

export function used(ctx: PluginContext): number {
	return meters.get(ctx)?.used ?? 0;
}
