# Threat Map — FreqBeacon

**Status:** UNVERIFIED

**Review date:** 2026-12-05. **Evidence boundary:** repository-source review only; deployment, provider configuration and security acceptance UNVERIFIED.

**Governing policy:** [Security Control Center](https://github.com/jamesmethvin74/app-security-control-center) · [Evidence rules](https://github.com/jamesmethvin74/app-security-control-center/blob/main/docs/EVIDENCE_RULES.md).

## Threat modeling scope

Attackers may include anonymous API callers, malicious upstream providers, unauthorized operator identities, leaked-secret holders and build/deployment compromise. Trust boundaries include browser → Cloudflare ingress, Worker → upstream/WebSocket, Worker → storage, and CI/scheduled workers → privileged writes.

| ID | Impact priority | Plausible attack or failure | Source observation / proof still needed |
|---|---|---|---|
| FRQ-01 | HIGH | Static repo-root assets disclose Worker/debug source without middleware | `.assetsignore` policies exist; confirm emitted assets and deployed HEAD/GET denial |
| FRQ-02 | HIGH | Malicious/failed SDR endpoint reaches client or abuses WebSocket session | Verify receiver trust, healthy-only selection, WS limits and timeouts |
| FRQ-03 | HIGH | Forged client health reports or stale probe data pollute authoritative D1 health | Verify scheduler-only health authority and exclusion of unhealthy SDRs |
| FRQ-04 | HIGH | D1/scheduled probes/long WebSockets exhaust quotas or generate bills | Rate-limit bindings exist in `wrangler.jsonc`; runtime limits and cost evidence pending |
| FRQ-05 | MEDIUM | Unknown `/api` method bypasses security checks | Audit multi-layer Worker chain and negative route/method tests |

The priority above is an *impact hypothesis*, not evidence of a confirmed current exploit. All rows remain open for revalidation; verify against the exact deployed version. A HIGH/CRITICAL risk blocks release without remediation or a dated, signed, expiring exception.

## Open controls

- [ ] Validate all plausible attack paths with safe, low-volume negative testing.
- [ ] Identify accountable owner, affected runtime, mitigation and dated evidence for each risk.
- [ ] Reconcile historic security PRs and live mitigations without assuming they are deployed.

## Evidence and gaps

- [security-hardening.js](https://github.com/jamesmethvin74/signal-scout/blob/main/security-hardening.js)
- [tests/security-hardening.test.mjs](https://github.com/jamesmethvin74/signal-scout/blob/main/tests/security-hardening.test.mjs)
- [.assetsignore](https://github.com/jamesmethvin74/signal-scout/blob/main/.assetsignore)
- [wrangler.jsonc](https://github.com/jamesmethvin74/signal-scout/blob/main/wrangler.jsonc)
- [.github/workflows/security-preview-gate.yml](https://github.com/jamesmethvin74/signal-scout/blob/main/.github/workflows/security-preview-gate.yml)

Evidence must be independently checked for the exact release/deployment. Source files, previews and CI runs alone do not prove the production state.

Related milestones: [M01](https://github.com/jamesmethvin74/app-security-control-center/issues/1), [M11](https://github.com/jamesmethvin74/app-security-control-center/issues/11).
