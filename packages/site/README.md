# `@gudlab/gudcal-emdash-site`

Native EmDash/Astro plugin that renders GudCal booking on the public site. No
API key. Hosted GudCal (`https://www.gudcal.com`) owns scheduling.

The EmDash registry plugin (`packages/plugin`) cannot return HTML or scripts
on public routes. Use this package for the Booking calendar Portable Text
block and the `<GudCalInline>`, `<GudCalPopup>`, and `<GudCalFloating>`
components.

## Install

From an EmDash site:

```sh
pnpm add @gudlab/gudcal-emdash-site
npx @gudlab/gudcal-emdash-site
npx @gudlab/gudcal-emdash-site --apply
```

The CLI edits `astro.config.mjs`. Dry-run (default) prints a unified diff.
`--apply` writes it. Running it twice is a no-op.

That adds:

```js
import { gudcal } from "@gudlab/gudcal-emdash-site";

emdash({
  plugins: [gudcal()],
});
```

Rebuild and deploy. In the editor, insert a **Booking calendar** block and
set username + event slug. Those values are public (they appear in embed
URLs) and do not need the GudCal API key.

## Components

```astro
---
import GudCalInline from "@gudlab/gudcal-emdash-site/GudCalInline";
import GudCalPopup from "@gudlab/gudcal-emdash-site/GudCalPopup";
import GudCalFloating from "@gudlab/gudcal-emdash-site/GudCalFloating";
---
<GudCalInline username="jane" eventSlug="intro-call" theme="auto" />
<GudCalPopup username="jane" eventSlug="intro-call" buttonText="Book a meeting" />
<GudCalFloating username="jane" eventSlug="intro-call" position="bottom-right" />
```

Each component loads `https://www.gudcal.com/embed.js` once per page.

## Docs

- Embeds: https://www.gudcal.com/docs/embedding
- API (admin plugin only): https://www.gudcal.com/docs/api
