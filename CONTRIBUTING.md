# Contributing to Nook UI

For an installation bug, open an [issue](https://github.com/GrecuAlexandru/nookui/issues) with the item name, exact command, shadcn version and the smallest reproduction you can share. Include the framework, browser and expected behavior for interaction bugs. Remove credentials and private project details.

## How releases work

Maintainers develop and review components in a separate authoring repository. A validated export produces the [source folders](registry/), [GitHub registry](registry.json), [namespace payloads](r/) and [catalog](CATALOG.md) together. Changes to generated files need to land upstream to survive the next export. For source fixes, include a small patch or reproduction in an issue. Documentation improvements are welcome as pull requests.

## Check a checkout

Run this from the repository root with Node.js 22 or later. No package install is required.

```sh
node scripts/check.mjs
```

The check compares the two indexes, dependency references, installation targets and payload contents with the source tree. To exercise a real installation, follow the [quick start](README.md#install) in a separate app. This repository is a source registry, so there is no app to start at its root.
