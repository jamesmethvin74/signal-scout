(() => {
  'use strict';

  // Zero display adapter only. The shared engine performs lookup/ranking when
  // the user deliberately asks what is on the tuned frequency. No work runs
  // continuously while tuning.
  const engine = window.FREQBEACON_IDENTIFICATION_ENGINE;
  const readout = document.querySelector('.zero-readout');
  const frequencyDisplay = document.querySelector('#frequencyDisplay');
  const frequencyUnit = document.querySelector('#frequencyUnit');
  const frequencyBridge = document.querySelector('#frequencyValue');
  const receiverIdentity = document.querySelector('#receiverIdentity');
  const RECEIVER_SNAPSHOT_KEY = 'freqbeacon:explore-receiver-snapshot:v1';

  if (!engine || !readout || !frequencyDisplay) return;

  const identifyButton = document.createElement('button');
  identifyButton.type = 'button';
  identifyButton.id = 'zeroIdentifyButton';
  identifyButton.className = 'zero-identify-trigger';
  identifyButton.title = 'What am I hearing?';
  identifyButton.setAttribute('aria-label', 'What am I hearing? Identify the tuned frequency');
  identifyButton.innerHTML = '<span aria-hidden="true">?</span><small>IDENTIFY</small>';
  readout.prepend(identifyButton);

  let backdrop = null;
  let titleEl = null;
  let eyebrowEl = null;
  let metaEl = null;
  let descriptionEl = null;
  let noteEl = null;
  let closeButton = null;
  let lookupToken = 0;

  function tunedKHz() {
    const value = Number(String(frequencyDisplay.textContent || '').replace(/,/g, '').trim());
    const unit = String(frequencyUnit?.textContent || '').trim().toLowerCase();
    if (Number.isFinite(value) && value > 0) {
      if (unit.includes('mhz')) return value * 1000;
      if (unit.includes('khz')) return value;
    }
    const bridgeMHz = Number(frequencyBridge?.textContent);
    return Number.isFinite(bridgeMHz) && bridgeMHz > 0 ? bridgeMHz * 1000 : NaN;
  }

  function selectedReceiverId() {
    const match = document.cookie.match(/(?:^|;\s*)fb_explore_receiver=([^;]+)/);
    if (!match) return '';
    try { return decodeURIComponent(match[1]); } catch { return ''; }
  }

  function validReceiver(receiver, selectedId) {
    if (!selectedId || !receiver || typeof receiver !== 'object') return null;
    if (String(receiver.id || '') !== selectedId) return null;

    const lat = Number(receiver.lat);
    const lon = Number(receiver.lon);
    if (!Number.isFinite(lat) || !Number.isFinite(lon)) return null;
    if (lat < -90 || lat > 90 || lon < -180 || lon > 180) return null;

    return { ...receiver, lat, lon };
  }

  function selectedReceiverContext() {
    const selectedId = selectedReceiverId();
    if (!selectedId) return null;

    const live = validReceiver(window.FREQBEACON_RADIO_CONTEXT?.read?.()?.receiver, selectedId);
    if (live) return live;

    try {
      const snapshot = JSON.parse(localStorage.getItem(RECEIVER_SNAPSHOT_KEY) || 'null');
      return validReceiver(snapshot, selectedId);
    } catch {
      return null;
    }
  }

  function identificationOptions() {
    const options = {
      receiverIdentity: String(receiverIdentity?.textContent || '').trim()
    };
    const receiver = selectedReceiverContext();
    if (receiver) options.receiver = receiver;
    return options;
  }

  function scheduleLabel(entry, schedule) {
    if (!entry?.start || !entry?.end) return '';
    const window = `${String(entry.start).padStart(4, '0')}–${String(entry.end).padStart(4, '0')} UTC`;
    if (entry.scheduleSource === 'eibi') return `EiBi scheduled transmission ${window} (not RF proof)`;
    if (!schedule) return `static schedule ${window}`;
    return `${schedule.active ? 'in' : 'outside'} static schedule ${window}`;
  }

  function exactEyebrow(result) {
    const entry = result.entry;
    if (entry.type === 'station' && entry.band === 'MW')
      return result.confidence === 'likely' ? 'LIKELY STATION' : 'CATALOGED AM CANDIDATE';
    if (entry.type === 'station' && (entry.band === 'SW' || entry.band === 'LW')) {
      if (result.confidence === 'likely') return 'LIKELY BROADCAST';
      if (result.confidence === 'cataloged') return 'CATALOGED BROADCAST';
      return 'KNOWN BROADCAST';
    }
    if (entry.type === 'signal') return result.confidence === 'likely' ? 'LIKELY SIGNAL' : 'KNOWN SIGNAL';
    if (entry.type === 'channel') return 'KNOWN CHANNEL';
    if (entry.type === 'service') return 'KNOWN SERVICE';
    return 'KNOWN SIGNAL';
  }

  function exactMeta(entry) {
    if (entry.type === 'station') {
      return [
        entry.callsign && entry.callsign !== entry.name ? entry.callsign : '',
        entry.transmitter || entry.location,
        entry.language,
        entry.mode
      ].filter(Boolean).join(' · ');
    }
    if (entry.type === 'signal') {
      return [entry.callsign && entry.callsign !== entry.name ? entry.callsign : '', entry.location, entry.mode]
        .filter(Boolean).join(' · ');
    }
    if (entry.type === 'channel') return [entry.callsign, entry.mode].filter(Boolean).join(' · ');
    return [entry.shortName, entry.mode].filter(Boolean).join(' · ');
  }

  function createUi() {
    backdrop = document.createElement('div');
    backdrop.className = 'zero-identify-backdrop';
    backdrop.hidden = true;
    backdrop.innerHTML = `
      <section class="zero-identify-sheet" role="dialog" aria-modal="true" aria-labelledby="zeroIdentifyTitle">
        <button class="zero-identify-close" type="button" aria-label="Close identification">×</button>
        <p class="zero-identify-eyebrow"></p>
        <h2 class="zero-identify-title" id="zeroIdentifyTitle"></h2>
        <p class="zero-identify-meta"></p>
        <p class="zero-identify-description"></p>
        <div class="zero-identify-note"></div>
      </section>`;
    document.body.appendChild(backdrop);
    titleEl = backdrop.querySelector('.zero-identify-title');
    eyebrowEl = backdrop.querySelector('.zero-identify-eyebrow');
    metaEl = backdrop.querySelector('.zero-identify-meta');
    descriptionEl = backdrop.querySelector('.zero-identify-description');
    noteEl = backdrop.querySelector('.zero-identify-note');
    closeButton = backdrop.querySelector('.zero-identify-close');
    closeButton.addEventListener('click', close);
    backdrop.addEventListener('click', (event) => {
      if (event.target === backdrop) close();
    });
  }

  function renderExact(result) {
    const entry = result.entry;
    eyebrowEl.textContent = exactEyebrow(result);
    titleEl.textContent = entry.name;
    metaEl.textContent = exactMeta(entry);
    descriptionEl.textContent = entry.description || entry.format || 'Known cataloged signal.';
    const nominal = Number(result.nominalFrequencyKHz ?? entry.frequencyKHz ?? result.frequencyKHz);
    const offset = Number(result.frequencyOffsetKHz);
    const details = [engine.formatFrequency(nominal)];
    if (Number.isFinite(offset) && Math.abs(offset) >= 0.05) {
      const decimals = Math.abs(offset) < 1 ? 2 : 1;
      details.push(`tuned ${offset > 0 ? '+' : ''}${offset.toFixed(decimals)} kHz from channel center`);
    }
    if (Number.isFinite(result.distance) && !entry.locationApproximate)
      details.push(`about ${Math.round(result.distance)} mi from receiver`);
    if (entry.classA) details.push('Class A / clear-channel');
    if (entry.type === 'station' && entry.band === 'MW' && result.confidence !== 'likely') {
      details.push(!Number.isFinite(result.distance)
        ? 'receiver location unavailable · station not confirmed'
        : 'approximate station location · station not confirmed');
    }
    const schedule = scheduleLabel(entry, result.schedule);
    if (schedule) details.push(schedule);
    if (entry.target) details.push(`target: ${entry.target}`);
    if (result.alternatives?.length) details.push(`${result.alternatives.length} other candidate on this channel${result.alternatives.length === 1 ? '' : 's'}`);
    noteEl.textContent = details.join(' · ');
  }

  function renderRange(result) {
    const range = result.range;
    // Identify must answer the tuned frequency question, not pretend the
    // band definition is an identification when the station catalog is thin.
    const isMW = result.frequencyKHz >= 520 && result.frequencyKHz <= 1710
      && (range.type === 'band' || range.type === 'broadcast-band');
    eyebrowEl.textContent = isMW ? 'NO STATION MATCH' :
      range.type === 'band' || range.type === 'broadcast-band' ? 'BAND GUIDE — NOT IDENTIFIED' : 'SERVICE';
    titleEl.textContent = isMW ? engine.formatFrequency(result.frequencyKHz) : range.name;
    metaEl.textContent = [range.name, range.mode].filter(Boolean).join(' · ');
    descriptionEl.textContent = isMW
      ? 'No station is listed on this frequency in the current local catalog for this receiver. That does not mean the channel is empty; station coverage is incomplete.'
      : range.description;
    noteEl.textContent = 'No receiver-audio identification performed · ' +
      engine.formatFrequency(result.frequencyKHz);
  }

  function scheduleWindow(entry) {
    return entry?.start && entry?.end
      ? String(entry.start).padStart(4, '0') + '–' + String(entry.end).padStart(4, '0') + ' UTC'
      : 'time not published';
  }

  function bandContext(result) {
    return result?.guide?.range?.name || '';
  }

  function unverifiedCatalogCandidate(result) {
    const known = result?.guide || result;
    if (known?.kind === 'frequency-candidates') {
      return 'Same-channel references (not receiver-confirmed): ' +
        (known.entries || []).slice(0,4).map(item =>
          String(item.entry?.callsign || item.entry?.name || 'unknown') +
          (item.entry?.location ? ' — ' + item.entry.location : '')
        ).join(' | ');
    }
    if (known?.kind !== 'exact' || known.entry?.type !== 'station') return '';
    return 'Static catalog candidate: ' + String(known.entry.name || 'unknown station')
      + ' (not confirmed by the current schedule)';
  }

  function renderFrequencyCandidates(result) {
    eyebrowEl.textContent = 'UNVERIFIED FREQUENCY CANDIDATES';
    titleEl.textContent = engine.formatFrequency(result.frequencyKHz);
    metaEl.textContent = 'Station registry references · not an audio identification';
    descriptionEl.textContent = 'The catalog has stations assigned to this frequency, but none is a strong geographic match for the selected SDR. These names are possible references, not proof of what is being received.';
    noteEl.textContent = unverifiedCatalogCandidate(result);
  }

  function renderScheduled(result) {
    const choices = result.candidates || [];
    const first = choices[0];
    if (!first) return renderNoSchedule(result);
    const entry = first.entry;
    const isOffAir = first.active === false;
    eyebrowEl.textContent = isOffAir ? 'SCHEDULED — NOT ON NOW' : 'SCHEDULED — TIME UNCONFIRMED';
    titleEl.textContent = entry.name;
    metaEl.textContent = [engine.formatFrequency(result.frequencyKHz),
      'EiBi ' + String(result.season || ''), entry.language, entry.country].filter(Boolean).join(' · ');
    descriptionEl.textContent = isOffAir
      ? 'EiBi lists this station at the frequency, but not at the selected time. It is a possible station, not a live signal match.'
      : 'This frequency has an EiBi schedule listing, but the station identity is unconfirmed. Published schedules cannot prove what a remote receiver is hearing.';
    const other = choices.slice(1).map(choice => choice.entry.name).filter(Boolean);
    noteEl.textContent = [
      'Published schedule: ' + scheduleWindow(entry),
      entry.days ? 'days: ' + entry.days : '',
      other.length ? 'Other possible services: ' + other.join(', ') : '',
      unverifiedCatalogCandidate(result),
      result.scope === 'partial-international-mw-lw' ? 'Partial worldwide MW/LW coverage' : '',
      bandContext(result)
    ].filter(Boolean).join(' · ');
  }

  function renderNoSchedule(result) {
    eyebrowEl.textContent = 'NO CURRENT SCHEDULE MATCH';
    titleEl.textContent = engine.formatFrequency(result.frequencyKHz);
    metaEl.textContent = 'EiBi ' + String(result.season || '') + ' · no matching broadcast listing';
    descriptionEl.textContent = result.scope === 'partial-international-mw-lw'
      ? 'No station candidate is available for this frequency from the currently connected sources. AM/LW listings remain incomplete in many countries; this does not mean the channel is empty.'
      : 'No station is listed in the current shortwave schedule near this frequency. An unscheduled broadcast, utility, amateur transmission or other signal may still be present.';
    noteEl.textContent = [unverifiedCatalogCandidate(result), bandContext(result),
      'Schedule is not RF proof'].filter(Boolean).join(' · ');
  }

  function renderScheduleUnavailable(result) {
    eyebrowEl.textContent = 'STATION SCHEDULE UNAVAILABLE';
    titleEl.textContent = engine.formatFrequency(result.frequencyKHz);
    metaEl.textContent = 'Identification could not be verified';
    descriptionEl.textContent = 'The station schedule lookup did not succeed. The live receiver can still be working; the station data is temporarily unavailable. Try IDENTIFY again later.';
    noteEl.textContent = [result.reason || '', unverifiedCatalogCandidate(result),
      bandContext(result)].filter(Boolean).join(' · ');
  }

  function renderUnknown(result) {
    eyebrowEl.textContent = 'FREQUENCY';
    titleEl.textContent = engine.formatFrequency(result.frequencyKHz);
    metaEl.textContent = 'No catalog match yet';
    descriptionEl.textContent = 'This frequency is not in the static identification catalog yet. The radio continues to work normally while the catalog grows.';
    noteEl.textContent = 'No verified catalog match · station coverage is incomplete';
  }

  function render(result) {
    if (!result) return;
    if (result.kind === 'exact') renderExact(result);
    else if (result.kind === 'frequency-candidates') renderFrequencyCandidates(result);
    else if (result.kind === 'scheduled') renderScheduled(result);
    else if (result.kind === 'no-schedule') renderNoSchedule(result);
    else if (result.kind === 'schedule-unavailable') renderScheduleUnavailable(result);
    else if (result.kind === 'range') renderRange(result);
    else renderUnknown(result);
  }

  function open() {
    if (!backdrop) createUi();
    const kHz = tunedKHz();
    if (!Number.isFinite(kHz)) return;
    const options = identificationOptions();
    const token = ++lookupToken;

    // Open immediately from the in-memory catalog; a static A26 shard may then
    // enrich the same sheet. This request happens only because IDENTIFY was tapped.
    const preliminary = engine.identify(kHz, options);
    render(preliminary);
    if (kHz >= 148 && kHz <= 30000 && preliminary?.kind !== 'exact') {
      eyebrowEl.textContent = 'CHECKING CURRENT SCHEDULE';
      noteEl.textContent = 'Looking up current EiBi transmissions…';
    }
    backdrop.hidden = false;
    window.requestAnimationFrame(() => closeButton?.focus({ preventScroll: true }));

    if (typeof engine.identifyAsync === 'function') {
      engine.identifyAsync(kHz, options).then((result) => {
        if (token !== lookupToken || !backdrop || backdrop.hidden) return;
        if (Math.abs(tunedKHz() - kHz) > 0.25) return;
        render(result);
      }).catch(() => {});
    }
  }

  function close() {
    lookupToken += 1;
    if (!backdrop || backdrop.hidden) return;
    backdrop.hidden = true;
    identifyButton.focus({ preventScroll: true });
  }

  identifyButton.addEventListener('click', open);
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && backdrop && !backdrop.hidden) close();
  });
})();