# Design system

The existing FeedMill UI is the design source of truth: `src/app/globals.css`, `tailwind.config.js`, existing dashboard and shared primitives. Preserve the dark green navigation, bright green primary accents, neutral canvas/surface tones, typography, dark mode and responsive layout. Use the established tokens instead of introducing new colors or redesigning pages.

Reuse the established button, table, pagination, modal, badge, chart and search components. Match familiar spacing, borders and rounded corners from adjacent sections. Do not expand centered section searches across the whole content width; keep the existing compact `SectionSearch` behavior (title-based maximum 360px). Keep narrow screens usable with wrapping and table scroll. Avoid decorative layout or text.
