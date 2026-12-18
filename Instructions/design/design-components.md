# Shared UI components

- Dashboard shell: `DesktopSidebar`, `MobileSidebar`, `TopBar`.
- Tables/cards: `DashboardPrimitives` including `DataTable`, `Card`, `SectionHeader`; reuse `CustomerPagination` and `RowActions` from `UsersSection`.
- Section search: `operations/SectionSearch.jsx`; give each independently filtered list its own state.
- Form controls: `ui/Fields.jsx`, `ui/Button.jsx`, `ui/ModalForm.jsx`, `ui/Modal.jsx`, existing profile/dealer wizard and photo components.
- Loading and feedback: `ui/Loading.jsx` for component-specific list/grid/spinner states; `ui/action-feedback.js` for Sonner loading, success and error; disable duplicate submissions.
- Notifications: `dashboard/ActivityNotifications.jsx` and the recipient-scoped activity-notifications API.
- Chart/metrics: reuse `OverviewSection`, `BalanceChart` and customer-detail metric styling as appropriate; marketer overview uses the established bar chart treatment.

Do not create replacement styles when a matching existing component is available. Maintain accessibility labels, keyboard interaction, empty states, and light/dark theme support.
