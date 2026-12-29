# GudCal for EmDash (registry plugin)

Sandboxed EmDash plugin. It reads a GudCal account in the admin and never
runs booking logic on the site. Hosted GudCal (`https://www.gudcal.com`)
owns scheduling.

Site rendering is a separate npm package:
[`@gudlab/gudcal-emdash-site`](../site).

## What it does

- Settings: one secret API key (unscoped / full account access; v1 is GET-only)
- Admin page: connection check via `GET /me`, event-type picker from
  `GET /event-types`, copyable snippets
- Dashboard widget (half width): upcoming or recent bookings, plus a link
  to the GudCal dashboard

## Local install (without the registry)

From an EmDash site with a sandbox runner:

```sh
pnpm add file:../gudcal-emdash/packages/plugin
```

Then in `astro.config.mjs`:

```js
import gudcal from "@gudlab/gudcal-emdash-plugin";

emdash({
  sandboxed: [gudcal],
  sandboxRunner: "@emdash-cms/sandbox-workerd/sandbox", // or sandbox() on Cloudflare
});
```

Build the plugin first (`pnpm --filter @gudlab/gudcal-emdash-plugin build`).
Set `EMDASH_ENCRYPTION_KEY` on the site, paste a GudCal API key in plugin
settings, and open Plugins > GudCal.

## Development

```sh
pnpm --filter @gudlab/gudcal-emdash-plugin test
pnpm --filter @gudlab/gudcal-emdash-plugin typecheck
pnpm --filter @gudlab/gudcal-emdash-plugin build
pnpm --filter @gudlab/gudcal-emdash-plugin bundle
pnpm --filter @gudlab/gudcal-emdash-plugin size
```

See [PUBLISHING.md](./PUBLISHING.md) for registry publish (Tim).
