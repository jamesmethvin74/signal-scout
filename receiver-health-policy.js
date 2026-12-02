/* Single authoritative gate for receiver discovery, Zero selection and health
 * reporting. Only a fresh *successful* full SND + paired W/F probe qualifies.
 * A failed latest probe hides a receiver immediately without discarding the
 * historical trusted flag; a subsequent successful probe can restore it.
 */
export const RECEIVER_PROOF_MAX_AGE_MS = 24 * 60 * 60 * 1000;
export const RECEIVER_DISCOVERY_MAX_AGE_MS = 14 * 86400000;

export const VERIFIED_RECEIVER_SQL = `
  trusted=1
  AND snd_success=1
  AND wf_success=1
  AND consecutive_failures=0
  AND last_tested_at>=?
  AND last_success_at>=last_tested_at
  AND last_discovered_at>=?
`;

export function verifiedReceiverCutoffs(now = Date.now()) {
  return [now - RECEIVER_PROOF_MAX_AGE_MS, now - RECEIVER_DISCOVERY_MAX_AGE_MS];
}

export function isVerifiedReceiver(receiver, now = Date.now()) {
  if (!receiver) return false;
  const tested = Number(receiver.lastTestedAt ?? receiver.last_tested_at);
  const success = Number(receiver.lastSuccessAt ?? receiver.last_success_at);
  const discovered = Number(receiver.lastDiscoveredAt ?? receiver.last_discovered_at);
  return Number(receiver.trusted) === 1
    && Number(receiver.sndSuccess ?? receiver.snd_success) === 1
    && Number(receiver.wfSuccess ?? receiver.wf_success) === 1
    && Number(receiver.consecutiveFailures ?? receiver.consecutive_failures) === 0
    && Number.isFinite(tested) && tested >= now - RECEIVER_PROOF_MAX_AGE_MS
    && Number.isFinite(success) && success >= tested
    && Number.isFinite(discovered) && discovered >= now - RECEIVER_DISCOVERY_MAX_AGE_MS;
}
