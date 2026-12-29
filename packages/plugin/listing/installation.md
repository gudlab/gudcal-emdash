1. Confirm the EmDash site has a sandbox runner (`sandboxRunner` in `emdash()`). On Cloudflare this needs the Workers Paid plan and a `LOADER` Worker Loader binding.
2. Set `EMDASH_ENCRYPTION_KEY` on the site so the GudCal API key is stored encrypted.
3. Install GudCal from the EmDash plugin registry and approve network access to `www.gudcal.com`.
4. Open plugin settings and paste a GudCal API key from GudCal Dashboard > Settings > API Keys. The key is unscoped (full account access); v1 of this plugin only reads.
5. Open Plugins > GudCal to confirm the connected username and copy embed snippets.
6. To show a calendar on the public site, install the site package once:

```
pnpm add @gudlab/gudcal-emdash-site
npx @gudlab/gudcal-emdash-site
npx @gudlab/gudcal-emdash-site --apply
```

Then rebuild and deploy the site. Insert the Booking calendar block in the editor, or import `<GudCalInline>` in an Astro template.
