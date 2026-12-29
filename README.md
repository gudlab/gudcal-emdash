# GudCal for EmDash

Thin connectors so an [EmDash](https://emdashcms.com) site can use
[GudCal](https://www.gudcal.com) booking. Scheduling stays on hosted GudCal.
This repo ships two packages:

| Package | Role |
| --- | --- |
| `packages/plugin` (`gudcal` registry slug) | Sandboxed admin plugin: API key, connection check, embed snippets, bookings widget |
| `packages/site` (`@gudlab/gudcal-emdash-site`) | Native Astro plugin: Booking calendar block and embed components |

v1 is read-only. The registry plugin calls `GET /me`, `/event-types`, and
`/bookings` on `https://www.gudcal.com/api/v1`. It never writes, never
registers webhooks, and never puts HTML or scripts on public pages.

## Screenshots

Replace these placeholders with 1920x1080 captures before the first registry
publish. See `packages/plugin/listing/screenshots/`.

![GudCal admin page](packages/plugin/listing/screenshots/01-admin.png)

![GudCal bookings widget](packages/plugin/listing/screenshots/02-widget.png)

## Site package (public embeds)

No API key. Username and event slug are public.

```sh
pnpm add @gudlab/gudcal-emdash-site
npx @gudlab/gudcal-emdash-site          # prints a diff
npx @gudlab/gudcal-emdash-site --apply  # writes astro.config.mjs
```

Then rebuild and deploy. Insert a **Booking calendar** block, or:

```astro
---
import GudCalInline from "@gudlab/gudcal-emdash-site/GudCalInline";
---
<GudCalInline username="jane" eventSlug="intro-call" />
```

## Registry plugin (admin)

Install from the EmDash plugin registry once it is published, or load the
local bundle (see `packages/plugin/README.md`). The site needs:

1. A sandbox runner (`sandboxRunner` in `emdash()`).
2. `EMDASH_ENCRYPTION_KEY` so the API key is stored encrypted.
3. Network consent for `www.gudcal.com`.

Paste a key from **GudCal Dashboard > Settings > API Keys**. Keys are
unscoped (full account access). v1 of this plugin only reads. The key is
stored as a secret and is never shown again.

Open **Plugins > GudCal** to confirm the username and copy snippets. The
dashboard widget lists upcoming or recent bookings and links to
https://www.gudcal.com/dashboard.

## Local development

```sh
pnpm install
pnpm lint
pnpm typecheck
pnpm test
pnpm build
pnpm bundle
```

`pnpm bundle` runs `emdash-plugin bundle` and checks the 256 KB / 128 KB /
20-file registry caps.

Against a real EmDash site, build the plugin first
(`pnpm --filter @gudlab/gudcal-emdash-plugin build`), then in `astro.config.mjs`:

```js
import gudcal from "@gudlab/gudcal-emdash-plugin";
import { gudcal as gudcalSite } from "@gudlab/gudcal-emdash-site";

emdash({
  plugins: [gudcalSite()],
  sandboxed: [gudcal],
  sandboxRunner: "@emdash-cms/sandbox-workerd/sandbox", // or sandbox() on Cloudflare
});
```

Install the plugin with `pnpm add file:../gudcal-emdash/packages/plugin` (or
point `sandboxed` at this package after `pnpm build`). Add the site package
with `pnpm add @gudlab/gudcal-emdash-site` (or `npx @gudlab/gudcal-emdash-site --apply`).
Use a GudCal test key. Calls go to `https://www.gudcal.com` only (the apex
host 307s and would drop `Authorization`).

## Out of scope (v1)

- Webhooks: GudCal documents them (Dashboard > Settings), but v1 does not
  subscribe. The plugin polls `GET /bookings` instead.
- Creating or updating bookings, event types, or keys
- A Portable Text block inside the registry plugin (`portableTextBlocks` is
  stripped from sandboxed manifests; `page:fragments` is native-only)

## Publishing

See [packages/plugin/PUBLISHING.md](packages/plugin/PUBLISHING.md). Do not
run `emdash-plugin login` or `publish` from CI. Leave `publisher` unset until
Tim publishes.

## License

[MIT](LICENSE) © GudLab Projects
