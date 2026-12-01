# Design: `pixel-pal`

- Pure TypeScript state machine (`ES2022` only) with zero React, Canvas, or DOM imports.
- Subscribers receive immutable `PixelPalSnapshot` updates on state changes.
- Sprite frames use compact ASCII pixel matrices (`8x8`) with a semantic color palette so any renderer (SVG/CSS/Canvas) can draw them crisply with `image-rendering: pixelated`.
