# Examples

These examples assume your components alias is `@/components`. Both examples run in the browser.

## Control a theme with Switch

```sh
npx shadcn@latest add GrecuAlexandru/nookui/switch
```

```tsx
"use client";

import { useState } from "react";
import { Switch } from "@/components/nookui/primitives/switch/switch";

export function ThemePreview() {
  const [dark, setDark] = useState(false);

  return (
    <section
      data-nook-theme={dark ? "dark" : "light"}
      style={{
        padding: 24,
        color: "var(--nook-text)",
        background: "var(--nook-canvas)",
      }}
    >
      <Switch
        label="Dark mode"
        checked={dark}
        onChange={(event) => setDark(event.currentTarget.checked)}
      />
    </section>
  );
}
```

Move the theme attribute to the page root to apply it throughout your app. Keep the label visible so users can tell what the switch changes.

## Copy a value

```sh
npx shadcn@latest add GrecuAlexandru/nookui/copy-button
```

```tsx
"use client";

import { CopyButton } from "@/components/nookui/components/copy-button/copy-button";

export function CopyInvite({ url }: { url: string }) {
  return <CopyButton label="Copy invite" copiedLabel="Copied" value={url} />;
}
```

Use HTTPS or localhost for the browser clipboard API. The component shows success or a retry label. Supply `onCopyError` if the host should also handle failures.

[Browse the catalog](CATALOG.md)
