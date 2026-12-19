# Vinodrai workspace

## Run and review

Run `npm run dev` from this directory. Sign in at [the local app](http://127.0.0.1:5175/). The local dev server proxies the configured backend. Use isolated fixtures for destructive or write-path testing.

- Platform administrators land on Fleet overview. Customer admins and customer users land on Machines. The backend remains authoritative for access.
- Use Ctrl K or Command K to find a customer or machine. Arrow keys move through results. Enter opens the selected result.
- In development, the platform administrator’s account menu includes [Component library](http://127.0.0.1:5175/design-system). It uses sample controls inside the real application shell. The separate [concept comparison](http://127.0.0.1:5175/design.html) is a design reference. Neither is included in the production bundle.
- The existing CORVINA handoff describes simulated telemetry. Never infer equipment safety from a connection badge. Connection, run state, telemetry age and reported breakdowns are independent.

## Implementation map

| File | Responsibility |
| --- | --- |
| src/ui/Shell.jsx | Role-aware navigation, sidebar, account menu, topbar and mobile destinations |
| src/ui/Controls.jsx | Buttons, action menu, search, tabs, dialogs, tables and copy interaction |
| src/ui/Monitoring.jsx | Fleet summaries, machine list, readings, alert links and event investigation |
| src/ui/Resources.jsx | Contact details, machine manuals and troubleshooting |
| src/ui/format.js | Status, time and duration formatting |
| src/ui/studio.css | Shared theme and responsive layout rules layered on existing styles |
| src/Details.jsx | Machine navigation, report column definitions, charts and record inspection |
| src/main.jsx | Application state, routing, feature screens, forms and API orchestration |

## Data semantics

Fleet totals come from the overview endpoint. The machine directory and events load independently, so their timestamps can differ. Refresh re-reads the workspace. Sync now opens a separate machine operation. Visible monitoring lists and machine overview, events and breakdowns refresh at one-minute intervals when dialogs and navigation menus are closed.

The breakdown view requests BREAKDOWN events. All statuses includes resolved events. Active only uses the server filter. The per-machine active count is independent of the date filter. The downtime figure reflects server totals for the selected filters. Output charts show up to 24 recent readings on the current page. Energy charts use dated buckets grouped by meter type. They do not infer missing observations or convert units.

## Verification

Run `npm test`, `npm run build`, then `npm run test:mobile`. The browser suite uses local API fixtures and checks responsive overflow, role-specific navigation, keyboard dismissal, editing cancellation, search, access controls, event inspection, chart rendering and support search. It requires Chrome. Layout checks do not certify WCAG conformance or real-device usability.

For a human review, ask a service engineer to identify an affected machine, locate the latest fault, find the relevant guide and explain whether the readings are current. Ask an administrator to find an account and identify who can operate each machine. Confirm the preferred default page and terminology with both roles.
