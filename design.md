---
name: Dreamport Software
version: 1.0.0
description: Official design system and brand guidelines for Dreamport Software, optimizing for AI-driven code generation, web development, and marketing materials.
tokens:
  colors:
    primary:
      - name: Deep Space Purple
        value: "#0B001A"
        description: Primary dark canvas background.
      - name: Pure White
        value: "#FFFFFF"
        description: Default text color on dark canvas.
    brand:
      - name: Brand Magenta
        value: "#A83674"
      - name: Neon Green
        value: "#A2B12F"
      - name: Tech Blue
        value: "#256CB4"
      - name: Warm Amber
        value: "#C47C20"
      - name: Steel Slate
        value: "#85A3BA"
    accent:
      - name: Brand Purple
        value: "#9013FE"
        description: >-
          Terminal stop of the Logo Gradient, and used on its own for
          interactive accents — focus rings, selected states, active controls.
          Deliberately outside the brand group: the chevron spectrum is exactly
          five colours and this is not one of them.
    gradient:
      - name: Logo Gradient
        value: "linear-gradient(180deg, #0E011E 0%, #9013FE 100%)"
  typography:
    fonts:
      - name: Montserrat Alternates
        usage: Logo wordmark, hero headings, display titles.
        weights: [300, 400, 500, 600]
      - name: Poppins
        usage: Primary body copy, UI labels, standard headings, and paragraphs.
        weights: [300, 400, 500, 600, 700]
---

# Dreamport Software Design System

*Using this with an AI tool: hand it this whole file. It is the brief — there is
no separate condensed prompt to paste, deliberately. A summary would be a second
copy of these rules to keep in sync, and the copy is what goes stale.*

## 1. Brand & Style Overview
Dreamport Software employs a sleek, dark-themed brand identity centered around a deep space purple background (`#0B001A`). The design language is characterized by a stark contrast between the vast, dark canvas and vibrant, multi-colored chevron (">") ribbon motifs. The overall aesthetic is modern, technical, and slightly futuristic while maintaining approachability through rounded typography.

## 2. Graphic Motifs: The Chevron Ribbons
The core visual identifier for Dreamport Software, aside from the logo, is the nested chevron ribbon graphic. 

### Core Chevron Pattern
A continuous 5-color spectrum intersecting at a right angle (pointing right '>'). 
**Standard Order (Outer to Inner):**
1. Brand Magenta (`#A83674`)
2. Neon Green (`#A2B12F`)
3. Tech Blue (`#256CB4`)
4. Warm Amber (`#C47C20`)
5. Steel Slate (`#85A3BA`)

### Two Layers: Background vs Foreground
Before drawing any ribbon, decide which layer it belongs to. This single choice
governs how it is aligned, and getting it wrong is what makes a layout look
subtly lopsided.

| | **Background** | **Foreground** |
| --- | --- | --- |
| Role | Decorative canvas; sits behind or outside the content | Part of a component's own layout |
| Examples | Corner chevron bundles, viewport-edge breakouts | Footer band, card spine/edge, inline flourish, divider |
| Aligned to | The **viewport** | The **content column** |
| Ends | At least one runs off a screen edge | Flush, deliberate terminations |
| Bleeds off-screen? | Always | **Never** |

A foreground ribbon must share its bounds with the text and panels it sits
beside. A footer band whose right end runs to the screen edge while the footer
text starts at the content column reads as uneven — the eye compares the two
against each other, not against the window.

Conversely, a background bundle constrained to the content column stops looking
like a band passing behind the page and starts looking like an object placed on
it. Background bleeds; foreground aligns.

### Geometry of the Background Ribbons
**Scope:** these rules govern the **background / canvas ribbon motifs** — the
large chevron bundles and breakouts that frame the viewport, headers and cards.
They are strict there, because those bundles read as one continuous folded band.

They do **not** govern small UI flourishes. A `>>>` mark used as a header
eyebrow, list bullet or button affordance is a row of separate chevron glyphs
with deliberate space between them, and that is correct — do not pack it tight.
Keep the arms at 45° and the joins mitred even in flourishes; everything below
about nesting and spacing applies only to the background motifs.

- **45° only.** Every arm runs at exactly 45°, i.e. equal horizontal and vertical
  run (`dx == dy`). In SVG: `M x,y  L x+h,y+h  L x,y+2h`. This makes the apex a
  true 90°. Arms at any other angle look like a generic arrow, not the mark.
- **Tight nesting.** Lines sit almost touching. Perpendicular gap between
  neighbouring lines is **≈ 0.55 × stroke width** — for a 10 stroke, a gap of
  about 5.5. For 45° lines this means stepping each nested apex along x by:

  ```
  x-offset between nested lines = 2.26 × stroke width
  ```

  (2.26 ≈ 1.55 × √2: centre-to-centre perpendicular spacing of 1.55 × stroke,
  projected onto the x axis.) Loose, evenly-spread lines are the single most
  common way this mark gets drawn wrong.
- **Mitre the joins, butt the caps.** `stroke-linejoin: miter` keeps the apex a
  sharp point; a round join visibly blunts it and reads as a soft angle.
  `stroke-linecap: butt` keeps line ends cleanly cut.
- **One chevron, many lines.** In the background motifs a chevron is a *single*
  apex with nested parallel colour lines, never a row of repeated `>` glyphs.
  (`>>>` as a small UI flourish is a separate thing and is fine — see Scope.)
- **Always entering from off-screen.** Every background bundle must have at
  least one end **clipped by an edge of the canvas** — it reads as part of a
  larger band passing behind the page, not as an object sitting on it. A bundle
  floating in open space with both ends visible is wrong; it looks like a stray
  stick. The opposite end may stop freely mid-canvas (that is the intended
  asymmetry), and corner placements bleed off two edges.

  In web layouts the ribbons usually sit inside a centred, max-width wrapper,
  so a fixed offset will *not* keep them off-screen as the window widens. Anchor
  them to the viewport instead — `left: calc(50% - 50vw - <gutter>)` cancels the
  wrapper's centring, and the mirrored negative margin does the same on the
  right. Contain the overflow with `overflow-x: clip` on the **root** element
  (`overflow-x` on `<body>` alone propagates to the viewport and you get a
  horizontal scrollbar; `clip` rather than `hidden` so no scroll container is
  created and `position: sticky` keeps working).
- **Arms long relative to the bundle.** Keep the arm run at roughly **2× the
  total width of the bundle** or more. Below about 1:1 the nested apexes stop
  reading as one mark and start looking like separate arrowheads — which is why
  the nested form does not shrink down to eyebrow size. Use a breakout there.

### Partial Sub-sets & Breakouts (New!)
The ribbons **do not always need to appear together as a complete set of 5**. 
- **Edges and Corners:** Sub-sets (e.g., just *Steel Slate & Magenta* or *Warm Amber & Tech Blue*) can be broken out as straight lines or simpler chevron fragments to frame headers, cards, or corners of the viewport.
- **Single-line version:** the same bundle with the bend removed — two or three
  straight parallel 45° lines, at the same tight spacing. Use this away from the
  primary mark (mid-canvas, opposite corners) so only one apex dominates.
- **Asymmetry:** Let lines overlap or extend to varying lengths. Stagger the
  ends of a bundle rather than cutting them flush.
- **Horizontal/vertical runs:** permitted where a strip is too shallow for a 45°
  diagonal (a footer band, a card edge). Keep the same tight spacing rule,
  measured perpendicular to the lines. These are almost always *foreground*
  elements, so align them to the content column rather than bleeding them.

### Scroll Dynamics & Animation
In digital contexts (web, apps), the ribbon motifs should feel alive. 
- **Scroll-Linked SVG Paths:** Use `stroke-dashoffset` or scale transforms tied to scroll position so the lines subtly extend, contract, or move at different parallax speeds as the user scrolls up and down the page.

## 3. Typography
**Primary Display Font: Montserrat Alternates**
Used exclusively for the logo wordmark and massive, bold hero statements.
- **Weights:** Light (300) for "dreamport", SemiBold (600) for "software".

**Primary UI & Body Font: Poppins**
Used for everything else: section titles, body text, buttons, and navigation. 
- **Weights:** Regular (400) for body, Medium (500) or SemiBold (600) for UI elements and subheadings.

## 4. Logo Assets (Vector Outlined)
*Always use these vector outlines to ensure zero font-dependency issues.*

### Option A: White Outlined Logo (For `#0B001A` Backgrounds)
```xml
<svg width="243px" height="120px" viewBox="0 0 243 120" version="1.1" xmlns="http://www.w3.org/2000/svg">
    <g stroke="none" stroke-width="1" fill="none" fill-rule="evenodd">
        <g transform="translate(0.000000, 26.000000)" fill="#FFFFFF">
            <path id="dreamport" d="M32.549-2.592L34.648-2.592L34.648 28.572L32.591 28.572L32.591 23.406Q31.289 25.968 28.937 27.354Q26.585 28.740 23.602 28.740Q20.537 28.740 18.059 27.312Q15.581 25.884 14.174 23.364Q12.767 20.844 12.767 17.610Q12.767 14.376 14.174 11.835Q15.581 9.294 18.059 7.887Q20.537 6.480 23.602 6.480Q26.543 6.480 28.874 7.866Q31.205 9.252 32.549 11.730L32.549-2.592M23.729 26.850Q26.248 26.850 28.244 25.674Q30.239 24.498 31.394 22.398Q32.549 20.298 32.549 17.610Q32.549 14.922 31.394 12.822Q30.239 10.722 28.244 9.546Q26.248 8.370 23.729 8.370Q21.209 8.370 19.214 9.546Q17.219 10.722 16.064 12.822Q14.909 14.922 14.909 17.610Q14.909 20.298 16.064 22.398Q17.219 24.498 19.214 25.674Q21.209 26.850 23.729 26.850M42.114 11.436Q43.122 9.042 45.264 7.761Q47.406 6.480 50.472 6.480L50.472 8.538L49.968 8.496Q46.314 8.496 44.256 10.785Q42.198 13.074 42.198 17.148L42.198 28.572L40.098 28.572L40.098 6.648L42.114 6.648L42.114 11.436M62.222 26.850Q64.364 26.850 66.191 26.073Q68.017 25.296 69.236 23.784L70.454 25.170Q69.025 26.934 66.883 27.837Q64.742 28.740 62.180 28.740Q58.904 28.740 56.321 27.312Q53.738 25.884 52.288 23.364Q50.840 20.844 50.840 17.610Q50.840 14.376 52.205 11.856Q53.570 9.336 56.005 7.908Q58.442 6.480 61.508 6.480Q64.364 6.480 66.653 7.803Q68.942 9.126 70.306 11.457Q71.672 13.788 71.797 16.686L53.276 20.298Q54.074 23.322 56.468 25.086Q58.861 26.850 62.222 26.850M61.508 8.328Q59.029 8.328 57.056 9.483Q55.082 10.638 53.989 12.717Q52.898 14.796 52.898 17.442Q52.898 17.904 52.982 18.744L69.698 15.468Q69.404 13.494 68.311 11.856Q67.220 10.218 65.456 9.273Q63.692 8.328 61.508 8.328M92.283 6.648L94.383 6.648L94.383 28.572L92.325 28.572L92.325 23.406Q91.023 25.968 88.671 27.354Q86.319 28.740 83.337 28.740Q80.271 28.740 77.793 27.312Q75.315 25.884 73.908 23.364Q72.501 20.844 72.501 17.610Q72.501 14.376 73.908 11.835Q75.315 9.294 77.793 7.887Q80.271 6.480 83.337 6.480Q86.277 6.480 88.608 7.866Q90.939 9.252 92.283 11.730L92.283 6.648M83.463 26.850Q85.983 26.850 87.978 25.674Q89.973 24.498 91.128 22.398Q92.283 20.298 92.283 17.610Q92.283 14.922 91.128 12.822Q89.973 10.722 87.978 9.546Q85.983 8.370 83.463 8.370Q80.943 8.370 78.948 9.546Q76.953 10.722 75.798 12.822Q74.643 14.922 74.643 17.610Q74.643 20.298 75.798 22.398Q76.953 24.498 78.948 25.674Q80.943 26.850 83.463 26.850M127.132 6.480Q131.207 6.480 133.537 8.874Q135.868 11.268 135.868 15.762L135.868 28.572L133.769 28.572L133.769 15.930Q133.769 12.234 131.963 10.302Q130.156 8.370 126.922 8.370Q123.227 8.370 121.064 10.680Q118.900 12.990 118.900 16.896L118.900 28.572L116.800 28.572L116.800 15.930Q116.800 12.234 114.995 10.302Q113.189 8.370 109.954 8.370Q106.258 8.370 104.096 10.680Q101.933 12.990 101.933 16.896L101.933 28.572L99.832 28.572L99.832 6.648L101.849 6.648L101.849 11.352Q102.941 9.042 105.103 7.761Q107.266 6.480 110.248 6.480Q113.231 6.480 115.309 7.824Q117.388 9.168 118.270 11.772Q119.362 9.336 121.694 7.908Q124.025 6.480 127.132 6.480M152.112 6.480Q155.178 6.480 157.656 7.908Q160.134 9.336 161.541 11.856Q162.948 14.376 162.948 17.610Q162.948 20.844 161.541 23.385Q160.134 25.926 157.656 27.333Q155.178 28.740 152.112 28.740Q149.214 28.740 146.862 27.375Q144.510 26.010 143.208 23.574L143.208 36.720L141.108 36.720L141.108 6.648L143.124 6.648L143.124 11.814Q144.426 9.294 146.799 7.887Q149.172 6.480 152.112 6.480M151.986 26.850Q154.506 26.850 156.522 25.674Q158.538 24.498 159.693 22.398Q160.848 20.298 160.848 17.610Q160.848 14.922 159.693 12.822Q158.538 10.722 156.522 9.546Q154.506 8.370 151.986 8.370Q149.466 8.370 147.471 9.546Q145.476 10.722 144.321 12.822Q143.166 14.922 143.166 17.610Q143.166 20.298 144.321 22.398Q145.476 24.498 147.471 25.674Q149.466 26.850 151.986 26.850M174.614 28.740Q171.506 28.740 169.007 27.312Q166.507 25.884 165.079 23.343Q163.651 20.802 163.651 17.610Q163.651 14.418 165.079 11.877Q166.507 9.336 169.007 7.908Q171.506 6.480 174.614 6.480Q177.721 6.480 180.221 7.908Q182.720 9.336 184.148 11.877Q185.576 14.418 185.576 17.610Q185.576 20.802 184.148 23.343Q182.720 25.884 180.221 27.312Q177.721 28.740 174.614 28.740M174.614 26.850Q177.133 26.850 179.129 25.674Q181.124 24.498 182.279 22.398Q183.434 20.298 183.434 17.610Q183.434 14.922 182.279 12.822Q181.124 10.722 179.129 9.546Q177.133 8.370 174.614 8.370Q172.094 8.370 170.099 9.546Q168.103 10.722 166.948 12.822Q165.793 14.922 165.793 17.610Q165.793 20.298 166.948 22.398Q168.103 24.498 170.099 25.674Q172.094 26.850 174.614 26.850M190.689 11.436Q191.697 9.042 193.839 7.761Q195.981 6.480 199.047 6.480L199.047 8.538L198.543 8.496Q194.889 8.496 192.831 10.785Q190.773 13.074 190.773 17.148L190.773 28.572L188.673 28.572L188.673 6.648L190.689 6.648L190.689 11.436M211.133 25.716L212.014 27.186Q211.217 27.942 210.020 28.341Q208.823 28.740 207.521 28.740Q204.665 28.740 203.111 27.165Q201.556 25.590 201.556 22.776L201.556 1.860L203.657 1.860L203.657 6.648L210.629 6.648L210.629 8.454L203.657 8.454L203.657 22.566Q203.657 24.708 204.686 25.821Q205.715 26.934 207.731 26.934Q209.788 26.934 211.133 25.716"></path>
            <path id="software" d="M50.766 63.606Q48.036 63.606 45.432 62.892Q42.828 62.178 41.274 61.086L43.290 57.096Q44.802 58.104 46.923 58.713Q49.044 59.322 51.102 59.322Q55.806 59.322 55.806 56.844Q55.806 55.668 54.609 55.206Q53.412 54.744 50.766 54.324Q47.994 53.904 46.251 53.358Q44.508 52.812 43.227 51.447Q41.946 50.082 41.946 47.646Q41.946 44.454 44.613 42.543Q47.280 40.632 51.816 40.632Q54.126 40.632 56.436 41.157Q58.746 41.682 60.216 42.564L58.200 46.554Q55.344 44.874 51.774 44.874Q49.464 44.874 48.267 45.567Q47.070 46.260 47.070 47.394Q47.070 48.654 48.351 49.179Q49.632 49.704 52.320 50.166Q55.008 50.586 56.730 51.132Q58.452 51.678 59.691 52.980Q60.930 54.282 60.930 56.676Q60.930 59.826 58.200 61.716Q55.470 63.606 50.766 63.606M72.133 63.606Q68.732 63.606 66.002 62.136Q63.272 60.666 61.739 58.041Q60.206 55.416 60.206 52.098Q60.206 48.780 61.739 46.176Q63.272 43.572 66.002 42.102Q68.732 40.632 72.133 40.632Q75.578 40.632 78.308 42.102Q81.038 43.572 82.571 46.176Q84.104 48.780 84.104 52.098Q84.104 55.416 82.571 58.041Q81.038 60.666 78.308 62.136Q75.578 63.606 72.133 63.606M72.133 59.112Q75.032 59.112 76.922 57.180Q78.812 55.248 78.812 52.098Q78.812 48.948 76.922 47.016Q75.032 45.084 72.133 45.084Q69.236 45.084 67.367 47.016Q65.498 48.948 65.498 52.098Q65.498 55.248 67.367 57.180Q69.236 59.112 72.133 59.112M94.173 36.096Q90.855 36.096 90.855 39.708L90.855 41.052L97.029 41.052L97.029 45.252L90.981 45.252L90.981 63.312L85.731 63.312L85.731 39.624Q85.731 36.054 87.831 33.954Q89.931 31.854 93.795 31.854Q96.777 31.854 98.499 33.072L97.029 37.020Q95.769 36.096 94.173 36.096M108.275 58.356L109.745 62.094Q108.821 62.850 107.498 63.228Q106.175 63.606 104.705 63.606Q101.009 63.606 98.993 61.674Q96.977 59.742 96.977 56.046L96.977 35.928L102.227 35.928L102.227 41.052L108.233 41.052L108.233 45.252L102.227 45.252L102.227 55.920Q102.227 57.558 103.046 58.419Q103.865 59.280 105.335 59.280Q107.099 59.280 108.275 58.356M139.890 40.884L145.140 40.884L145.140 53.274Q145.140 58.188 142.578 60.897Q140.016 63.606 135.228 63.606Q130.062 63.606 127.794 60.120Q126.618 61.884 124.791 62.745Q122.964 63.606 120.360 63.606Q115.572 63.606 113.031 60.897Q110.490 58.188 110.490 53.274L110.490 40.884L115.740 40.884L115.740 52.812Q115.740 56.004 116.853 57.516Q117.966 59.028 120.402 59.028Q122.838 59.028 124.014 57.495Q125.190 55.962 125.190 52.812L125.190 40.884L130.440 40.884L130.440 52.812Q130.440 55.962 131.616 57.495Q132.792 59.028 135.228 59.028Q137.664 59.028 138.777 57.516Q139.890 56.004 139.890 52.812L139.890 40.884M165.079 40.884L170.329 40.884L170.329 63.312L165.332 63.312L165.332 60.414Q164.030 62.010 162.119 62.808Q160.208 63.606 157.898 63.606Q154.621 63.606 152.038 62.178Q149.456 60.750 148.006 58.146Q146.558 55.542 146.558 52.098Q146.558 48.654 148.006 46.071Q149.456 43.488 152.038 42.060Q154.621 40.632 157.898 40.632Q160.082 40.632 161.909 41.388Q163.736 42.144 165.079 43.614L165.079 40.884M158.486 59.112Q161.383 59.112 163.274 57.180Q165.163 55.248 165.163 52.098Q165.163 48.948 163.274 47.016Q161.383 45.084 158.486 45.084Q155.588 45.084 153.719 47.016Q151.850 48.948 151.850 52.098Q151.850 55.248 153.719 57.180Q155.588 59.112 158.486 59.112M178.803 44.160Q181.071 40.632 186.783 40.632L186.783 45.630Q186.111 45.504 185.565 45.504Q182.499 45.504 180.777 47.289Q179.055 49.074 179.055 52.434L179.055 63.312L173.805 63.312L173.805 40.884L178.803 40.884L178.803 44.160M198.700 59.154Q202.354 59.154 204.790 56.718L207.562 59.952Q206.092 61.758 203.782 62.682Q201.472 63.606 198.574 63.606Q194.878 63.606 192.064 62.136Q189.250 60.666 187.717 58.041Q186.184 55.416 186.184 52.098Q186.184 48.822 187.675 46.197Q189.166 43.572 191.791 42.102Q194.416 40.632 197.734 40.632Q200.884 40.632 203.467 41.997Q206.050 43.362 207.562 45.903Q209.074 48.444 209.074 51.846L191.896 55.206Q192.694 57.138 194.458 58.146Q196.222 59.154 198.700 59.154M197.734 44.832Q194.836 44.832 193.051 46.722Q191.266 48.612 191.266 51.804L191.266 51.846L203.950 49.410Q203.404 47.352 201.745 46.092Q200.086 44.832 197.734 44.832"></path>
        </g>
    </g>
</svg>
```

### Option B: Gradient Outlined Logo (For Light Backgrounds)
```xml
<svg width="243px" height="120px" viewBox="0 0 243 120" version="1.1" xmlns="http://www.w3.org/2000/svg">
    <defs>
        <linearGradient x1="50%" y1="0%" x2="50%" y2="100%" id="linearGradient-1">
            <stop stop-color="#0E011E" offset="0%"></stop>
            <stop stop-color="#9013FE" offset="100%"></stop>
        </linearGradient>
    </defs>
    <g stroke="none" stroke-width="1" fill="none" fill-rule="evenodd">
        <g transform="translate(0.000000, 26.000000)" fill="url(#linearGradient-1)">
            <!-- Same paths as Option A -->
        </g>
    </g>
</svg>
```

## 5. Implementing the Tokens
The `tokens` block in the frontmatter is the single source of truth for colour
and type. Generate framework config from it — a Tailwind theme, CSS custom
properties, SCSS variables, iOS/Android palettes — rather than transcribing the
values into this document a second time. Every colour and font needed to build
with this system is in that block; nothing about the palette lives only in prose.

The naming convention when generating is `brand-<name in kebab-case>`, so
*Deep Space Purple* → `brand-dark` for the canvas, *Brand Magenta* →
`brand-magenta`, and so on. Display type is *Montserrat Alternates*, body and UI
type is *Poppins*, per each font's `usage` field.

