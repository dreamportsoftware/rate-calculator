/* ==========================================================================
   Dreamport Software — Rate Calculator (UI layer)

   The arithmetic lives in calc.js and is covered by test.js. This file only:
     1. pulls UK bank holidays from GOV.UK on every load
     2. reads the form, calls RateCalc.compute(), renders the result
     3. drives the chevron ribbons
   ========================================================================== */

(function () {
  'use strict';

  const calc = window.RateCalc;

  /* ── Element refs ─────────────────────────────────────────────────────── */

  const form        = document.getElementById('rate-form');
  const elStart     = document.getElementById('start-date');
  const elEnd       = document.getElementById('end-date');
  const elMissing   = document.getElementById('missing-days');
  const elWeekends  = document.getElementById('include-weekends');
  const elRegion    = document.getElementById('region');
  const elCurrency  = document.getElementById('currency');
  const elDayRate   = document.getElementById('day-rate');
  const elTotal     = document.getElementById('total-amount');
  const fieldRate   = document.getElementById('field-rate');
  const fieldTotal  = document.getElementById('field-total');
  const modeInputs  = Array.from(form.elements.mode);
  const symbols     = Array.from(document.querySelectorAll('[data-sym]'));

  const holStatus   = document.getElementById('hol-status');
  const holList     = document.getElementById('hol-list');

  const outLabel    = document.getElementById('out-label');
  const outValue    = document.getElementById('out-value');
  const outNote     = document.getElementById('out-note');
  const bdCalendar  = document.getElementById('bd-calendar');
  const bdWorking   = document.getElementById('bd-working');
  const bdHolidays  = document.getElementById('bd-holidays');
  const bdMissing   = document.getElementById('bd-missing');
  const bdBillable  = document.getElementById('bd-billable');
  const bdOtherKey  = document.getElementById('bd-other-key');
  const bdOther     = document.getElementById('bd-other');
  const btnCopy     = document.getElementById('btn-copy');

  const CURRENCY_SYMBOL = { GBP: '£', EUR: '€', USD: '$', CHF: 'CHF', AED: 'AED' };
  const HOLIDAY_URL = 'https://www.gov.uk/bank-holidays.json';

  const REGION_NAME = {
    'england-and-wales': 'England & Wales',
    'scotland': 'Scotland',
    'northern-ireland': 'Northern Ireland'
  };

  let holidayState = 'loading';        // 'loading' → 'ready' | 'error'
  let holidayData = null;              // { division: [{ date, title, notes }] }
  let holidayYears = null;             // { first, last } actually published
  const excludedDates = new Set();     // ISO dates the user has un-ticked
  let holidaysInRange = [];            // holidays shown for the current window

  let lastSummary = null;              // text for the copy button, or null

  /* ── Formatting ───────────────────────────────────────────────────────── */

  function money(amount) {
    return new Intl.NumberFormat('en-GB', {
      style: 'currency',
      currency: elCurrency.value,
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    }).format(amount);
  }

  // Days may be halves — show a decimal only when there is one.
  function days(n) {
    const rounded = Math.round(n * 100) / 100;
    const text = Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(1);
    return text + (rounded === 1 ? ' day' : ' days');
  }

  function formatDate(date) {
    return date.toLocaleDateString('en-GB', {
      day: 'numeric', month: 'short', year: 'numeric'
    });
  }

  function formatDateShort(date) {
    return date.toLocaleDateString('en-GB', {
      weekday: 'short', day: 'numeric', month: 'short'
    });
  }

  function currentMode() {
    const checked = modeInputs.find((input) => input.checked);
    return checked ? checked.value : 'rate';
  }

  function regionName() {
    return REGION_NAME[elRegion.value] || elRegion.value;
  }

  /* ── Bank holidays: fetch ─────────────────────────────────────────────── */

  function loadHolidays() {
    holidayState = 'loading';
    holStatus.classList.remove('is-error');
    holStatus.textContent = 'Loading bank holidays from GOV.UK…';

    fetch(HOLIDAY_URL, { cache: 'no-cache' })
      .then(function (response) {
        if (!response.ok) throw new Error('HTTP ' + response.status);
        return response.json();
      })
      .then(function (data) {
        const divisions = {};
        let first = Infinity;
        let last = -Infinity;

        Object.keys(data).forEach(function (key) {
          const events = (data[key] && data[key].events) || [];
          divisions[key] = events.map(function (event) {
            const year = Number(event.date.slice(0, 4));
            if (year < first) first = year;
            if (year > last) last = year;
            // notes carry things like "Substitute day" — worth showing
            return { date: event.date, title: event.title, notes: event.notes || '' };
          });
        });

        holidayData = divisions;
        holidayYears = { first: first, last: last };
        holidayState = 'ready';
        calculate();
      })
      .catch(function (error) {
        holidayState = 'error';
        holidayData = null;
        holStatus.classList.add('is-error');
        holStatus.textContent =
          'Couldn’t reach GOV.UK (' + error.message + '), so no bank holidays ' +
          'are being excluded — add them to missing days by hand, or reload.';
        holList.innerHTML = '';
        calculate();
      });
  }

  /* ── Bank holidays: render ────────────────────────────────────────────── */

  function renderHolidays(start, end) {
    if (holidayState === 'error') return;      // message already shown

    if (holidayState === 'loading') {
      holStatus.textContent = 'Loading bank holidays from GOV.UK…';
      holList.innerHTML = '';
      return;
    }

    if (!start || !end || end < start) {
      holStatus.textContent = 'Bank holidays appear once the dates are valid.';
      holList.innerHTML = '';
      return;
    }

    if (holidaysInRange.length === 0) {
      holStatus.textContent = 'No ' + regionName() + ' bank holidays fall in this window.';
    } else {
      const excluded = holidaysInRange.filter(function (item) {
        return !excludedDates.has(item.iso);
      }).length;
      holStatus.textContent = holidaysInRange.length + ' ' + regionName() +
        ' bank holiday' + (holidaysInRange.length === 1 ? '' : 's') +
        ' in this window — ' + excluded + ' excluded. Untick any you will work.';
    }

    if (start.getFullYear() < holidayYears.first || end.getFullYear() > holidayYears.last) {
      holStatus.textContent += ' GOV.UK only publishes ' + holidayYears.first +
        '–' + holidayYears.last + ', so dates beyond that are not checked.';
    }

    holList.innerHTML = '';
    holidaysInRange.forEach(function (item) {
      const li = document.createElement('li');

      const label = document.createElement('label');
      label.className = 'hol-item';
      label.title = item.title + (item.notes ? ' (' + item.notes + ')' : '') +
                    ' — ' + formatDate(item.date);

      const input = document.createElement('input');
      input.type = 'checkbox';
      input.checked = !excludedDates.has(item.iso);
      input.addEventListener('change', function () {
        if (input.checked) excludedDates.delete(item.iso);
        else excludedDates.add(item.iso);
        calculate();
      });

      const box = document.createElement('span');
      box.className = 'box';
      box.setAttribute('aria-hidden', 'true');

      const name = document.createElement('span');
      name.className = 'hol-name';
      name.textContent = item.title;
      if (item.notes) {
        const note = document.createElement('em');
        note.className = 'hol-note';
        note.textContent = item.notes;
        name.append(' ', note);
      }

      const when = document.createElement('span');
      when.className = 'hol-date';
      when.textContent = formatDateShort(item.date);

      label.append(input, box, name, when);
      li.append(label);
      holList.append(li);
    });
  }

  /* ── Render the result ────────────────────────────────────────────────── */

  function showError(message) {
    outValue.textContent = message;
    outValue.classList.add('is-error');
    outNote.textContent = '';
    lastSummary = null;
    btnCopy.disabled = true;
  }

  function showPending(note) {
    outValue.textContent = '—';
    outNote.textContent = note;
    lastSummary = null;
    btnCopy.disabled = true;
  }

  function renderCounts(result) {
    bdCalendar.textContent = result.calendar === null ? '—' : days(result.calendar);
    bdWorking.textContent  = result.working === null ? '—' : days(result.working);
    bdMissing.textContent  = result.missing === null ? '—' : days(result.missing);
    bdBillable.textContent = result.billable === null ? '—' : days(result.billable);

    if (holidayState === 'error') bdHolidays.textContent = 'not loaded';
    else if (holidayState === 'loading') bdHolidays.textContent = 'loading…';
    else bdHolidays.textContent = result.holidays === null ? '—' : days(result.holidays);
  }

  function calculate() {
    const isRateMode = currentMode() === 'rate';

    outLabel.textContent = isRateMode ? 'Total amount' : 'Day rate';
    bdOtherKey.textContent = isRateMode ? 'Day rate' : 'Total amount';
    outValue.classList.remove('is-error');
    btnCopy.classList.remove('is-done');
    btnCopy.textContent = 'Copy summary';

    const start = calc.parseIsoDate(elStart.value);
    const end   = calc.parseIsoDate(elEnd.value);

    // which holidays apply, minus the ones the user says they will work
    const found = holidayState === 'ready'
      ? calc.holidaysInWindow(holidayData[elRegion.value] || [], start, end,
                              elWeekends.checked)
      : [];
    holidaysInRange = found;
    renderHolidays(start, end);

    const applied = found.filter(function (item) {
      return !excludedDates.has(item.iso);
    });

    const result = calc.compute({
      start: start,
      end: end,
      includeWeekends: elWeekends.checked,
      missingDays: elMissing.value,
      holidayCount: applied.length,
      mode: isRateMode ? 'rate' : 'total',
      amount: (isRateMode ? elDayRate : elTotal).value
    });

    renderCounts(result);
    bdOther.textContent = '—';

    if (result.error === 'invalid-dates') {
      return showPending('Enter a start and end date to begin.');
    }
    if (result.error === 'end-before-start') {
      return showError('End date is before the start date.');
    }
    if (result.error === 'deductions-exceed-working') {
      return showPending('Holidays and missing days exceed the working days in ' +
                         'this window.');
    }
    if (result.error === 'no-amount') {
      return showPending(isRateMode ? 'Enter a target day rate.'
                                    : 'Enter a total amount.');
    }
    if (result.error === 'no-billable-days') {
      return showError('No billable days — a day rate cannot be derived.');
    }

    outValue.textContent = money(isRateMode ? result.total : result.dayRate);
    bdOther.textContent  = money(isRateMode ? result.dayRate : result.total);

    const pattern = elWeekends.checked ? 'all days' : 'Mon–Fri';
    outNote.textContent = result.billable === 0
      ? 'No billable days in this window.'
      : days(result.billable) + ' billable at ' + money(result.dayRate) +
        ' per day (' + pattern + ').';

    const summary = [
      'Rate calculation — Dreamport Software',
      'Period: ' + formatDate(start) + ' to ' + formatDate(end) +
        ' (' + days(result.calendar) + ' calendar)',
      'Working pattern: ' + pattern,
      'Working days: ' + days(result.working),
      'Public holidays (' + regionName() + '): ' +
        (holidayState === 'ready' ? days(result.holidays) : 'not loaded')
    ];
    applied.forEach(function (item) {
      summary.push('  · ' + formatDate(item.date) + ' — ' + item.title);
    });
    summary.push(
      'Missing days: ' + days(result.missing),
      'Billable days: ' + days(result.billable),
      'Day rate: ' + money(result.dayRate),
      'Total: ' + money(result.total)
    );

    lastSummary = summary.join('\n');
    btnCopy.disabled = false;
  }

  /* ── Mode + currency wiring ───────────────────────────────────────────── */

  function applyMode() {
    const isRateMode = currentMode() === 'rate';
    fieldRate.classList.toggle('is-hidden', !isRateMode);
    fieldTotal.classList.toggle('is-hidden', isRateMode);
  }

  function applyCurrency() {
    const symbol = CURRENCY_SYMBOL[elCurrency.value] || '';
    symbols.forEach(function (el) {
      el.textContent = symbol;
      el.style.fontSize = symbol.length > 1 ? '0.72rem' : '';
    });
    // multi-character symbols (CHF, AED) need more room
    const pad = symbol.length > 1 ? '3.1rem' : '2.1rem';
    [elDayRate, elTotal].forEach(function (el) { el.style.paddingLeft = pad; });
  }

  function onFormChange(event) {
    if (event.target.name === 'mode') applyMode();
    if (event.target === elCurrency) applyCurrency();
    // a different nation means a different holiday list — drop the per-date
    // ticks so the new list starts clean
    if (event.target === elRegion) excludedDates.clear();
    calculate();
  }

  form.addEventListener('input', onFormChange);
  form.addEventListener('change', onFormChange);

  form.addEventListener('reset', function () {
    // reset restores HTML attribute values, so re-seed defaults afterwards
    window.setTimeout(function () {
      excludedDates.clear();
      seedDefaults();
      applyMode();
      applyCurrency();
      calculate();
    }, 0);
  });

  btnCopy.addEventListener('click', function () {
    if (!lastSummary || !navigator.clipboard) return;
    navigator.clipboard.writeText(lastSummary).then(function () {
      btnCopy.textContent = 'Copied';
      btnCopy.classList.add('is-done');
      window.setTimeout(function () {
        btnCopy.textContent = 'Copy summary';
        btnCopy.classList.remove('is-done');
      }, 1800);
    });
  });

  /* ── Defaults ─────────────────────────────────────────────────────────── */

  function seedDefaults() {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    elStart.value = calc.toIsoDate(today);
    elEnd.value = calc.toIsoDate(calc.addMonths(today, 3));   // three-month window
  }

  /* ── Ribbons ──────────────────────────────────────────────────────────── */

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Dash values are fractions of each path (pathLength="1" in the markup), and
  // styles.css sets the starting offsets, so nothing has to be measured or
  // corrected here — the first painted frame is already the resting state.
  const ribbons = Array.from(document.querySelectorAll('.ribbon')).map(function (svg) {
    return {
      svg: svg,
      parallax: parseFloat(svg.dataset.parallax) || 0,
      inFlow: svg.dataset.anchor === 'self',
      paths: Array.from(svg.querySelectorAll('.rib')).map(function (path, i) {
        return { path: path, index: i };
      })
    };
  });

  const tracking = ribbons.filter(function (r) { return !r.inFlow; });
  const inFlow = ribbons.filter(function (r) { return r.inFlow; });

  // Viewport-tracking ribbons: dash and parallax follow overall page progress.
  function paintTracking() {
    const scrollable = document.documentElement.scrollHeight - window.innerHeight;
    const progress = scrollable > 0
      ? Math.min(1, Math.max(0, window.scrollY / scrollable))
      : 0;

    tracking.forEach(function (ribbon) {
      if (ribbon.parallax) {
        ribbon.svg.style.transform =
          'translate3d(0,' + (-window.scrollY * ribbon.parallax).toFixed(1) + 'px,0)';
      }
      ribbon.paths.forEach(function (item) {
        const lag = item.index * 0.06;   // lines extend at slightly different rates
        const drawn = Math.min(1, Math.max(0, (progress - lag) / (1 - lag)));
        // 0.45 hidden at the top of the page (matching the CSS resting state),
        // fully drawn by the bottom
        item.path.style.strokeDashoffset = (0.45 * (1 - drawn)).toFixed(4);
      });
    });
  }

  // In-flow ribbons: hidden until scrolled into view, then they draw themselves
  // in from the start of each path. Not tied to scroll position — pinning them
  // to overall page progress made the footer lines snap open at the very bottom,
  // since a footer can never scroll far up the viewport.
  function drawIn(ribbon) {
    ribbon.paths.forEach(function (item) {
      item.path.style.transition =
        'stroke-dashoffset 900ms cubic-bezier(0.22, 0.61, 0.36, 1) ' +
        (item.index * 130) + 'ms';
      // 1 → 0 reveals the path from its START point, so the direction of travel
      // is set by the path direction in the markup, not here. The footer lines
      // are authored right-to-left so they grow leftward from the right edge.
      item.path.style.strokeDashoffset = 0;
    });
  }

  function armInFlow() {
    if (!('IntersectionObserver' in window)) {
      inFlow.forEach(drawIn);
      return;
    }

    const observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        const ribbon = inFlow.find(function (r) { return r.svg === entry.target; });
        if (ribbon) drawIn(ribbon);
        observer.unobserve(entry.target);
      });
    }, { threshold: 0.2 });

    inFlow.forEach(function (ribbon) { observer.observe(ribbon.svg); });
  }

  if (reduceMotion) {
    ribbons.forEach(function (ribbon) {
      ribbon.paths.forEach(function (item) { item.path.style.strokeDashoffset = 0; });
    });
  } else {
    let queued = false;
    const onScroll = function () {
      if (queued) return;
      queued = true;
      window.requestAnimationFrame(function () {
        queued = false;
        paintTracking();
      });
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    paintTracking();
    armInFlow();
  }

  /* ── Boot ─────────────────────────────────────────────────────────────── */

  seedDefaults();
  applyMode();
  applyCurrency();
  calculate();
  loadHolidays();
})();
