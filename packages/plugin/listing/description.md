GudCal is hosted booking. This plugin is a thin connector: it reads your GudCal account from the EmDash admin and never runs scheduling logic on the site.

After you add an API key (GudCal Dashboard > Settings > API Keys), the GudCal admin page shows the connected username, lists event types, and gives copyable snippets for the site package (`@gudlab/gudcal-emdash-site`) plus raw `embed.js` inline, popup, and floating-button embeds.

A half-width dashboard widget lists upcoming or recent bookings (read-only) and links to the GudCal dashboard. v1 only calls GET `/me`, `/event-types`, and `/bookings`. Webhooks and writes are out of scope.

The registry plugin cannot add HTML or scripts to public pages. Install `@gudlab/gudcal-emdash-site` on the Astro site to render a Booking calendar block and the `<GudCalInline>`, `<GudCalPopup>`, and `<GudCalFloating>` components.
