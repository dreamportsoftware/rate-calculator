# Rate Calculator

A single-page day rate calculator, styled to the Dreamport Software design
system (`design.md`). Enter an engagement window, subtract the days that won't
be worked, then pin **either** the day rate **or** the total — the other side is
derived.

No build step, no framework, and zero npm dependencies:

| File | Purpose |
| --- | --- |
| `index.html` | Markup, logo SVG, chevron ribbon graphics |
| `styles.css` | Brand tokens, layout, components |
| `calc.js` | Pure calculation logic — no DOM, fully tested |
| `app.js` | UI layer: holiday fetch, form wiring, rendering, ribbons |
| `test.js` | Test suite for `calc.js` |
| `server.js` | Small static dev server (Node built-ins only) |

## Running it

```bash
npm run dev
```

Then open <http://localhost:4173>. Pass a different port with
`npm run dev -- 8080`.

Nothing to install — `server.js` uses only Node built-ins. If you'd prefer hot
reload, `npx vite` serves this directory as-is; the page loads its scripts with
plain `<script>` tags, so no config is needed.

Opening `index.html` directly off disk mostly works, but serve it over HTTP if
the bank holiday list fails to load — some browsers refuse cross-origin fetches
from a `file://` page.

## Tests

```bash
npm test
```

41 tests over `calc.js` using the built-in `node --test` runner: local-date
parsing (including rejection of `2026-02-31`), inclusive day counts, weekday
counting across DST boundaries, leap years and year ends, month-end clamping,
holiday selection, both calculation directions, and every error path. The
weekday formula is also cross-checked against a brute-force day-by-day count
over 400 windows.

`npm run test:watch` re-runs on save.

All arithmetic lives in `calc.js` precisely so it can be tested without a
browser; `app.js` only reads the form, calls `RateCalc.compute()`, and renders.

## How the numbers work

1. **Calendar days** — start and end dates inclusive.
2. **Working days** — Mon–Fri by default. Tick *count weekends as working days*
   for shift or retainer patterns, and every calendar day counts instead.
3. **Public holidays** — bank holidays for the selected nation that fall inside
   the window and land on a day that would otherwise have been billable. Each
   one is listed and ticked by default; untick any that will actually be worked.
   A holiday falling on a weekend is ignored unless weekends are being counted,
   since it was never in the working-day total.
4. **Missing days** — leave, appointments, anything else non-billable. Accepts
   half days (steps of 0.5).
5. **Billable days** = working days − public holidays − missing days.
6. Then either `total = billable × day rate`, or `day rate = total ÷ billable`.

Derived day rates are the exact division, not rounded to a tidy number. Figures
display to two decimal places.

### Bank holiday data

Fetched live from GOV.UK on every page load:

```
https://www.gov.uk/bank-holidays.json
```

This is the official dataset and covers England & Wales, Scotland and Northern
Ireland — the three nations differ, so pick the right one. GOV.UK publishes a
rolling window (currently 2019–2028); if the selected dates run past the end of
it, the calculator says so rather than quietly reporting zero holidays.

Because the data is fetched at runtime, substitute days and any newly announced
one-off holidays appear without a code change. The trade-off is a network
dependency: if the request fails the calculator keeps working, shows a warning,
and excludes no holidays — add them to *missing days* by hand in that case.

## Notes

- Fonts (Montserrat Alternates, Poppins) load from Google Fonts. If the office
  network blocks that, the page falls back to a system sans-serif.
- Nothing is stored or sent anywhere. All calculation is local; the only
  outbound requests are the fonts and the GOV.UK holiday list.
- Ribbon graphics extend as the page scrolls via `stroke-dashoffset`, and
  respect `prefers-reduced-motion`.
