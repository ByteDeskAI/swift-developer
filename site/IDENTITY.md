# Swift Developer identity

Status: approved by Ryan on 2026-12-14

A stepped blue S ends in a single orange square. The square represents a design token. In the poster it hovers over its slot, between the code that defines it and the tests that check it. The stacked windows suggest the layers of a Swift interface.

MCP App Developer inspired the geometric silhouette and compact wordmark. Plugin Forge and Modsmith use orange to show where a piece fits. Rulebook shows how one active detail can stand out among blue rails. The S is an original drawing. The compact mark uses Helms blue `#347CFF` and signal orange `#FF6B16`. At 16 px the orange square is three pixels wide with a one-pixel gap beside it.

## Artwork inventory

Site files are relative to `site/public/identity/`. The plugin icon path is relative to the repository root. SVG sizes are intrinsic CSS pixels.

| File | Pixels | Bytes | Use |
| --- | ---: | ---: | --- |
| icon.svg | 16 × 16 | 301 | Favicon |
| mark.svg | 72 × 72 | 303 | Header beside live text |
| logo.svg | 160 × 128 | 1,029 | Hero badge |
| lockup-dark.svg | 511 × 88 | 11,691 | Dark backgrounds |
| lockup-light.svg | 511 × 88 | 11,722 | Light backgrounds |
| swift-developer.webp | 1536 × 896 | 141,136 | Transparent hero poster |
| social.png | 1200 × 630 | 159,696 | Shared links |
| .claude-plugin/icon.png | 1024 × 1024 | 29,197 | Plugin listing |

## Production

The lockups use Space Grotesk at weight 600, outlined locally with HarfBuzz hb-view at 53 px. They need no installed fonts. The site keeps the product name as live text.

All three rasters were rendered locally from original SVG compositions with Node and Sharp 0.35.5.

- For the plugin PNG, the 72 px mark was scaled by 12 and inset 80 px on a solid midnight square.
- For the WebP, the S was drawn on three offset panels with an editor, a checklist and a floating orange token. Sharp encoded the transparent scene at quality 94 and alpha quality 100.
- For the social PNG, the same vector scene was scaled to 49% and placed beside the dark lockup and outlined copy on a navy grid. Sharp rendered the whole card directly at final size.
