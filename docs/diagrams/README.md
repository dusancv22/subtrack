# Diagrams

`architecture.html` is the source of the "How it works" diagram in the main README. It is a self-contained HTML file (HTML, CSS and inline SVG) with a light and a dark color scheme.

To update the images after editing it, run this from the repository root:

```bash
node docs/diagrams/render.mjs
```

This writes `docs/images/architecture-light.png` and `docs/images/architecture-dark.png` (800 CSS px wide, rendered at 2x with Playwright Chromium). If Chromium is not installed yet, run `npx playwright install chromium` first.

## Credits

Icons from [Lucide](https://lucide.dev), used under the ISC License. Copyright (c) for portions of Lucide are held by Cole Bemis 2013-2022 as part of Feather (MIT). All other copyright (c) for Lucide are held by Lucide Contributors 2022.
