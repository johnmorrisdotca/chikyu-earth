---
title: In React, Vue, Svelte and Angular
section: how-to
order: 4
description: Use the globe in React, Vue, Svelte and Angular, with the import that keeps a server render working.
---

`<chikyu-earth>` is a web component, so every framework can use it. Three rules apply to all of them:

1. **Import the element on the client only.** The element extends the browser's `HTMLElement`, so importing it on a server fails. Each example below imports it where only the browser runs it: `useEffect`, `onMounted`, `onMount` or, in Angular, `ngOnInit` behind a `typeof window` check. In a client-only app, a top-level `import "@johnmorrisdotca/chikyu-earth/element"` is fine.
2. **Use `look`, not `style`.** `look="thick"` picks the outlines. Frameworks read the older `style` attribute as CSS, which breaks: React rejects a string for `style`.
3. **Do not name your Vue component `ChikyuEarth`.** A single-file component refers to itself by its file name, so `<chikyu-earth>` inside `ChikyuEarth.vue` loads the component instead of the element and recurses forever. The example is called `EarthGlobe.vue`.

## React

```tsx
import { useEffect, useRef } from "react";

export function ChikyuEarth({ center = "139.7,35.7", look = "thick" }: { center?: string; look?: "line" | "thick" }) {
  const host = useRef<HTMLDivElement>(null);
  useEffect(() => {
    // The element needs a browser, so it is imported here, never at the top of the file: a server render never reaches an effect.
    void import("@johnmorrisdotca/chikyu-earth/element");
  }, []);
  return (
    <div ref={host}>
      <chikyu-earth center={center} look={look} graticule />
    </div>
  );
}
```

With TypeScript, tell React that the tag exists (in a file such as `chikyu-earth.d.ts`):

```ts no-run
import type { DetailedHTMLProps, HTMLAttributes } from "react";

declare module "react" {
  namespace JSX {
    interface IntrinsicElements {
      "chikyu-earth": DetailedHTMLProps<HTMLAttributes<HTMLElement>, HTMLElement> & { center?: string; size?: number | string; look?: string; graticule?: boolean };
    }
  }
}
```

The component renders to a string on a server (`renderToString`), as the package's tests check: the tag is in the output, and the globe is drawn in the browser.

## Vue

```vue
<script setup lang="ts">
import { onMounted } from "vue";

withDefaults(defineProps<{ center?: string; look?: "line" | "thick" }>(), { center: "139.7,35.7", look: "thick" });

// The element needs a browser: import it once the component is on the page, never while a server renders it.
onMounted(() => {
  void import("@johnmorrisdotca/chikyu-earth/element");
});
</script>

<template>
  <chikyu-earth :center="center" :look="look" graticule></chikyu-earth>
</template>
```

Tell Vue's compiler that the tag is a custom element, in `main.ts`:

```ts no-check
import { createApp } from "vue";
import EarthGlobe from "./EarthGlobe.vue";

const app = createApp(EarthGlobe);
app.config.compilerOptions.isCustomElement = (tag) => tag === "chikyu-earth";
app.mount("#app");
```

With Vite, the same option goes in `vue({ template: { compilerOptions: { isCustomElement: (tag) => tag === "chikyu-earth" } } })`.

## Svelte

```svelte
<script lang="ts">
  import { onMount } from "svelte";

  let { center = "139.7,35.7", look = "thick" }: { center?: string; look?: "line" | "thick" } = $props();

  // The element needs a browser: onMount never runs on the server.
  onMount(() => {
    void import("@johnmorrisdotca/chikyu-earth/element");
  });
</script>

<chikyu-earth {center} {look} graticule></chikyu-earth>
```

## Angular

Use a standalone component with `CUSTOM_ELEMENTS_SCHEMA` so that the template accepts an unknown tag. Bind the attribute with `[attr.look]`, because the element reads attributes:

```ts no-run
import { Component, CUSTOM_ELEMENTS_SCHEMA, Input, type OnInit } from "@angular/core";

@Component({
  selector: "app-chikyu-earth",
  standalone: true,
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  template: `<chikyu-earth [attr.center]="center" [attr.look]="look" graticule></chikyu-earth>`,
})
export class ChikyuEarthComponent implements OnInit {
  @Input() center = "139.7,35.7";
  @Input() look: "line" | "thick" = "thick";

  ngOnInit(): void {
    // The element needs a browser: ngOnInit also runs when a server renders, so the import waits for one.
    if (typeof window !== "undefined") void import("@johnmorrisdotca/chikyu-earth/element");
  }
}
```

## Next.js, Nuxt, SvelteKit

These render on a server first, so everything above applies: import the element in a client-only hook, never at the top of a file that a server loads. In Next.js's App Router the component file starts with `"use client"`. To draw the globe on the server too, call `globe()` and put its string in the page. See [TypeScript and Node](typescript-and-node.md).

## Turning, zooming and markers

The shared view controls and the markers use plain DOM. Get the element with a ref (`useRef`, `ref`, `bind:this`, `@ViewChild`) and call `setView(...)` or `attachMarkers(element)` from the same hook, after the import has resolved. Call a marker set's `detach()` when the component is removed.
