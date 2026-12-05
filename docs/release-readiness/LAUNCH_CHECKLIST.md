# Launch Checklist — FreqBeacon

**Status:** NOT APPROVED

**Review date:** 2026-12-05. **Evidence boundary:** repository-source review only; deployment, provider configuration and security acceptance UNVERIFIED.

**Governing policy:** [Security Control Center](https://github.com/jamesmethvin74/app-security-control-center) · [Evidence rules](https://github.com/jamesmethvin74/app-security-control-center/blob/main/docs/EVIDENCE_RULES.md).

## Release-blocking checklist

- [ ] All five documents reviewed, evidence-linked, and four control documents independently VERIFIED.
- [ ] App-specific 12 milestone results, exceptions and deployed verification reconciled in central Security Control Center.
- [ ] No untreated HIGH/CRITICAL finding; signed risk acceptance has owner, expiry and compensation where applicable.
- [ ] Public API/routes/methods, identity, secrets, static assets, previews and alternate hostnames tested safely.
- [ ] Privacy, source licenses, retention, deletion and third-party sharing reviewed.
- [ ] Cost exposure, provider quotas, scheduled jobs, monitoring/alerts and recovery tested.
- [ ] Functional unit/integration, mobile/browser, accessibility, correctness and regression evidence linked.
- [ ] Exact release SHA, preview/production environment, rollback procedure, backup recovery and incident contact verified.
- [ ] Signed release review, exact deployed SHA and five categories of evidence recorded in `APPROVAL.json`.
- [ ] Manual `launch` gate passes; required branch check and actual Cloudflare/Git deploy restrictions independently verified.

## Approval record

**Approver:** UNASSIGNED. **Decision:** NOT APPROVED. **Production commit:** UNVERIFIED.

The machine gate deliberately rejects a launch while `APPROVAL.json` is false, status is unapproved or evidence is absent. It checks recorded sign-off, **not** whether GitHub branch protections or Cloudflare deployment constraints are enabled.

## Open controls

- [ ] Record complete review and independent sign-off; do not launch based on structure check alone.

## Evidence and gaps

- [security-hardening.js](https://github.com/jamesmethvin74/signal-scout/blob/main/security-hardening.js)
- [tests/security-hardening.test.mjs](https://github.com/jamesmethvin74/signal-scout/blob/main/tests/security-hardening.test.mjs)
- [.assetsignore](https://github.com/jamesmethvin74/signal-scout/blob/main/.assetsignore)
- [wrangler.jsonc](https://github.com/jamesmethvin74/signal-scout/blob/main/wrangler.jsonc)
- [.github/workflows/security-preview-gate.yml](https://github.com/jamesmethvin74/signal-scout/blob/main/.github/workflows/security-preview-gate.yml)

Evidence must be independently checked for the exact release/deployment. Source files, previews and CI runs alone do not prove the production state.

Related milestone: [M12 — Final readiness](https://github.com/jamesmethvin74/app-security-control-center/issues/12).
