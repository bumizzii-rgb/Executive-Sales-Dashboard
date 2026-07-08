# UI Design System

Design tokens, typography, color system, and accessibility standards for the Executive Sales Dashboard. Expands [ARCHITECTURE.md §7](ARCHITECTURE.md#7-uiux-structure). Component-level conventions (how components are built/composed) live in [COMPONENT_GUIDELINES.md](COMPONENT_GUIDELINES.md) — this doc owns the *tokens and visual rules* those components consume.

The palette below is a **validated brand-neutral placeholder** (colorblind-safety and contrast checked). Swap the hex values for actual brand colors when available — the roles, structure, and rules stay the same.

---

## 1. Design principles

1. **Token-driven, not hardcoded.** Every color, spacing, and radius value comes from a named token. No component defines its own hex or magic pixel value.
2. **Dark mode is a first-class selected mode**, not an automatic CSS filter flip — its own token values, validated against the dark surface.
3. **Identity is never color-alone.** Legends, direct labels, and icons carry meaning alongside color, for colorblind and print/forced-colors accessibility.
4. **Same components, different data scope.** Role-based views (§7.3 of ARCHITECTURE.md) reuse one visual system — there is no separate "executive theme" vs "rep theme."

---

## 2. Color tokens

### 2.1 Chart chrome & ink (UI-wide, not just charts)

| Role | Light | Dark |
|---|---|---|
| Chart/card surface | `#fcfcfb` | `#1a1a19` |
| Page plane (background) | `#f9f9f7` | `#0d0d0d` |
| Primary ink (text) | `#0b0b0b` | `#ffffff` |
| Secondary ink | `#52514e` | `#c3c2b7` |
| Muted ink (axis/labels/placeholders) | `#898781` | `#898781` |
| Gridline (hairline) | `#e1e0d9` | `#2c2c2a` |
| Baseline / axis line | `#c3c2b7` | `#383835` |
| Border (hairline ring) | `rgba(11,11,11,0.10)` | `rgba(255,255,255,0.10)` |

### 2.2 Categorical palette (fixed order — never cycled or reassigned)

Used for series identity: rep comparisons, region breakdowns, product categories.

| Slot | Hue | Light | Dark |
|---|---|---|---|
| 1 | blue | `#2a78d6` | `#3987e5` |
| 2 | aqua | `#1baf7a` | `#199e70` |
| 3 | yellow | `#eda100` | `#c98500` |
| 4 | green | `#008300` | `#008300` |
| 5 | violet | `#4a3aa7` | `#9085e9` |
| 6 | red | `#e34948` | `#e66767` |
| 7 | magenta | `#e87ba4` | `#d55181` |
| 8 | orange | `#eb6834` | `#d95926` |

Rule: assign hues in this fixed order per category — a filter that removes a series must never repaint the remaining ones with new colors. A 9th+ series folds into "Other," not a generated 9th hue. Slots 2/3/7 (aqua, yellow, magenta) fall below 3:1 contrast on the light surface — always pair them with a visible direct label or legend, never color alone.

### 2.3 Sequential hue (magnitude — heatmaps, intensity scales)

Single hue, light→dark, blue:

| Step | Hex | Step | Hex | Step | Hex | Step | Hex |
|---|---|---|---|---|---|---|---|
| 100 | `#cde2fb` | 250 | `#86b6ef` | 400 | `#3987e5` | 550 | `#1c5cab` |
| 150 | `#b7d3f6` | 300 | `#6da7ec` | 450 | `#2a78d6` | 600 | `#184f95` |
| 200 | `#9ec5f4` | 350 | `#5598e7` | 500 | `#256abf` | 650 | `#104281` |
| | | | | | | 700 | `#0d366b` |

For **ordinal** scales (discrete ordered — e.g. pipeline funnel stages), the step nearest the surface must clear 2:1 contrast: no lighter than step 250 on light, no darker than step 600 on dark.

### 2.4 Diverging pair (polarity — variance vs target, YoY change)

Blue ↔ red, neutral gray midpoint (light `#f0efec`, dark `#383835`), equal step count per arm. Never a hue at the midpoint — it must read as "nothing happened."

### 2.5 Status palette (fixed — reserved, never reused as a categorical slot)

| Role | Hex | Light contrast | Dark contrast |
|---|---|---|---|
| good | `#0ca30c` | 3.27 | 5.19 |
| warning | `#fab219` | 1.79 | 9.49 |
| serious | `#ec835a` | 2.57 | 6.60 |
| critical | `#d03b3b` | 4.68 | 3.62 |

`warning` and `serious` are sub-3:1 on light by design — always ship with an icon + label, never color alone. Used for import status (`completed`/`partial`/`failed`), attainment flags (on-track/at-risk/behind), never for chart series identity.

### 2.6 Texture fill (accessibility channel)

One hand-drawn "Lines" fill at 45°/135°, tone-on-tone. Reserved for the colorblind-accessibility setting, print, and `forced-colors` mode — never decorative, never on by default.

---

## 3. Typography

- Typeface: system sans stack — `system-ui, -apple-system, "Segoe UI", sans-serif`. No serif/display face anywhere, including hero KPI numbers.
- Numeric figures: proportional by default; use `font-variant-numeric: tabular-nums` only where values must align vertically (data tables, axis ticks).

| Token | Size | Weight | Use |
|---|---|---|---|
| `text-display` | 32px | 600 | Hero KPI numbers |
| `text-h1` | 24px | 600 | Page titles |
| `text-h2` | 18px | 600 | Section/card headers |
| `text-body` | 14px | 400 | Default UI text |
| `text-body-medium` | 14px | 500 | Emphasized body (table headers) |
| `text-caption` | 12px | 400 | Secondary labels, axis ticks, timestamps |

---

## 4. Spacing & layout

- Base unit: 4px. Scale: `4, 8, 12, 16, 24, 32, 48, 64`.
- Page content max-width: 1440px, centered, with 24px horizontal padding below that breakpoint.
- Card padding: 16px (compact) / 24px (default).
- Grid gap between dashboard cards: 16px.

## 5. Elevation & radius

- Radius: `4px` (inputs, buttons), `8px` (cards), `12px` (modals/dialogs).
- Elevation is border + subtle shadow, not heavy drop-shadow — cards use the `Border` token (§2.1) plus a 1px shadow at 4% opacity. No skeuomorphic depth.

---

## 6. Component states

Every interactive element defines: default, hover, focus-visible, active, disabled, loading, error. Minimum requirements:

- **Focus-visible**: 2px ring using the primary categorical slot (blue), never removed (`outline: none` without a replacement is a bug).
- **Disabled**: 40% opacity + `cursor: not-allowed`, never color-only.
- **Loading**: skeleton matching the final layout's shape — no spinner-in-empty-box causing layout shift.
- **Error**: `critical` status color + icon + inline message text, never a red border alone.

---

## 7. Accessibility standards

- Contrast: body text ≥ 4.5:1, large text/icons ≥ 3:1 against their surface.
- Every chart with ≥2 series has a legend; ≤4 series also get direct labels. A single-series chart needs no legend (the title names it).
- Every chart has a table-view toggle for screen-reader and keyboard-only users.
- Full keyboard navigation: all interactive elements reachable via Tab, dashboards operable without a mouse (filters, drill-downs, table sorting).
- Status/trend indicators pair color with an icon and/or text label (e.g. `TrendBadge` — see [COMPONENT_GUIDELINES.md](COMPONENT_GUIDELINES.md)) — never color-only meaning anywhere in the app.
- Run `scripts/validate_palette.js` (from the dataviz skill) against any palette change before shipping — don't eyeball contrast/colorblind-safety.

---

## 8. Dark mode

- Selected explicitly (user toggle, persisted preference), not purely `prefers-color-scheme`-driven, though it seeds the initial value.
- Every token in §2 has a dark-mode value already defined above — components consume the role (`--surface-1`, `--text-primary`, etc.), never a raw hex, so the mode switch is a single token-swap with no component-level branching.

---

## 9. Filter controls

- Date-range filter: preset rows (today, last 7/30/90 days, month-to-date) with a 16px bold check marking the active selection, ghost-wash hover, custom range behind a hairline divider in the footer.
- Dimension filters (region, team, product category): standard combobox pattern, consistent across every page that filters (§7.2 of ARCHITECTURE.md — filter bar is shared state per page, not re-fetched per component).
