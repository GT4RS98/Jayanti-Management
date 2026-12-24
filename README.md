# Jayanti Network Control Center

A Cloudflare Worker + static HTML dashboard for monitoring the Jayanti server and CCTV branch connectivity.

## Project structure

| Path | Responsibility |
| --- | --- |
| `index.html` | Dashboard markup, styles, theme switch, metric rendering, branch cards, charts, and API polling. |
| `worker.js` | API proxy, Cloudflare connectivity test, CCTV route redirects, and dashboard asset routing. |
| `wrangler.jsonc` | Worker entry point, static asset binding, preview configuration, and Cloudflare VPC bindings. |
| `docs/customer-management/README.md` | Separate design baseline for the future customer and service-management application. |
| `isometric-icons-3840x2160-25871.png` | Current dashboard wallpaper used by both themes. |

The dashboard is intentionally dependency-light: its frontend uses browser APIs and Canvas, with no frontend package build step. Metrics polling runs every second with a 5-second request timeout; overlapping requests are skipped, and storage values are marked STALE when an update fails or a volume metric is missing.

## Dashboard sections

The source is grouped with numbered section comments so that related code can be located quickly.

### HTML
1. Page header — connection state, server uptime, combined physical total storage, and theme switch.
2. Server overview — CPU, temperature, RAM, storage, power, network, and server state.
3. CCTV branch connectivity — status cards for the four branches.
4. Performance analytics — CPU, memory, temperature, and network history.\n5. Storage overview — System SSD, Data SSD, WD Blue, and Seagate volume usage with live/stale data state.

### CSS
1. Global theme tokens and browser defaults.
2. Base layout, typography, and wallpaper.
3. Header status and uptime indicators.
4. Dashboard sections and metric cards.
5. CCTV navigation button and interaction states.
6. Performance charts, legends, and footer.
7. Shared glass surfaces and dashboard typography.
8. Dark-theme panel consistency.
9. Light-theme palette, surfaces, and component states.
10. Theme switch control.\n11–15. Theme legibility, glass-surface consistency, storage-card hierarchy, and storage freshness indicators.

### JavaScript
1. API, refresh, chart-history, and DOM configuration.
2. Theme preference and accessible theme-switch behavior.
3. CCTV branch definitions and management routes.
4. Runtime state and shared DOM/number helpers.
5. Metric normalization helpers.
6. Server resource metric rendering.
7. CCTV branch data normalization and card rendering.
8. Canvas chart drawing and analytics rendering.
9. Server status and uptime presentation.
10. API polling, response validation, and startup.

## Request and route contract

| Path | Behavior |
| --- | --- |
| `/api/metrics` | GET-only metrics proxy to the private Jayanti NGINX service. |
| `/cf-test` | GET-only connectivity check to the NGINX test asset. |
| `/cctv/jatipadang/*` | Redirect to the Jati Padang DVR Worker. |
| `/cctv/antasari/*` | Redirect to the Antasari DVR Worker. |
| `/cctv/kalimalang/*` | Redirect to the Kalimalang DVR Worker. |
| `/cctv/tangerang/*` | Redirect to the Tangerang DVR Worker. |
| `/` | Fetch the dashboard from the private NGINX service. |
| Other asset paths | Handled by the Cloudflare static asset binding. |

The CCTV prefixes, destination hostnames, query-string preservation, and API response contract are operational interfaces. Change them only with matching tests and coordinated server/Cloudflare updates.

## Configuration and security

- Cloudflare VPC service and tunnel identifiers belong in Wrangler configuration; do not put credentials, private keys, customer records, or tokens in Git.
- Keep the metrics service private behind the configured VPC service.
- Keep API responses uncached and restrict the metrics endpoint to GET.
- Keep CCTV route redirects on HTTPS and preserve subpaths and query strings.
- Do not treat frontend visibility as authorization. Any future state-changing or customer-data feature needs backend authentication and authorization.

## Local validation

Before opening a pull request:

1. Review the complete diff and confirm the CCTV route and API contracts are unchanged unless explicitly intended.
2. Run `node --check worker.js`.
3. Extract the inline script from `index.html` and run `node --check` against the extracted JavaScript.
4. Validate the HTML structure and Wrangler configuration.
5. Test both themes, mobile layout, API success/failure states, all four CCTV routes, and reduced-motion/transparency preferences in a browser.

A successful static check does not replace browser, Cloudflare preview, VPC, or DVR connectivity tests.

## Deployment

Deploy only from an approved, reviewed change after the pull request is merged and the Cloudflare preview/runtime checks pass. Use the repository's configured Wrangler environment; do not deploy from an unreviewed working branch.

## Scope boundary

The customer and service-management design under `docs/customer-management/` is a separate future application. It is not implemented by this monitoring dashboard and must not be exposed through the current dashboard routes without its own backend, identity, authorization, and storage review.
