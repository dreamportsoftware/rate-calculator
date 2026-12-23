/* ==========================================================================
   Tests for calc.js — run with:  node --test
   No dependencies; uses the built-in node:test runner.

   Reference facts used below (verified against the calendar and GOV.UK):
     · 1 Jun 2026 is a Monday; June 2026 has 30 days and 22 weekdays
     · 2026 has 365 days and 261 weekdays
     · Feb 2024 has 21 weekdays (leap year, 1 Feb was a Thursday)
     · UK clocks change 29 Mar 2026 and 25 Oct 2026
   ========================================================================== */

const test = require('node:test');
const assert = require('node:assert/strict');
const calc = require('./calc.js');

const d = calc.parseIsoDate;

/* ── Date parsing ───────────────────────────────────────────────────────── */

test('parseIsoDate builds a local date, not a UTC-shifted one', () => {
  const date = d('2026-06-01');
  assert.equal(date.getFullYear(), 2026);
  assert.equal(date.getMonth(), 5);
  assert.equal(date.getDate(), 1);      // would be 31 May if parsed as UTC
  assert.equal(date.getHours(), 0);
});

test('parseIsoDate rejects junk and impossible dates', () => {
  ['', 'nonsense', '2026-06', '2026/06/01', null, undefined, 42]
    .forEach((value) => assert.equal(d(value), null, JSON.stringify(value)));
  assert.equal(d('2026-02-31'), null, '31 Feb must not roll into March');
  assert.equal(d('2026-13-01'), null, 'month 13 must not roll into next year');
  assert.equal(d('2025-02-29'), null, '2025 is not a leap year');
  assert.ok(d('2024-02-29'), '2024 is a leap year');
});

test('toIsoDate round-trips', () => {
  ['2026-01-01', '2026-12-31', '2024-02-29'].forEach((iso) => {
    assert.equal(calc.toIsoDate(d(iso)), iso);
  });
});

/* ── Day counting ───────────────────────────────────────────────────────── */

test('calendarDays counts both ends inclusively', () => {
  assert.equal(calc.calendarDays(d('2026-06-01'), d('2026-06-01')), 1);
  assert.equal(calc.calendarDays(d('2026-06-01'), d('2026-06-02')), 2);
  assert.equal(calc.calendarDays(d('2026-06-01'), d('2026-06-30')), 30);
  assert.equal(calc.calendarDays(d('2026-01-01'), d('2026-12-31')), 365);
  assert.equal(calc.calendarDays(d('2024-01-01'), d('2024-12-31')), 366);
});

test('calendarDays is unaffected by DST changes', () => {
  // clocks forward 29 Mar 2026 (a 23-hour day), back 25 Oct 2026 (25 hours)
  assert.equal(calc.calendarDays(d('2026-03-25'), d('2026-04-01')), 8);
  assert.equal(calc.calendarDays(d('2026-10-22'), d('2026-10-28')), 7);
  assert.equal(calc.calendarDays(d('2026-03-29'), d('2026-03-29')), 1);
  assert.equal(calc.calendarDays(d('2026-10-25'), d('2026-10-25')), 1);
});

test('weekdaysBetween handles single days', () => {
  assert.equal(calc.weekdaysBetween(d('2026-06-01'), d('2026-06-01')), 1, 'Monday');
  assert.equal(calc.weekdaysBetween(d('2026-06-05'), d('2026-06-05')), 1, 'Friday');
  assert.equal(calc.weekdaysBetween(d('2026-06-06'), d('2026-06-06')), 0, 'Saturday');
  assert.equal(calc.weekdaysBetween(d('2026-06-07'), d('2026-06-07')), 0, 'Sunday');
});

test('weekdaysBetween handles whole and partial weeks', () => {
  assert.equal(calc.weekdaysBetween(d('2026-06-01'), d('2026-06-07')), 5, 'Mon–Sun');
  assert.equal(calc.weekdaysBetween(d('2026-06-01'), d('2026-06-05')), 5, 'Mon–Fri');
  assert.equal(calc.weekdaysBetween(d('2026-06-06'), d('2026-06-07')), 0, 'Sat–Sun');
  assert.equal(calc.weekdaysBetween(d('2026-06-05'), d('2026-06-08')), 2, 'Fri–Mon');
  assert.equal(calc.weekdaysBetween(d('2026-06-01'), d('2026-06-14')), 10, 'two weeks');
});

test('weekdaysBetween handles months, years and leap years', () => {
  assert.equal(calc.weekdaysBetween(d('2026-06-01'), d('2026-06-30')), 22, 'June 2026');
  assert.equal(calc.weekdaysBetween(d('2026-01-01'), d('2026-12-31')), 261, '2026');
  assert.equal(calc.weekdaysBetween(d('2024-01-01'), d('2024-12-31')), 262, '2024');
  assert.equal(calc.weekdaysBetween(d('2024-02-01'), d('2024-02-29')), 21, 'Feb 2024');
  assert.equal(calc.weekdaysBetween(d('2026-12-28'), d('2027-01-08')), 10, 'year end');
});

test('weekdaysBetween is unaffected by DST changes', () => {
  assert.equal(calc.weekdaysBetween(d('2026-03-25'), d('2026-04-01')), 6);
  assert.equal(calc.weekdaysBetween(d('2026-10-22'), d('2026-10-28')), 5);
});

test('weekdaysBetween starting on each day of the week', () => {
  // a 7-day window always contains exactly 5 weekdays, wherever it starts
  ['2026-06-01', '2026-06-02', '2026-06-03', '2026-06-04',
   '2026-06-05', '2026-06-06', '2026-06-07'].forEach((iso) => {
    const start = d(iso);
    const end = new Date(start.getTime() + 6 * calc.DAY_MS);
    assert.equal(calc.weekdaysBetween(start, end), 5, 'week from ' + iso);
  });
});

test('weekdaysBetween agrees with a brute-force day-by-day count', () => {
  // 400 windows of assorted lengths, checked against the naive implementation
  const origin = d('2026-01-01');
  for (let offset = 0; offset < 40; offset++) {
    for (let length = 1; length <= 10; length++) {
      const start = new Date(origin.getTime() + offset * 9 * calc.DAY_MS);
      const end = new Date(start.getTime() + (length * 7 - 3) * calc.DAY_MS);
      let brute = 0;
      for (let t = start.getTime(); t <= end.getTime(); t += calc.DAY_MS) {
        if (!calc.isWeekend(new Date(t))) brute++;
      }
      assert.equal(calc.weekdaysBetween(start, end), brute,
        calc.toIsoDate(start) + ' → ' + calc.toIsoDate(end));
    }
  }
});

test('workingDays switches on the weekend flag', () => {
  const start = d('2026-06-01'), end = d('2026-06-30');
  assert.equal(calc.workingDays(start, end, false), 22);
  assert.equal(calc.workingDays(start, end, true), 30);
});

/* ── addMonths ──────────────────────────────────────────────────────────── */

test('addMonths clamps to the end of a shorter month', () => {
  const cases = [
    ['2026-11-30', 3, '2027-02-28'],   // Feb is shorter
    ['2027-11-30', 3, '2028-02-29'],   // leap Feb
    ['2026-05-31', 3, '2026-08-31'],   // both 31 days
    ['2026-07-31', 3, '2026-10-31'],
    ['2026-11-30', 1, '2026-12-30'],
    ['2026-01-31', 1, '2026-02-28'],
    ['2024-01-31', 1, '2024-02-29'],
    ['2026-12-15', 3, '2027-03-15'],   // ordinary case, crosses a year
    ['2026-10-31', 4, '2027-02-28']
  ];
  cases.forEach(([from, months, expected]) => {
    assert.equal(calc.toIsoDate(calc.addMonths(d(from), months)), expected,
      from + ' + ' + months + 'm');
  });
});

test('addMonths does not mutate its argument', () => {
  const start = d('2026-07-31');
  calc.addMonths(start, 3);
  assert.equal(calc.toIsoDate(start), '2026-07-31');
});

/* ── Bank holidays ──────────────────────────────────────────────────────── */

// shaped like GOV.UK's bank-holidays.json events
const EVENTS = [
  { date: '2026-12-25', title: 'Christmas Day', notes: '' },
  { date: '2026-12-28', title: 'Boxing Day', notes: 'Substitute day' },
  { date: '2027-01-01', title: 'New Year’s Day', notes: '' },
  { date: '2027-03-26', title: 'Good Friday', notes: '' },
  { date: '2027-03-29', title: 'Easter Monday', notes: '' }
];

test('holidaysInWindow selects only holidays inside the window', () => {
  const found = calc.holidaysInWindow(EVENTS, d('2026-12-28'), d('2027-01-08'), false);
  assert.deepEqual(found.map((h) => h.iso), ['2026-12-28', '2027-01-01']);
});

test('holidaysInWindow includes holidays on the boundary dates', () => {
  const found = calc.holidaysInWindow(EVENTS, d('2026-12-25'), d('2027-01-01'), false);
  assert.deepEqual(found.map((h) => h.iso),
    ['2026-12-25', '2026-12-28', '2027-01-01']);
});

test('holidaysInWindow skips weekend holidays unless weekends count', () => {
  const events = [{ date: '2026-06-06', title: 'Invented Saturday holiday', notes: '' }];
  const window = [d('2026-06-01'), d('2026-06-30')];
  assert.equal(calc.holidaysInWindow(events, window[0], window[1], false).length, 0,
    'not billable anyway, so must not be deducted twice');
  assert.equal(calc.holidaysInWindow(events, window[0], window[1], true).length, 1);
});

test('holidaysInWindow keeps titles and notes, and sorts by date', () => {
  const shuffled = [EVENTS[2], EVENTS[0], EVENTS[1]];
  const found = calc.holidaysInWindow(shuffled, d('2026-12-01'), d('2027-01-31'), false);
  assert.deepEqual(found.map((h) => h.iso),
    ['2026-12-25', '2026-12-28', '2027-01-01']);
  assert.equal(found[1].title, 'Boxing Day');
  assert.equal(found[1].notes, 'Substitute day');
  assert.equal(found[0].notes, '');
});

test('holidaysInWindow copes with missing or malformed input', () => {
  assert.deepEqual(calc.holidaysInWindow(null, d('2026-01-01'), d('2026-12-31'), false), []);
  assert.deepEqual(calc.holidaysInWindow(EVENTS, null, d('2026-12-31'), false), []);
  assert.deepEqual(calc.holidaysInWindow(EVENTS, d('2027-01-01'), d('2026-01-01'), false), [],
    'end before start');
  assert.deepEqual(
    calc.holidaysInWindow([{ title: 'no date' }, { date: 5 }], d('2026-01-01'), d('2026-12-31'), false),
    []);
});

/* ── compute: day rate → total ──────────────────────────────────────────── */

test('rate mode multiplies billable days by the day rate', () => {
  const r = calc.compute({
    start: '2026-06-01', end: '2026-06-30',
    missingDays: 2, holidayCount: 0, mode: 'rate', amount: 850
  });
  assert.equal(r.error, null);
  assert.equal(r.calendar, 30);
  assert.equal(r.working, 22);
  assert.equal(r.billable, 20);
  assert.equal(r.dayRate, 850);
  assert.equal(r.total, 17000);
});

test('rate mode deducts holidays as well as missing days', () => {
  const r = calc.compute({
    start: '2026-06-01', end: '2026-06-30',
    missingDays: 2, holidayCount: 1, mode: 'rate', amount: 850
  });
  assert.equal(r.billable, 19);
  assert.equal(r.total, 16150);
});

test('rate mode handles half days', () => {
  const r = calc.compute({
    start: '2026-06-01', end: '2026-06-30',
    missingDays: 2.5, holidayCount: 0, mode: 'rate', amount: 850
  });
  assert.equal(r.billable, 19.5);
  assert.equal(r.total, 16575);
});

test('rate mode with weekends counted', () => {
  const r = calc.compute({
    start: '2026-06-01', end: '2026-06-30', includeWeekends: true,
    missingDays: 0, holidayCount: 0, mode: 'rate', amount: 500
  });
  assert.equal(r.working, 30);
  assert.equal(r.billable, 30);
  assert.equal(r.total, 15000);
});

test('rate mode allows a zero day rate and zero billable days', () => {
  const free = calc.compute({
    start: '2026-06-01', end: '2026-06-05',
    missingDays: 0, holidayCount: 0, mode: 'rate', amount: 0
  });
  assert.equal(free.error, null);
  assert.equal(free.total, 0);

  const saturday = calc.compute({
    start: '2026-06-06', end: '2026-06-06',
    missingDays: 0, holidayCount: 0, mode: 'rate', amount: 850
  });
  assert.equal(saturday.error, null, 'no billable days is fine in rate mode');
  assert.equal(saturday.billable, 0);
  assert.equal(saturday.total, 0);
});

/* ── compute: total → day rate ──────────────────────────────────────────── */

test('total mode divides the total by billable days', () => {
  const r = calc.compute({
    start: '2026-06-01', end: '2026-06-30',
    missingDays: 2, holidayCount: 0, mode: 'total', amount: 17000
  });
  assert.equal(r.error, null);
  assert.equal(r.billable, 20);
  assert.equal(r.total, 17000);
  assert.equal(r.dayRate, 850);
});

test('total mode returns the exact quotient, unrounded', () => {
  const r = calc.compute({
    start: '2026-06-01', end: '2026-06-30',
    missingDays: 2.5, holidayCount: 0, mode: 'total', amount: 17000
  });
  assert.equal(r.billable, 19.5);
  assert.equal(r.dayRate, 17000 / 19.5);
  assert.ok(Math.abs(r.dayRate - 871.7948717948718) < 1e-9);
});

test('total mode refuses to divide by zero billable days', () => {
  const r = calc.compute({
    start: '2026-06-06', end: '2026-06-07',      // a weekend
    missingDays: 0, holidayCount: 0, mode: 'total', amount: 5000
  });
  assert.equal(r.error, 'no-billable-days');
  assert.equal(r.dayRate, null);
  assert.equal(r.working, 0);
});

test('the two modes are inverses of one another', () => {
  const window = { start: '2026-06-01', end: '2026-06-30', missingDays: 3, holidayCount: 1 };
  const forward = calc.compute(Object.assign({}, window, { mode: 'rate', amount: 725 }));
  const back = calc.compute(Object.assign({}, window, { mode: 'total', amount: forward.total }));
  assert.equal(back.dayRate, 725);
  assert.equal(back.billable, forward.billable);
});

/* ── compute: errors and edge cases ─────────────────────────────────────── */

test('compute reports invalid or missing dates', () => {
  [{}, { start: '2026-06-01' }, { end: '2026-06-30' },
   { start: 'nonsense', end: '2026-06-30' },
   { start: '2026-02-31', end: '2026-06-30' }].forEach((input) => {
    const r = calc.compute(Object.assign({ mode: 'rate', amount: 100 }, input));
    assert.equal(r.error, 'invalid-dates', JSON.stringify(input));
    assert.equal(r.billable, null);
  });
  assert.equal(calc.compute().error, 'invalid-dates', 'no argument at all');
});

test('compute reports an end date before the start date', () => {
  const r = calc.compute({
    start: '2026-06-30', end: '2026-06-01', mode: 'rate', amount: 100
  });
  assert.equal(r.error, 'end-before-start');
  assert.equal(r.billable, null);
});

test('a single-day window is valid', () => {
  const r = calc.compute({
    start: '2026-06-01', end: '2026-06-01',
    missingDays: 0, holidayCount: 0, mode: 'rate', amount: 900
  });
  assert.equal(r.error, null);
  assert.equal(r.calendar, 1);
  assert.equal(r.working, 1);
  assert.equal(r.total, 900);
});

test('compute reports deductions exceeding the working days', () => {
  const r = calc.compute({
    start: '2026-06-01', end: '2026-06-05',       // 5 working days
    missingDays: 9, holidayCount: 0, mode: 'rate', amount: 100
  });
  assert.equal(r.error, 'deductions-exceed-working');
  assert.equal(r.billable, 0, 'clamped, never negative');
  assert.equal(r.working, 5);

  const combined = calc.compute({
    start: '2026-06-01', end: '2026-06-05',
    missingDays: 3, holidayCount: 3, mode: 'rate', amount: 100
  });
  assert.equal(combined.error, 'deductions-exceed-working',
    'missing and holidays are counted together');
});

test('deductions exactly equal to the working days is not an error', () => {
  const r = calc.compute({
    start: '2026-06-01', end: '2026-06-05',
    missingDays: 4, holidayCount: 1, mode: 'rate', amount: 100
  });
  assert.equal(r.error, null);
  assert.equal(r.billable, 0);
  assert.equal(r.total, 0);
});

test('compute reports a missing amount, but still returns the day counts', () => {
  ['', null, undefined, 'abc', NaN].forEach((amount) => {
    const r = calc.compute({
      start: '2026-06-01', end: '2026-06-30',
      missingDays: 2, holidayCount: 0, mode: 'rate', amount: amount
    });
    assert.equal(r.error, 'no-amount', JSON.stringify(String(amount)));
    assert.equal(r.billable, 20, 'breakdown is still usable');
    assert.equal(r.total, null);
  });
});

test('compute rejects a negative amount', () => {
  const r = calc.compute({
    start: '2026-06-01', end: '2026-06-30', mode: 'rate', amount: -500
  });
  assert.equal(r.error, 'no-amount');
});

test('compute rejects a non-finite amount', () => {
  [Infinity, -Infinity].forEach((amount) => {
    const r = calc.compute({
      start: '2026-06-01', end: '2026-06-30', mode: 'rate', amount: amount
    });
    assert.equal(r.error, 'no-amount', String(amount));
  });
});

test('negative or junk day counts are treated as zero', () => {
  const r = calc.compute({
    start: '2026-06-01', end: '2026-06-30',
    missingDays: -5, holidayCount: 'abc', mode: 'rate', amount: 100
  });
  assert.equal(r.error, null);
  assert.equal(r.missing, 0);
  assert.equal(r.holidays, 0);
  assert.equal(r.billable, 22, 'never inflates the billable total');
});

test('compute defaults to rate mode when the mode is unrecognised', () => {
  const r = calc.compute({
    start: '2026-06-01', end: '2026-06-30',
    missingDays: 2, mode: 'something-else', amount: 850
  });
  assert.equal(r.error, null);
  assert.equal(r.total, 17000, 'treated as a day rate');
});

test('compute accepts Date objects as well as ISO strings', () => {
  const r = calc.compute({
    start: d('2026-06-01'), end: d('2026-06-30'),
    missingDays: 2, holidayCount: 0, mode: 'rate', amount: 850
  });
  assert.equal(r.error, null);
  assert.equal(r.total, 17000);
});

/* ── End-to-end: holidays feeding the calculation ───────────────────────── */

test('holidays found in a window flow into the billable total', () => {
  const start = d('2027-03-22'), end = d('2027-04-02');     // 10 weekdays
  const holidays = calc.holidaysInWindow(EVENTS, start, end, false);
  assert.deepEqual(holidays.map((h) => h.title), ['Good Friday', 'Easter Monday']);

  const r = calc.compute({
    start: start, end: end, missingDays: 0,
    holidayCount: holidays.length, mode: 'rate', amount: 1000
  });
  assert.equal(r.working, 10);
  assert.equal(r.holidays, 2);
  assert.equal(r.billable, 8);
  assert.equal(r.total, 8000);
});

test('un-ticking a holiday adds a day back', () => {
  const start = d('2027-03-22'), end = d('2027-04-02');
  const holidays = calc.holidaysInWindow(EVENTS, start, end, false);
  const excluded = new Set(['2027-03-26']);                  // "I will work Good Friday"
  const kept = holidays.filter((h) => !excluded.has(h.iso));

  const r = calc.compute({
    start: start, end: end, missingDays: 0,
    holidayCount: kept.length, mode: 'rate', amount: 1000
  });
  assert.equal(r.holidays, 1);
  assert.equal(r.billable, 9);
  assert.equal(r.total, 9000);
});
