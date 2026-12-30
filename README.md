# Nook UI

React components you install as source and edit in your app. Nook UI uses TypeScript, CSS Modules, shared theme tokens and motion presets. Each component declares its own dependencies.

[Browse all 153 items](CATALOG.md) · [Examples](EXAMPLES.md) · [Contributing](CONTRIBUTING.md) · [MIT license](LICENSE)

## Install

Start in a React 19 project with TypeScript, CSS Modules, Git and a shadcn [components.json](https://ui.shadcn.com/docs/components-json). If you need to set up shadcn, follow the [guide for your framework](https://ui.shadcn.com/docs/installation).

```sh
npx shadcn@latest add GrecuAlexandru/nookui/button
```

The CLI reads the [GitHub registry](registry.json), installs dependencies and copies the files into `nookui/` under your components alias. To preview changes first, append `--dry-run`.

```tsx
import { Button } from "@/components/nookui/primitives/button/button";

export function SaveChanges() {
  return <Button type="submit">Save changes</Button>;
}
```

Use your own alias if it differs from `@/components`. Each item imports its styles. Set `data-nook-theme="dark"` on a wrapper to try dark mode. See the [examples](EXAMPLES.md) for a controlled switch and a copy button.

## Explore the source

| Layer | What you will find |
| --- | --- |
| [Primitives](registry/primitives/) | [Button](registry/primitives/button/), [Calendar](registry/primitives/calendar/), [Dialog](registry/primitives/dialog/) and other building blocks |
| [Components](registry/components/) | [Copy Button](registry/components/copy-button/), [Date Picker](registry/components/date-picker/), [Data Grid](registry/components/data-grid/) and more |
| [Blocks](registry/blocks/) | [Code Block](registry/blocks/code-block/) and [JSON Viewer](registry/blocks/json-viewer/) |
| [Foundation](registry/foundation/) | Shared [theme tokens](registry/foundation/tokens.css), [motion](registry/foundation/motion.ts), icons and helpers |

The [catalog](CATALOG.md) links each item to its folder and manifest. Substitute its install name for `button` in the command above. You can also search from the terminal.

```sh
npx shadcn@latest search GrecuAlexandru/nookui -q date
```

## Use short names

For the `@nookui` commands, merge this entry into your existing `components.json`. Keep your other registries and aliases.

```json
{
  "registries": {
    "@nookui": "https://raw.githubusercontent.com/GrecuAlexandru/nookui/main/r/{name}.json"
  }
}
```

```sh
npx shadcn@latest add @nookui/calendar
```

## Copy by hand

1. Open the item's manifest in [r/](r/). Follow each `registryDependencies` entry recursively, including `foundation`.
2. Copy the corresponding folders from [registry/](registry/) into your components directory under `nookui/`. Keep the folder structure so relative imports resolve.
3. Install the npm packages in each manifest’s `dependencies`. For example, Button needs [its folder](registry/primitives/button/), [foundation](registry/foundation/) and the foundation packages `@hugeicons/core-free-icons` and `@hugeicons/react`.
4. Keep the [license notice](LICENSE) with your copy. Review local edits before updating an installed item.

## About this repository

This repository contains the free release. It works without a Nook account, API key or running Nook server. Pro source is excluded. See [Contributing](CONTRIBUTING.md) for how to report issues or check an export.
