# Login Rules — FreqBeacon

**Status:** UNVERIFIED

**Review date:** 2026-12-05. **Evidence boundary:** repository-source review only; deployment, provider configuration and security acceptance UNVERIFIED.

**Governing policy:** [Security Control Center](https://github.com/jamesmethvin74/app-security-control-center) · [Evidence rules](https://github.com/jamesmethvin74/app-security-control-center/blob/main/docs/EVIDENCE_RULES.md).

## Required controls

- No product login is required merely because a release checklist mentions it; explicitly classify public anonymous access versus privileged identity.
- Use trusted identity issuers and secure ingress; do not trust browser-supplied identity headers or reveal privileged actions to anonymous callers.
- If sessions exist, document bounded lifetime, secure cookies/storage, expiry, logout, replay defense and role-based authorization.
- Restrict operator/CI/scheduler identities to minimum scope; confirm MFA/SSO and protected secret rotation where applicable.
- Test anonymous, wrong-role, expired-session and alternate-domain behavior, or record a justified N/A with direct evidence.

## Current identity architecture

No general end-user password login was evidenced in the inspected listening experience. Public receiver connections and operator/scheduler permissions still need a complete route/auth review before asserting account login is N/A.

## Roles and permissions — pending verification

- Anonymous listener: publicly documented lookup, Explore, ZERO and controlled SDR sessions
- Public external KiwiSDR server: authorized receiver/audio stream only
- Operator/scheduled probe worker: D1 health writes, deployments and protected configuration

## Open controls

- [ ] Exhaustive auth and role/route matrix documented; anonymous access probed.
- [ ] Login/session presence or N/A substantiated; wrong-role and bypass tests pass.
- [ ] Operator identity, secret life cycle, MFA/SSO and emergency access reviewed.

## Evidence and gaps

- [security-hardening.js](https://github.com/jamesmethvin74/signal-scout/blob/main/security-hardening.js)
- [tests/security-hardening.test.mjs](https://github.com/jamesmethvin74/signal-scout/blob/main/tests/security-hardening.test.mjs)
- [.assetsignore](https://github.com/jamesmethvin74/signal-scout/blob/main/.assetsignore)
- [wrangler.jsonc](https://github.com/jamesmethvin74/signal-scout/blob/main/wrangler.jsonc)
- [.github/workflows/security-preview-gate.yml](https://github.com/jamesmethvin74/signal-scout/blob/main/.github/workflows/security-preview-gate.yml)

Evidence must be independently checked for the exact release/deployment. Source files, previews and CI runs alone do not prove the production state.

Related milestone: [M04 — Identity, authorization and privileged access](https://github.com/jamesmethvin74/app-security-control-center/issues/4).
