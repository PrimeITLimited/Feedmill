# UI architecture

Next.js App Router loads role-gated sections through `src/app/[section]/page.jsx`. The existing dashboard shell handles admin, moderator, dealer and mill roles. `MarketerPortal` reuses the same sidebar, TopBar, table/card primitives and visual tokens. Server actions provide business logic and enforce the permission boundary. Route visibility is not authorization.

Use `DashboardPrimitives`, `UsersSection` pagination/action controls, `SectionSearch`, shared `ui` buttons/status/forms, and existing operations components. Prefer component-level state and transitions. Loading skeletons belong to data-bearing components only; navigation uses pending indications without replacing the entire page. Use Sonner feedback through `actionFeedback`, and disable mutation controls while pending.

Admin Marketers views use independent marketer-list/registration-review searches, customer-detail themed metric cards, assigned customers, recent orders and assignment history. Detail actions must have working handlers. Marketer overview reuses the dashboard bar treatment for posted revenue and existing theme. Avoid introducing lookalike controls or custom design variants.
