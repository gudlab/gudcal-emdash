# Publishing GudCal to the EmDash registry and npm

This repo ships two packages. Releases are immutable: every publish needs a
new version. Changing `capabilities`, `allowedHosts`, or `storage` needs a
version bump (minor for 0.x, major from 1.x) because installed sites
consented to the earlier contract.

Do not run `emdash-plugin login` or `emdash-plugin publish` from CI or from
an agent unless Tim asked for a release. The first registry publish also
needs `publisher` set in `packages/plugin/emdash-plugin.jsonc`.

Until then, `pnpm build` / `bundle` / `validate` inject
`did:web:unpublished.invalid` for the CLI (the schema requires `publisher`)
and restore the file afterwards. Do not publish a bundle from that placeholder.

## 1. Registry plugin (`packages/plugin`, slug `gudcal`)

The sandboxed plugin is `private` in `package.json`, so npm skips it. It
publishes through `@emdash-cms/plugin-cli`.

1. Set `publisher` in `emdash-plugin.jsonc` to the GudLab Atmosphere DID
   (preferred) or handle.
2. Replace the screenshot placeholders in `listing/screenshots/` with
   1920x1080 captures of the admin page and the dashboard widget.
3. From the repo root:

```sh
pnpm install
pnpm lint
pnpm typecheck
pnpm test
pnpm --filter @gudlab/gudcal-emdash-plugin validate
pnpm --filter @gudlab/gudcal-emdash-plugin bundle
pnpm --filter @gudlab/gudcal-emdash-plugin size
```

4. Sign in and publish (Tim, from a machine with a browser):

```sh
cd packages/plugin
pnpm exec emdash-plugin login
pnpm exec emdash-plugin whoami
pnpm exec emdash-plugin publish
pnpm exec emdash-plugin info <handle-or-did> gudcal --version 0.1.0 --watch
```

`publish` builds the bundle, uploads it to the publisher's PDS, and writes
the release record. There is no override if `whoami` does not match
`publisher`.

Later listing-copy edits use `emdash-plugin update-package` (dry run, then
`--yes`). They do not change an already-published release.

## 2. Site package (`packages/site`, `@gudlab/gudcal-emdash-site`)

This is the native EmDash/Astro plugin: the Booking calendar Portable Text
block and the `<GudCalInline>`, `<GudCalPopup>`, and `<GudCalFloating>`
components. Public pages cannot get HTML from the registry plugin, so this
package is required for site rendering.

```sh
cd packages/site
# bump version in package.json first
pnpm publish --access public
```

Do not publish until the package name is available on npm and the version
is bumped. `prepack` runs the build.

## Versioning

Keep `packages/plugin/package.json` and `packages/site/package.json`
versions in lockstep for v1 unless a change only touches one package.
Bump when:

- the trust contract changes (`capabilities`, `allowedHosts`, `storage`)
- admin routes or settings keys change in a way installed sites rely on
- the Portable Text block type or field `action_id`s change

A new registry version does not update sites until an operator installs it.
A new npm version does not update sites until they bump the dependency and
redeploy.
