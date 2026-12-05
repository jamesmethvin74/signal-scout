# FREQBEACON External Source Compliance Policy

Effective: 2026-09-30

FREQBEACON fails closed on external data and service permissions.

## Required gate

An external source may be used only when the repository records:

1. the first-party source URL or operator-approved endpoint;
2. the acquisition method;
3. the licence, public-domain designation, terms, or explicit permission that authorizes the intended use;
4. any attribution requirement;
5. the permitted refresh/access pattern;
6. the date the permission was reviewed.

Public reachability is not permission to scrape, copy, republish, or bypass controls. If authorization is unclear, the source stays disabled until it is cleared.

For interactive services, FREQBEACON must identify and behave as the type of client it actually is. A server/operator rejection is final; the app must not switch protocols, paths, identities, proxies, or cached directories to defeat that control.

## Current source register

| Source | Status | Permitted use / action |
| --- | --- | --- |
| KiwiSDR public receivers | ALLOWED WITH OPERATOR CONTROLS | FREQBEACON connects only as an external client. Kiwi's external-app channel limit must be enforced by the receiver. If the receiver rejects the session, FREQBEACON does not route around it. Kiwi documents non-Kiwi apps and exposes `ext_api` in `/status` for current external-app channel availability. |
| Known KiwiSDR `/status` endpoint | ALLOWED / MINIMIZE | Kiwi permits `/status`, but requested that FREQBEACON avoid unnecessary status traffic because most Kiwi-2 proxy traffic crosses KiwiSDR infrastructure. Prefer the cached public-list fields, including `ext_api`; query `/status` only when needed for an interactive/diagnostic purpose. |
| KiwiSDR public directory (`kiwisdr.com/public.list`) | ALLOWED | Written permission received from KiwiSDR operator John Seamons on 2026-10-03. Authorized acquisition: fetch only `http://kiwisdr.com/public.list/index.html.gz?freqbeacon.methvindigitalworks.com`, no more than once per hour, cache it within FREQBEACON, and serve users from that cache. The query-string identifier is ACL-whitelisted by KiwiSDR. Parse the embedded status comments; use `ext_api` to exclude receivers that do not permit non-Kiwi applications. |
| ReceiverBook receiver directory | DISABLED | Directory data reuse permission has not been established. No HTML scraping, embedded-array extraction, or stale ReceiverBook cache reuse. Re-enable only after documented permission/licence covers FREQBEACON's directory use. |
| WBCQ / WRMI / broadcaster schedule webpages | DISABLED | Public webpages are not treated as permission for automated schedule extraction and republication. Exact-program enrichment remains off until each source is individually cleared. |
| Draft global program catalog sources (PR #304) | BLOCKED | Do not merge or deploy source adapters until each external source has documented reuse permission and refresh terms. |
| ACMA Licensed Broadcasting Transmitter Data | ALLOWED / INACTIVE | Official downloadable dataset; Creative Commons Attribution 2.5 Australia. Production builds do not fetch it live; activate only from a pinned first-party snapshot with integrity metadata. |
| Ofcom broadcast transmitter technical parameters | ALLOWED | Official open-data publication under the UK Open Government Licence framework. Preserve attribution and snapshot provenance. |
| ISED Broadcasting Database | ALLOWED WITH ATTRIBUTION / INACTIVE | Official Government of Canada downloadable broadcasting data. Treat as Open Government Licence–Canada information and preserve attribution; production builds do not fetch it live. Activate only from a pinned first-party snapshot after checking source-specific exceptions. |
| INE Mexico City AM call-sign/frequency facts (2026) | MANUALLY CURATED FACTS ONLY | First-party official October 2026 INE radio register (https://ine.mx/wp-content/uploads/2026/10/Acuerdo_INE-ACRT-22-2026.pdf), consulted 2026-12-04 to confirm XEPH-AM at 590 kHz; Sabrosita station name cross-checked against published 2026 broadcaster listing. Single call-sign/frequency fact recorded manually with source attribution; no automated fetching, dataset mirroring, bulk republication, or use of copyrighted creative descriptions. Geographic coordinate is an explicitly approximate city centroid, not a licensed transmitter site. Future bulk import requires separate verified reuse permission. |\n| FCC broadcast engineering data | FIRST-PARTY ONLY | U.S. federal government data may be sourced from FCC public systems. The prior third-party GitHub mirror is disabled. Do not restore the AM catalog until a direct FCC acquisition path is implemented and documented. |
| HFCC schedules | DISABLED PENDING LICENCE CLEARANCE | HFCC labels the area Public Schedule Data but the site also carries an All Rights Reserved notice. Do not redistribute/ingest the schedule until an explicit reuse basis is documented. |
| EiBi schedules | ALLOWED WHEN PUBLISHER README VERIFIED | Publisher Eike Bierwirth at http://www.eibispace.de/dx/; current B26 source http://www.eibispace.de/dx/sked-b26.csv, season rolls automatically; first-party terms http://www.eibispace.de/dx/README.TXT. Reuse terms allow free download, use, copying, distribution and third-party software use. Reviewed 2026-11-09 via current publisher listing and README terms; runtime rechecks the original README before each refresh. Fetch once daily via Cloudflare server, retry failures no faster than three hours, store versioned D1 snapshots, limit 72-hour staleness, label source in the UI. No alternate hosts/mirrors if blocked. The publisher's frequency database also contains a *partial* selection of LW/MW transmissions; current-season LW/MW entries are permitted frequency-schedule candidates but must not be presented as a complete global AM registry, as confirmation of the receiver's audio, or as verified transmitter coordinates. These are scheduled candidates, not live reception evidence or exact-program claims. |
| Third-party merged HFCC/EiBi files | DISABLED | No third-party mirror or merged dataset is an acceptable substitute for a cleared first-party source. |
| Google/other convenience mirrors | NOT A SOURCE OF AUTHORITY | Do not use a mirror merely because it is easier to fetch. Use the authoritative source and its terms. |

## Engineering requirements

- Every new external adapter must add or update this register in the same pull request.
- A source marked DISABLED/BLOCKED must have a regression test preventing accidental runtime/build access.
- Attribution required by a source must be preserved in generated metadata and any user-visible attribution surface where required.
- Cached data does not outlive permission. If a source is disabled for compliance, its cached/derived runtime dataset must also be disabled.
- Never use a browser/native-client route to impersonate a first-party client when FREQBEACON is an external application.
- Never use credentials, tokens, alternate hosts, mirrors, or proxies to evade a source's access restriction.
- Re-review source terms before materially increasing request volume, adding commercial use, or changing from factual lookup to redistribution.

This file is an engineering compliance gate, not a substitute for legal advice when a source's terms are ambiguous.
