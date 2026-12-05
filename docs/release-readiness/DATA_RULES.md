# Data Rules — FreqBeacon

**Status:** UNVERIFIED

**Review date:** 2026-12-05. **Evidence boundary:** repository-source review only; deployment, provider configuration and security acceptance UNVERIFIED.

**Governing policy:** [Security Control Center](https://github.com/jamesmethvin74/app-security-control-center) · [Evidence rules](https://github.com/jamesmethvin74/app-security-control-center/blob/main/docs/EVIDENCE_RULES.md).

## Required controls

- Inventory every category collected and the purpose, source, destination, recipient, sensitivity and disclosure/consent requirement.
- Minimize location, identifiers, telemetry and retention; distinguish browser-only values from API requests, D1/R2, logs, cache and backups.
- Document storage encryption/access, provenance, external data licenses, retention and verifiable deletion; never assume a cache TTL equals all-data deletion.
- Review privacy notices, incident handling and correction/erasure procedures; audit third-party flows and production logging.

## Preliminary data flows

- Browser location → receiver ranking and radio lookup; coordinate retention and transmission unverified
- Selected frequency, receiver and listen session → cookie/client state/API; exact retention unknown
- Cloudflare D1 RECEIVER_HEALTH_DB → health results; trusted writes and deletion policy require proof
- External KiwiSDR WebSockets → receiver host sees connection metadata; outbound-data disclosure pending
- Broadcaster/schedule catalogs → upstream provenance, attribution and data rights review pending

## Open controls

- [ ] Map data categories to exact code paths and deployed logs/third parties.
- [ ] Verify actual retention, encryption/access and backup/deletion procedures.
- [ ] Review location permissions, privacy notice, licensing and data subject requests.

## Evidence and gaps

- [security-hardening.js](https://github.com/jamesmethvin74/signal-scout/blob/main/security-hardening.js)
- [tests/security-hardening.test.mjs](https://github.com/jamesmethvin74/signal-scout/blob/main/tests/security-hardening.test.mjs)
- [.assetsignore](https://github.com/jamesmethvin74/signal-scout/blob/main/.assetsignore)
- [wrangler.jsonc](https://github.com/jamesmethvin74/signal-scout/blob/main/wrangler.jsonc)
- [.github/workflows/security-preview-gate.yml](https://github.com/jamesmethvin74/signal-scout/blob/main/.github/workflows/security-preview-gate.yml)

Evidence must be independently checked for the exact release/deployment. Source files, previews and CI runs alone do not prove the production state.

Related milestone: [M06 — Data and lifecycle controls](https://github.com/jamesmethvin74/app-security-control-center/issues/6).
