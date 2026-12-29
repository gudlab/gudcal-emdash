Screenshot placeholders for the registry listing (1920x1080, under 1 MiB, PNG/JPEG/WebP).

Replace these files before the first `emdash-plugin publish`:

- `01-admin.png` - GudCal admin page: connected username, event-type picker, snippets.
- `02-widget.png` - dashboard widget: upcoming/recent bookings table.

Do not move them to a top-level `screenshots/` folder. `emdash-plugin bundle` copies that folder into the plugin tarball, where the 128 KB per-file cap applies.
