# Mein Zuhause

Mobile household handbook for the existing home and pool equipment.

## Deploy

Render serves `public/`. The configured build command is:

```sh
mkdir -p public && cp index.html public/index.html
```

The HTML source stays at the repository root. Every script, image, stylesheet,
manifest and icon required by the page lives in `public/` and is committed.
`public/index.html` is generated and must not be committed.

Never add private invoices, contact details, account passwords, authentication
tokens or test credentials to this repository. Product image provenance is in
`public/assets/products/assets-manifest.json`. The RC35 photo is a user-provided
device photo with embedded image metadata removed.

## Behaviour

- Device instructions and troubleshooting work without signing in.
- Product photos are served locally. No third-party image hotlinks are required.
- The optional service worker caches only the public static application files.
  Authentication endpoints and household data are never added to its cache.
- Household synchronization is opt-in. Authorization remains enforced by the
  server. The published frontend key is a Supabase publishable key.
- Frost risk, water temperature and the operating state of the pool are separate
  inputs. The cost calculator uses the current pump-runtime recommendation automatically
  by default. Manual mode is explicit and preserves a separate local scenario. Pump power is editable because the replacement pump may
  differ from the original unit.
- Nothing in this application sends mail, sends an invitation, controls a
  physical device or changes a device configuration.

## Equipment evidence

The private 2022 final invoice identifies a 7 × 3.5 m Desjoyaux pool, the PF.I 181
upgrade, P18 pump, Zodiac Z550iQ MD5, JD SEL Premium 60 with redox/pH regulation,
6/15 µm filter bags, two colour LEDs and the bubble cover. Actual water volume,
the installed replacement pump and the generation of the large HomePod must
not be inferred from product illustrations.

All operating instructions are provided in German within the app. No external handbook links. The Zodiac 2020 and 2025
manuals describe different LED patterns; the original series is identified in
the corresponding help text.

## Daily overview

The Today view reuses existing task keys and water measurements. Water assessment is a comparison with stored guidance, not a safety certification. Maintenance appointments are local and included in the existing backup; no appointment is invented and no messages are sent. Interactive product-image markers explain visible parts and open the internal guides.

## Updating the offline copy

When static files change, update the service worker cache version. The worker
installs all public assets before becoming available. Existing users are offered
an update button; cached application files stay consistent until it is selected.

## Validation

```sh
npm ci
npm test
npm run build
```

Tests cover saved pump hours, frost-state separation, power-cost calculations,
all handbook navigation and troubleshooting paths, local photo viewers,
step-by-step readers, the public-only offline cache, and isolated two-client
synchronization with races, offline changes, opt-out and logout. DOM tests use
Linkedom and do not claim physical iPhone or Safari rendering coverage.

## Smart home

Apple Home is the primary household smart-home interface; manufacturer apps are used for diagnostics, maintenance and device-specific functions. No direct controls, live status or permissions are provided by this handbook. Cameras are described in Apple Home only when actually connected and compatible.

## Navigation

A persistent compact grid of eight tiles (Today plus the seven household areas) sits above one changing content panel. No separate back navigation. Smart Home uses a compact internal selector for Apple Home, lighting, cameras and HomePod/Siri; deep links, search and assistant routes retain the correct selected group. The seasonal pool and utility selectors are retained.

## Anonymous online opening counts

A clearly disclosed, optional aggregate counter counts once per newly loaded visible online document on the production origin. No account data, identifiers, cookies, referrer, IP address or per-visit timestamps are stored in the statistics table. The user can disable it locally for future openings. The request has no body or credentials; only the separate Supabase edge endpoint can call the service-role-only increment function. No public read endpoint exists. The database table is household_stats.daily_opens (day, opens); operator-only daily aggregate access, Europe/Berlin day, capped at 1000 per day, older than 90 calendar days pruned on increment. Hosting/gateway technical logs are separate and may contain network metadata. Counts are approximate: reloads count, cached offline opens and resumed documents without reload do not; failed requests are not retried. Origin checks are not bot authentication. No retrospective counting or per-person attribution. The service worker never caches the count request.
