# Nook UI public release

This checkout is the public GitHub registry for free Nook UI components. A separate private project owns authoring, previews and Pro code. Keep their histories separate. Never import an authoring checkout, credentials, internal examples or paid components into this repository.

- Read README.md and CONTRIBUTING.md first. Use CATALOG.md to locate an item and its dependencies.
- The release exporter owns registry/, registry.json, r/ and CATALOG.md. Report source changes upstream. Never patch generated JSON by hand.
- Keep documentation examples consistent with the installed target paths. Review the diff and run `node scripts/check.mjs` after refreshing a release.
