/* ==========================================================================
   Rate calculator — pure calculation logic.

   No DOM, no I/O, so it runs in the browser and under `node --test` alike.
   Everything the calculator decides about days and money lives here;
   app.js only reads inputs, calls compute(), and renders the result.
   See test.js for the suite.
   ========================================================================== */

(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.RateCalc = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const DAY_MS = 86400000;

  /* ── Dates ────────────────────────────────────────────────────────────── */

  // Parse "YYYY-MM-DD" as a LOCAL date. `new Date(str)` treats a bare ISO date
  // as UTC, which lands on the previous day for anyone west of Greenwich.
  function parseIsoDate(value) {
    if (typeof value !== 'string') return null;
    const parts = value.split('-');
    if (parts.length !== 3) return null;
    const y = Number(parts[0]), m = Number(parts[1]), d = Number(parts[2]);
    if (!y || !m || !d) return null;
    const date = new Date(y, m - 1, d);
    // rejects impossible dates like 2026-02-31, which JS would roll forward
    if (date.getFullYear() !== y || date.getMonth() !== m - 1 || date.getDate() !== d) {
      return null;
    }
    return date;
  }

  function toIsoDate(date) {
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    return date.getFullYear() + '-' + m + '-' + d;
  }

  function isWeekend(date) {
    const dow = date.getDay();
    return dow === 0 || dow === 6;
  }

  // Inclusive of both ends. Rounded because a range spanning a DST change is
  // not a whole number of 24-hour periods.
  function calendarDays(start, end) {
    return Math.round((end - start) / DAY_MS) + 1;
  }

  // Mon–Fri count across an inclusive range, without looping the whole range.
  function weekdaysBetween(start, end) {
    const total = calendarDays(start, end);
    const weeks = Math.floor(total / 7);
    let count = weeks * 5;
    const remainder = total - weeks * 7;
    const firstDow = start.getDay();            // 0 = Sun … 6 = Sat
    for (let i = 0; i < remainder; i++) {
      const dow = (firstDow + i) % 7;
      if (dow !== 0 && dow !== 6) count++;
    }
    return count;
  }

  function workingDays(start, end, includeWeekends) {
    return includeWeekends ? calendarDays(start, end) : weekdaysBetween(start, end);
  }

  // Add whole months, clamping to the last day when the target month is
  // shorter — 30 Nov + 3 months lands on 28/29 Feb, not 1/2 Mar.
  function addMonths(date, count) {
    const day = date.getDate();
    const shifted = new Date(date.getFullYear(), date.getMonth() + count, 1);
    const lastDay = new Date(shifted.getFullYear(), shifted.getMonth() + 1, 0).getDate();
    shifted.setDate(Math.min(day, lastDay));
    return shifted;
  }

  /* ── Bank holidays ────────────────────────────────────────────────────── */

  // Holidays inside the window that would otherwise have been billable.
  // A holiday on a weekend is dropped unless weekends are being counted,
  // because it was never part of the working-day total to begin with.
  //
  // events: [{ date: 'YYYY-MM-DD', title, notes }] — GOV.UK's shape.
  function holidaysInWindow(events, start, end, includeWeekends) {
    if (!Array.isArray(events) || !start || !end || end < start) return [];
    const startIso = toIsoDate(start);
    const endIso = toIsoDate(end);

    return events
      .filter(function (event) {
        return event && typeof event.date === 'string' &&
               event.date >= startIso && event.date <= endIso;
      })
      .map(function (event) {
        return {
          iso: event.date,
          date: parseIsoDate(event.date),
          title: event.title,
          notes: event.notes || ''
        };
      })
      .filter(function (item) {
        return item.date !== null && (includeWeekends || !isWeekend(item.date));
      })
      .sort(function (a, b) { return a.iso < b.iso ? -1 : (a.iso > b.iso ? 1 : 0); });
  }

  /* ── The calculation ──────────────────────────────────────────────────── */

  /**
   * compute({ start, end, includeWeekends, missingDays, holidayCount,
   *           mode: 'rate' | 'total', amount })
   *
   * start/end are ISO strings or Date objects. Returns a plain object; `error`
   * is null on success or one of:
   *   'invalid-dates'  'end-before-start'  'deductions-exceed-working'
   *   'no-amount'      'no-billable-days'
   * Day counts are always returned when the dates are usable, even when the
   * money side errors, so the breakdown can still be shown.
   */
  function compute(input) {
    const opts = input || {};
    const start = opts.start instanceof Date ? opts.start : parseIsoDate(opts.start);
    const end = opts.end instanceof Date ? opts.end : parseIsoDate(opts.end);

    const blank = {
      error: null, calendar: null, working: null, holidays: null,
      missing: null, billable: null, dayRate: null, total: null
    };

    if (!start || !end) return Object.assign({}, blank, { error: 'invalid-dates' });
    if (end < start) return Object.assign({}, blank, { error: 'end-before-start' });

    const includeWeekends = Boolean(opts.includeWeekends);
    const calendar = calendarDays(start, end);
    const working = workingDays(start, end, includeWeekends);

    // negatives and junk are treated as zero rather than silently inverting
    const missing = Math.max(0, Number(opts.missingDays) || 0);
    const holidays = Math.max(0, Number(opts.holidayCount) || 0);
    const deductions = missing + holidays;
    const billable = Math.max(0, working - deductions);

    const counts = {
      calendar: calendar, working: working, holidays: holidays,
      missing: missing, billable: billable, dayRate: null, total: null
    };

    if (deductions > working) {
      return Object.assign({}, counts, { error: 'deductions-exceed-working' });
    }

    const mode = opts.mode === 'total' ? 'total' : 'rate';
    const amount = Number(opts.amount);
    const hasAmount = opts.amount !== '' && opts.amount !== null &&
                      opts.amount !== undefined &&
                      Number.isFinite(amount) && amount >= 0;

    if (!hasAmount) return Object.assign({}, counts, { error: 'no-amount' });

    if (mode === 'rate') {
      return Object.assign({}, counts, {
        error: null, dayRate: amount, total: billable * amount
      });
    }

    // deriving a day rate from a total needs at least one billable day
    if (billable === 0) {
      return Object.assign({}, counts, { error: 'no-billable-days', total: amount });
    }

    return Object.assign({}, counts, {
      error: null, total: amount, dayRate: amount / billable
    });
  }

  return {
    DAY_MS: DAY_MS,
    parseIsoDate: parseIsoDate,
    toIsoDate: toIsoDate,
    isWeekend: isWeekend,
    calendarDays: calendarDays,
    weekdaysBetween: weekdaysBetween,
    workingDays: workingDays,
    addMonths: addMonths,
    holidaysInWindow: holidaysInWindow,
    compute: compute
  };
});
