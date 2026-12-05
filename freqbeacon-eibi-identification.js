(() => {
  'use strict';
  // EiBi is a server-cached schedule candidate source, NOT receiver RF proof.
  // Never fetch EiBi directly from the listener's browser.
  const engine = window.FREQBEACON_IDENTIFICATION_ENGINE;
  if (!engine || typeof engine.identifyAsync !== 'function') return;
  const originalAsync = engine.identifyAsync.bind(engine);

  function station(row, season) {
    const utility = row.type === 'service';
    const name = String(row.name || '').trim();
    const frequencyKHz = Number(row.frequencyKHz);
    const band = frequencyKHz < 300 ? 'LW' : frequencyKHz < 2300 ? 'MW' : 'SW';
    const bandCategory = band === 'SW' ? 'shortwave' : band === 'LW' ? 'longwave' : 'mediumwave';
    return {
      type: utility ? 'service' : 'station',
      band, frequencyKHz,
      name, mode: utility ? 'Varies' : 'AM',
      country: row.itu || '', location: row.itu ? 'Origin: ' + row.itu : '',
      language: ({E:'English',F:'French',D:'German',S:'Spanish'})[row.language] || row.language || '', start: row.start, end: row.end, days: row.days,
      target: row.target || '',
      categories: utility ? [bandCategory,'utility'] : [bandCategory,'broadcast','international'],
      description: 'EiBi ' + season + ' schedule: ' + row.start + '–' + row.end
        + ' UTC' + (row.days ? ' (' + row.days + ')' : '')
        + (row.target ? '. Target: ' + row.target : '')
        + (row.remarks && row.remarks.length > 4 ? '. EiBi notes: ' + row.remarks : '')
        + '. Scheduled service, not confirmation of live RF reception or an exact program.',
      source: 'EiBi ' + season + ' — Eike Bierwirth (eibispace.de)',
      scheduleSource: 'eibi', season
    };
  }

  async function identifyAsync(kHz, options = {}) {
    const frequency = Number(kHz);
    if (!Number.isFinite(frequency) || frequency < 148 || frequency > 30000) {
      return originalAsync(kHz, options);
    }
    const base = engine.identify(frequency, options);
    // Retain authoritative or curated local MW/LW station evidence. EiBi does
    // not contain a complete world medium-wave registry, and an international
    // schedule must not replace a better local station match.
    if (frequency < 2300 && base?.kind === 'exact') {
      return originalAsync(kHz, options);
    }
    const unavailable = (reason) => ({
      kind: 'schedule-unavailable', frequencyKHz: frequency, guide: base,
      reason: String(reason || 'Current schedule is not available').slice(0, 160)
    });
    try {
      const at = options.now instanceof Date ? options.now : new Date();
      const url = '/api/eibi/identify?frequency=' + encodeURIComponent(frequency.toFixed(3))
        + '&at=' + encodeURIComponent(at.toISOString());
      const response = await fetch(url, {credentials:'same-origin', cache:'no-store',
        signal:AbortSignal.timeout(5500)});
      if (!response.ok) return unavailable('Schedule service HTTP ' + response.status);
      const data = await response.json();
      if (data?.status !== 'ok' || !Array.isArray(data.matches)) {
        return unavailable(data?.reason || data?.status || 'Schedule cache is unavailable');
      }
      const near = data.matches.filter(row =>
        Number.isFinite(Number(row.frequencyKHz))
        && Math.abs(Number(row.frequencyKHz) - frequency) <= 2.5);
      const current = near.filter(row => row.active === true);
      // Even a currently scheduled MW/LW entry is only a possible identity.
      // It is not proof that a remote receiver is hearing that transmission.
      if (frequency < 2300 && near.length) {
        return {
          kind:'scheduled', frequencyKHz:frequency, season:data.season,
          updatedAt:data.updatedAt, guide:base,
          candidates:[...current,...near.filter(row => row.active !== true)].slice(0, 8)
            .map(row => ({ entry:station(row, data.season), active:row.active })),
          scope:'partial-international-mw-lw'
        };
      }
      if (current.length) {
        const candidate = current[0];
        const entry = station(candidate, data.season);
        // Retain a verified transmitter site from our curated catalog only
        // when the scheduled station name also agrees.
        const knownName = String(base?.entry?.name || '').trim().toLowerCase();
        const candidateName = String(entry.name || '').trim().toLowerCase();
        if (base?.kind === 'exact' && base?.entry?.type === 'station'
          && knownName.length >= 4 && (candidateName === knownName
            || candidateName.startsWith(knownName + ' '))) {
          if (base.entry.transmitter) entry.transmitter = base.entry.transmitter;
          if (base.entry.location) entry.location = base.entry.location;
        }
        const other = current.slice(1, 7).map(row => ({
          entry: station(row, data.season), distance: Infinity,
          schedule: {active:true,start:row.start,end:row.end}
        }));
        return {
          kind:'exact', frequencyKHz:frequency, entry, alternatives:other,
          receiver:options.receiver || engine.resolveReceiver(options.receiverIdentity || ''),
          distance: Infinity, schedule:{active:true,start:candidate.start,end:candidate.end},
          confidence:'known', provenance:'EiBi', scheduleUpdatedAt:data.updatedAt
        };
      }
      // EiBi may know the frequency even though nothing is scheduled at this
      // moment. Display those candidates explicitly, never a silent band-only
      // fallback or a false claim of live reception.
      if (near.length) {
        return {
          kind:'scheduled', frequencyKHz:frequency, season:data.season,
          updatedAt:data.updatedAt, guide:base,
          candidates: near.slice(0, 6).map(row => ({
            entry:station(row, data.season), active:row.active
          }))
        };
      }
      // A known fixed-service signal may be listed in the curated catalog
      // independently of broadcast schedules; preserve that exact evidence.
      if (base?.kind === 'exact' && base.entry?.type !== 'station') return base;
      return {
        kind:'no-schedule', frequencyKHz:frequency, season:data.season,
        updatedAt:data.updatedAt, guide:base,
        scope:frequency < 2300 ? 'partial-international-mw-lw' : 'shortwave'
      };
    } catch (error) {
      console.warn('FREQBEACON current EiBi identification unavailable:', error?.message || error);
      return unavailable(error?.name === 'TimeoutError' ? 'Schedule request timed out' : 'Current schedule lookup failed');
    }
  }

  window.FREQBEACON_IDENTIFICATION_ENGINE = Object.freeze({...engine, identifyAsync});
})();