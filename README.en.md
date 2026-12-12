<p align="center"><a href="README.md">中文</a> &nbsp;|&nbsp; <b>English</b></p>

<p align="center"><img width="100%" src="docs/hero.en.webp" alt="PV Engineering Toolbox"></p>

A collection of offline calculators for PV and battery-storage engineering: **8 categories, 56 calculators**, covering module selection, structural loads, electrical checks and economics end to end. Pure front end — every input and result stays on your machine. No network calls, no uploads, no account.

> [!NOTE]
> This is a **preliminary-sizing tool**. It gives you the order of magnitude, the governing limits and the risk points of a project in about ten minutes. It is not a construction-drawing calculation package and does not replace design-office software or manufacturer selection tools. Each calculator states its own assumptions and limits of applicability at the bottom of the page.

---

## Contents

- [Interface](#interface)
- [Why this exists](#why-this-exists)
- [Three ways to run it](#three-ways-to-run-it)
- [Controls and shortcuts](#controls-and-shortcuts)
- [Calculator list (56)](#calculator-list-56)
- [Three typical workflows](#three-typical-workflows)
- [Scope, references and limits](#scope-references-and-limits)
- [Implementation](#implementation)
- [Build from source](#build-from-source)
- [FAQ](#faq)
- [Changelog](#changelog)
- [License](#license)

---

## Interface

<p align="center"><img width="100%" src="docs/screenshot-home.en.webp" alt="Home"></p>

<p align="center"><sub>Home: eight categories, one line of scope each — expand one to see its calculators. The four counters are categories, tools, favourites, and how many shared parameters are already populated</sub></p>

<p align="center"><img width="100%" src="docs/screenshot-calculator.en.webp" alt="Calculator page"></p>

<p align="center"><sub>A calculator page: a continuous form on the left, the verdict strip, chart and itemised results on the right. The bar chart lays out neighbouring standard sections at once — 6 mm² lands inside the 2 % target line, so it is the recommended section</sub></p>

<table>
<tr>
<td width="50%"><img width="100%" src="docs/screenshot-book.en.webp" alt="Calculation book"></td>
<td width="50%"><img width="100%" src="docs/screenshot-dark.en.webp" alt="Dark theme"></td>
</tr>
<tr>
<td><sub>Calculation book: each calculation is stored as an entry with its inputs, results and a note; reorder, annotate, export Markdown / CSV or print to PDF</sub></td>
<td><sub>Dark theme: 15:1 body contrast, and the neutral chart bars get their own colour token instead of borrowing the border colour</sub></td>
</tr>
</table>

<p align="center"><img width="420" src="docs/screenshot-mobile.en.webp" alt="Mobile layout"></p>

<p align="center"><sub>Single-column layout at 390 px: the category tree becomes a dropdown, touch targets are 32–36 px, no horizontal overflow</sub></p>

---

## Why this exists

Anyone who puts PV proposals together has met these:

- **The same number, computed ten times.** How much fits on this roof, does the purlin hold, what is the voltage drop, when does it pay back — each one means opening the code, an Excel sheet, or last year's file.
- **Excel sheets outlive their authors.** The formula hides in one cell; change a parameter and nothing tells you what else moved, and nobody can say which version is current.
- **The clause is findable, the application is not.** GB 50009 gives you the wind pressure formula — but what μsl to take, how βgz is derived, whether internal pressure stacks, still comes from experience.
- **No way to know you got it wrong.** There is no magnitude check; a result off by ten times still walks calmly to the end.

The approach here: **one calculator answers one question, every input is a number you can look up, and the output is a pass/fail verdict with the reason.** You learn immediately whether the scheme holds and which item blocks it.

Built for proposal engineers, technical support, sales engineering, site technicians, and anyone who has to check someone else's numbers quickly.

---

## Three ways to run it

| Form | File | Use it when | Requires |
|---|---|---|---|
| **Windows desktop app** | `pv-engineering-toolbox-win64.exe` | Daily use, double-click | Win10/11 with the WebView2 runtime |
| **Single-file HTML** | `pv-engineering-toolbox.html` | Send to a colleague, carry on a USB stick, drop on a share | Any modern browser |
| **Source** | `webapp/` | You want to change formulas or add calculators | Node.js 18+ |

The two builds are identical — same front end. The desktop version is only a WebView2 shell with the HTML embedded in the executable, which is why it opens instantly, needs no installer and no network.

**Download**: take the latest from [Releases](https://github.com/pjyayl/pv-engineering-toolbox/releases/latest); the checksums are in `SHA256SUMS-pv.txt` on the same page.

> [!IMPORTANT]
> The exe is **not code-signed**. SmartScreen will block it once on first launch — click *More info* → *Run anyway*. It is not a virus. If that bothers you, use the HTML build; it is functionally the same.

---

## Controls and shortcuts

**Home**: eight categories, one row each (number / name / one-line scope / count). Expanding a row shows that category's calculators, so you never scroll through all 56. The "shared parameters" counter shows how many cross-calculator values are already filled in — the higher it is, the more intermediate results are available to pull into other pages.

**Sidebar**: collapsible by category. Opening a calculator expands its category automatically and scrolls it into view; clicking *Overview* collapses everything.

**Input column**
- Units are shown once, at the right edge of the field, not repeated in the label
- Out-of-range values raise an amber hint (e.g. μr outside 0–2.0) instead of being accepted silently
- Some fields support **parameter linking**: on the roof-load check you can click "get wk from wind load" and the value is pulled from the other calculator
- Number fields accept typing and arrow-key stepping, and intermediate states like `-` or `1.` are not wiped mid-entry

**Results column**
- A **verdict strip** on top: two to four numbers that matter ("1.64 %", "6 mm²", "97.8 m"), separated by hairlines only
- **Itemised rows** below: every intermediate quantity and the final verdict on its own line, with a dotted leader between label and value
- Colour carries the verdict: green pass, red fail, amber caution
- Some pages carry a diagram: load distribution, cross-section, bar comparison

**Top bar**
- **Project**: switch projects, each with its own saved inputs; export / import a `.pvproj.json` archive for backup and moving between machines (2 MB import cap)
- **Calculation book**: "add to book" stores the current inputs, key results and a note; reorder, annotate, print / export PDF, or export Markdown / CSV
- **中文 / EN**: full bilingual switch including units (元/年 ↔ CNY/yr)
- **Light / dark**: two palettes; the desktop window title bar follows

**Shortcuts**: `Ctrl+K` search · `Ctrl+P` print this page · `Alt+←` back to overview · `Esc` close drawer / modal

**Formulas and references**: every calculator has a built-in panel listing the core formulas, what each symbol means, and the governing code (GB 50009, GB 55001-2021, GB 50797, IEC 61215, DL/T 5222 and so on).

**Where the data lives**: everything is in browser localStorage — close and reopen and your inputs are still there, nothing is uploaded. Clearing browser data loses it, so export `.pvproj.json` for anything you care about. The calculation book caps at 200 entries per project so it cannot grow until the storage quota silently drops writes. The desktop build keeps the WebView2 cache and project data in `%LOCALAPPDATA%\PVEngineeringToolbox\WebView2` — nothing is written to the desktop or the program directory.

---

## Calculator list (56)

The "basis" column is the code or mechanics behind each model; where it is simplified, the calculator's own footer says so.

### 01 Array & Mounting Design (7)

| Calculator | Answers | Main inputs | Output |
|---|---|---|---|
| Row Spacing | Minimum pitch so the front row does not shade the back row between 09:00 and 15:00 in winter | Latitude, module length, tilt, winter-solstice solar altitude | Minimum pitch, GCR, capacity per unit area |
| Ballast Weight | Counterweight needed against wind uplift on a flat roof | Basic wind pressure, shape coefficient, module area, self-weight, friction, safety factor | Required ballast kg/m², total ballast, sliding check |
| String Sizing | Does string voltage stay inside the MPPT window at temperature extremes | Module Voc/Vmp/temperature coefficients, record low/high, inverter voltage window | Min/max modules per string, recommended length, max strings |
| Optimal Tilt Angle | Tilt from latitude and diffuse fraction | Latitude, diffuse fraction, hemisphere | Recommended tilt, loss versus optimum |
| Shading Length | Shadow length from an obstruction through the day | Obstruction height, solar altitude/azimuth, time window | Shadow length per period, required clearance |
| Plane-of-Array Irradiance | Transposes horizontal irradiation onto the tilted plane, hourly-integrated over the year | Latitude, tilt, azimuth deviation, GHI/DNI, albedo | Annual POA, rear-side POA, tilt gain, beam/diffuse/ground components |
| Single-Axis Tracker | Tracking angle, backtracking and wind stow | Latitude, chord/pitch, axis parameters, time, wind speed | Ideal and actual tracking angle, instantaneous gain, stow verdict |

### 02 Structural Loads (10)

| Calculator | Answers | Main inputs | Output | Basis |
|---|---|---|---|---|
| Wind Load | Characteristic wind pressure on the envelope, internal pressure included | Basic wind pressure, terrain category, height, shape coefficient, **internal pressure Cpi**, gust factor | wk, net pressure (with Cpi), load per module, comparison against rated load | GB 50009-2012 |
| Snow Load | Roof snow pressure including drift at height steps | Basic snow pressure, distribution μr, **step height h** | sk, load per module, drift length 2h | GB 50009-2012 Table 7.2.1 |
| Micro Pile Capacity | Vertical capacity of a small cast-in-place pile | Diameter, length, side/end resistance, b0 layering | Characteristic capacity, number of piles | GB 50007 |
| Color Steel Roof Purlin | Strength and deflection of a metal-roof purlin under added PV load | Purlin section, span, spacing, dead/live/wind load, partial factors | Moment, stress, deflection, anti-slip wind check | GB 50018 |
| Roof Additional Load Check | Added load from the PV system and three load combinations | Module/racking/ballast weight, snow, wind uplift, allowable roof load | Dead load, three design combinations, utilisation, required ballast | GB 50009 |
| Anchor Pull-out Check | Pull-out capacity of chemical or expansion anchors | Anchor size, embedment, concrete grade, edge/spacing, steel grade | Cone failure capacity, steel capacity, design value, safety factor | JGJ 145-2013, ETAG 001 |
| Clamp Reaction & Load Distribution | Reaction at each clamp point for clamped mounting | Module size, wind/snow load, clamp positions, rail spacing, portrait/landscape | Reaction per clamp, rail line load, bearing stress, glass span stress | Static distribution + plate theory |
| Multi-span Continuous Purlin | Internal forces and deflection of a 3–6 span continuous purlin | Number of spans, span, spacing, loads | Support moment coefficients, max stress, deflection ratio | Three-moment equation |
| Screw Pile Capacity | Uplift/compression capacity of ground-mount screw piles | Shaft/blade geometry, embedment, installation torque, soil parameters | Torque method and blade method limits, governing value, safety factor | Torque correlation + blade bearing |
| Racking Seismic Quick Check | Horizontal action on racking under the design earthquake | Intensity, site class, module count and weight, anchorage capacity | Base shear, overturning moment, shear demand per anchor | GB 50011 base shear method |

### 03 Electrical Load & Cabling (14)

| Calculator | Answers | Main inputs | Output | Basis |
|---|---|---|---|---|
| Cable Drop & Ampacity | Voltage drop, derated ampacity and **short-circuit thermal withstand** for DC/AC circuits | System type, conductor material, current, length, section, installation method, ambient temperature, Ik, t | Drop percentage, derated ampacity, minimum thermal section, recommended section | GB 50054, IEC 60364 |
| Grounding Resistance | Resistance of vertical or horizontal electrodes | Soil resistivity, electrode length/diameter/count, depth | Single and parallel resistance, number of electrodes required | GB 50057 |
| Panel Board Load | Demand-factor load and current | Circuit powers, demand factors, power factor | Load in kW/kVA, design current, suggested breaker | GB 50054 |
| Transformer Sizing | Transformer rating, loading, annual losses and cost | Design load, power factor, diversity, no-load/load losses, operating hours, **tariff** | Recommended rating, loading, annual loss energy, **annual loss cost** | GB/T 6451 |
| Cable Tray Sizing | Tray width, tiers and **support-span deflection** | Cable schedule, fill ratio, construction live load, **span L, second moment I** | Suggested tray size, fill ratio, total load, mid-span deflection, L/200 verdict | CECS 31 |
| Conduit / Raceway Fill | Fill ratio for multi-conductor runs | Cable list, conduit size | Total area, fill ratio, suggested size | GB 50303 (fill ≤ 40 %) |
| Ribbon / Busbar Sizing | Current carrying and temperature rise in module ribbon | Current, material, allowable rise, ambient | Minimum section, actual temperature rise | IEC 61215 related |
| Short-Circuit Thermal Withstand | Permissible conductor temperature during a fault | Prospective fault current Ik, clearing time t, material/insulation, section | Minimum thermal section S_min, max allowable Ik, verdict | GB 50054: S ≥ √(I²t)/k |
| Upstream / Downstream Discrimination | Selectivity between upstream and downstream devices | Ratings, trip curves, fault current, breaker/fuse combination | Current discrimination, suggested upstream rating | GB 50054, IEC 60947 |
| Lightning Protection Zone | Protection radius by the rolling-sphere method | Rolling sphere radius (30/45/60 m), mast height, protected height, horizontal distance | Radius r₀/rx, coverage verdict, minimum mast height | GB 50057-2010 Annex D |
| Inverter Sizing Check | Does DC input and MPPT capability fit the array | DC capacity, AC rating, max DC input, MPPT window/count, string parameters, bifacial gain | DC/AC ratio, DC headroom, string voltage, per-input Isc/Imp, unit count | GB/T 19964, IEC 62109 |
| Step & Touch Voltage | Human safety under fault current | Soil resistivity, fault current into earth, surface treatment, clearing time, grid spacing/depth | GPR, step/touch voltage peaks, tolerable limits, safety verdict | IEEE 80, GB/T 50065 |
| Inverter Efficiency & Reactive Capability | Load-dependent efficiency and reactive headroom | Rated capacity, efficiency points, active/DC input, target PF | Efficiency at load, Qmax, achievable PF, margin | Apparent-power circle constraint |
| PV DC Protection Selection | String fuses, SPD and DC isolator selection | Voc/Isc, parallel strings, record low temperature, candidate ratings | Fuse window, required Ucpv, switch category verdict | IEC 62548, IEC 61643-31 |

### 04 Generation & Efficiency (9)

| Calculator | Answers | Main inputs | Output |
|---|---|---|---|
| Annual Generation Estimate | First-year and lifetime energy with a **monthly profile** | Capacity, peak sun hours, PR, degradation, self-consumption share and tariff | First-year energy, 25-year total, **monthly table**, peak month, annual revenue |
| Module Degradation | Year-by-year power and energy | First-year degradation, annual degradation, lifetime | Power per year, energy per year, cumulative |
| Module Power (CTM Method) | Module output from cell efficiency | Cell efficiency, cell count, encapsulation loss, temperature coefficient, operating temperature | Module power, efficiency, power per unit area |
| DC/AC Ratio & Clipping Loss | Clipping loss and energy gain from DC oversizing | DC capacity, inverter capacity, peak sun hours | DC/AC ratio, clipping percentage, annual energy, AC full-load hours |
| PR Loss Breakdown | System efficiency from cascaded losses | Temperature/mismatch/wiring/soiling/availability/inverter/transformer/degradation losses | System PR, first-year energy, largest loss item |
| Footing Concrete Volume | Concrete to order for racking foundations | Foundation type (stepped pad / pile core / ballast block), dimensions, count, density, wastage | Volume per foundation, total volume with wastage, total weight |
| Module Temperature & Operating Power | Cell temperature and actual power | Ambient temperature, POA, wind speed, temperature model, γ, incidence angle | Operating temperature, operating power, temperature loss |
| Hourly Yield Simulation (8760) | Hourly energy over a full year and self-consumption rate | Latitude/tilt, annual GHI/DNI, capacity/inverter, efficiency curve, load shape | Annual energy, simulated PR, clipping/export loss, self-consumption, monthly table |
| Single-Diode I-V & Hotspot | I-V at any condition and shading loss | Four nameplate points, irradiance/temperature, shading fraction, bypass diodes | Voc/Isc/Vmp/Imp/Pmp, shading loss, hot-spot rise |

### 05 Area & Material Estimate (4)

| Calculator | Answers | Main inputs | Output |
|---|---|---|---|
| Module Area & Power Density | Module size and power per unit area | Module power, dimensions, efficiency | Module area, W/m², area per MW |
| Site Layout Capacity | Capacity from site or roof area, with a **usable factor** | Site area, module area, GCR, **usable fraction** | Effective area, module count, capacity, inverter/transformer configuration |
| Array Layout Dimensions | Overall array size and land take | Module count, rows, pitch, tilt | Array length/width, total footprint, GCR |
| Steel Mount Weight & Cost | Racking steel quantity and cost indicator | Section list, mass per metre, unit price, **galvanising allowance** | Total length, net weight, weight with galvanising, kg/kWp, cost per kWp |

### 06 Carbon Emissions (1)

| Calculator | Answers | Main inputs | Output |
|---|---|---|---|
| Carbon Reduction | Lifetime CO₂ avoided, including **green-certificate revenue** | Annual energy, grid emission factor, lifetime, degradation, **certificate price and eligible share** | Annual reduction, lifetime reduction, equivalent trees/coal, **annual certificate revenue** |

### 07 Energy Storage (9)

| Calculator | Answers | Main inputs | Output |
|---|---|---|---|
| Off-grid Battery Capacity | Bank sizing for a stand-alone system | Daily consumption, days of autonomy, depth of discharge, system voltage, efficiency | Required capacity in kWh/Ah, series/parallel count, cell count |
| Off-grid Array Sizing | Array matching for an off-grid system | Daily consumption, peak sun hours, system efficiency, bank capacity | Required array, module count, charge-rate check |
| Battery Cycle Life & Degradation | Cycle life and annual fade | Chemistry, DoD, cycles per year, evaluation horizon | Cycle life at that DoD, service years, annual fade |
| Storage Dispatch & Arbitrage | Hourly charge/discharge against a time-of-use tariff | Capacity/power, DoD, charge/discharge efficiency, peak/flat/valley windows, initial SOC | Daily/annual arbitrage, equivalent cycles, actual DoD, hours at SOC floor |
| Storage PCS Sizing | Single-unit and paralleled PCS configuration | Capacity, target discharge duration, unit power, grid limit | Required power, unit count, actual duration, grid-compliance verdict |
| Demand Shaving Sizing | Peak-shaving power and capacity | Peak/target demand, peak window length, demand tariff, ratchet | Power to shave, capacity required, annual saving, payback |
| Auxiliary Consumption & Net RTE | Standby/HVAC/auxiliary draw | Standby power, HVAC power and duty cycle, throughput | Annual auxiliary energy and cost, net round-trip efficiency |
| Backup Runtime | Runtime forwards and backwards | Capacity, load, DoD, reserve margin, target duration | Usable energy, runtime, capacity required |
| ESS Container Footprint | Number of containers and site area | Standard presets, total capacity, spacing, roads, single/double row | Unit count, installed capacity, equipment area, total footprint, area per MWh |

### 08 Economics & Returns (2)

| Calculator | Answers | Main inputs | Output |
|---|---|---|---|
| Cash Flow / IRR / LCOE | Lifetime cash flow, IRR and levelised cost | Capacity, unit capex, annual energy, tariff/subsidy, O&M, discount rate, lifetime | **IRR, NPV, discounted payback, LCOE**, year-by-year table |
| C&I Storage Economics | Peak-valley arbitrage plus demand-charge savings | Capacity, power, spread, cycles, efficiency, demand tariff, unit capex | Daily/annual arbitrage, demand saving, **payback, IRR, LCOS** |

---

## Three typical workflows

### 1. C&I rooftop, one order-of-magnitude proposal in a day

1. **Layout capacity estimate** — roof area and usable fraction (skylights, fire access) → capacity
2. **Row spacing** — pitch and GCR, to see whether the roof actually holds it
3. **Roof additional load check** — module/racking weight against the allowable roof load, to see whether ballast must drop or the roof needs strengthening
4. **Wind / snow load** — extreme cases; the wk value links straight into the previous step
5. **Annual generation / PR breakdown** — first-year energy and the monthly profile
6. **Cash flow / IRR / LCOE** — capex and tariff in, payback and IRR out, quotable in the proposal

The whole chain takes about ten minutes — far less than rebuilding the spreadsheet.

### 2. Ground-mount structural self-check

1. **Wind load** — local basic wind pressure, net pressure (set Cpi)
2. **Multi-span purlin** — 3–6 spans, check stress and deflection
3. **Micro pile capacity** — soil parameters to capacity, then pile count
4. **Steel weight & cost** — kg/kWp for the cost estimate

### 3. Storage project economics

1. **Storage dispatch & arbitrage** — tariff windows and SOC constraints, to see what actually gets captured
2. **Demand-charge reduction** — if the project is driven by peak shaving rather than arbitrage, size backwards from the target demand
3. **C&I storage economics** — combine arbitrage and demand savings into payback, IRR and LCOS

---

## Scope, references and limits

### What it does

- **Order-of-magnitude decisions** at proposal stage: can this roof take 1 MW, does the purlin need replacing, is there enough ballast
- **Limit checks** on retrofit projects: will the added load overstress the existing structure
- **Independent verification** — re-derive the numbers in someone else's quote or proposal in ten minutes
- **Commercial indicators** — kg/kWp, cost per W, payback, all in one place

### What it does not do

- **Not a construction-drawing calculation package.** Structural design requires the full GB 50009 load combinations, member checks and detailing; here you get a single-case simplified check
- **Not a substitute for manufacturer software.** Module power, inverter efficiency and racking selection should come from measured data and vendor tools
- **Not a grid-connection study.** Fault current, protection settings and power quality need the utility's own software
- **No full cost estimate.** Steel and racking quantities and indicators only
- **The hourly simulation is synthetic, not measured.** The 8760 module steps a full year from 12 representative days; the weather shape comes from annual totals plus a clear-sky-index relation, not from a local measured TMY. Results are P50 — for P90, de-rate the annual GHI yourself by the local inter-annual spread (±4–8 %)
- **Storage dispatch is rule-based.** Valley charge, peak discharge, flat idle; no price forecasting, no multi-day SOC optimisation, no coupling with demand-charge management

### References

| Code | Used for |
|---|---|
| GB 50009-2012 Load code for the design of building structures | Wind, snow, load combinations |
| GB 50057-2010 Lightning protection | Rolling-sphere zones, grounding |
| GB 50054 Low-voltage distribution | Voltage drop, ampacity, thermal withstand, discrimination |
| GB 50018 Cold-formed thin-walled steel | Metal-roof purlins |
| GB 50007 Foundation design | Micropile capacity |
| JGJ 145-2013 Post-installed anchors in concrete | Anchor capacity |
| GB/T 51368-2019 Building-integrated PV | Roof PV systems |
| GB/T 6451 Oil-immersed transformers | Transformer losses |
| CECS 31 Steel cable tray design | Tray sizing |
| IEC 60364 / IEC 61215 / IEC 62548 | Electrical design, module testing, DC-side protection |

### Known simplifications

1. **Loads are treated as equivalent uniformly distributed loads.** The roof-load summary converts point and line loads to area loads; local concentrations need a separate check
2. **Continuous purlins assume equal spans and constant stiffness.** Unequal spans or tapered sections need a proper model
3. **Clamp reactions use a simply supported plate model.** Glass span stress is conservative and given as a caution, not a hard verdict
4. **Annual Generation is still PR × peak sun hours.** For an hourly basis use the Hourly Yield Simulation; its monthly profile comes from 12 representative days, not a measured local series
5. **Storage arbitrage follows a rule-based dispatch.** Valley charge / peak discharge, no price forecast and no multi-day optimisation; a different real EMS strategy will shift the result
6. **IRR is solved numerically by bisection.** Fine for conventional cash flows; cash flows with multiple sign changes may have more than one IRR
7. **Default values are illustrative** (1000 kWp, 3.2 CNY/W, peak/valley 1.2/0.35 CNY and so on). Change them to your project before trusting any number

---

## Implementation

- **Front end**: React 18 + TypeScript + Vite, no UI framework — all styling is hand-written CSS (~3200 lines)
- **Architecture**: registry pattern. Adding a calculator takes three edits: `modules/<category>/Xxx.tsx`, one entry in `registry.ts`, one mapping in `componentMap.tsx`. Layout code does not change
- **Single-file export**: a custom build script inlines all JS and CSS into one HTML file (~1.12 MB) with zero external requests
- **Desktop shell**: C++ / Win32 + WebView2, assets compiled into the executable (~1.33 MB), loaded from memory at startup
- **Bilingual**: each module keeps a `COPY = { zh, en }` dictionary; units live in `components/units.ts` so English mode never leaks Chinese units
- **Parameter linking**: `state/sharedValues.ts` holds 13 cross-calculator values (wk, capacity, tilt…) in a one-way producer → consumer relation so pages cannot overwrite each other
- **Persistence**: localStorage for projects and inputs, with type validation on read — syntactically valid but wrongly typed data falls back to defaults instead of rendering a blank page

---

## Build from source

```bash
# Single-file HTML
cd webapp
npm install
npm run dev          # hot reload at http://localhost:5173
npx tsc --noEmit     # type check
npm test             # 53 golden-value unit tests
npm run export:html  # writes 完整应用-双击打开.html to the parent directory

# Windows desktop app (needs MSVC + WebView2 SDK)
cd desktop
powershell -ExecutionPolicy Bypass -File build-exe.ps1
```

**Adding a calculator**

1. Create `Xxx.tsx` under `webapp/src/modules/<category>/` (use `NumberField`/`SelectField` from `fields.tsx` and `ResultRow`/`ResultMessage` for output)
2. Add `{ id, title, titleEn, keywords }` to the matching `calcs` array in `modules/registry.ts`
3. Map the `id` to the component in `modules/componentMap.tsx`
4. `npx tsc --noEmit`, then `npm run export:html`

**If you touch the UI**: "add to calculation book" and "copy results" scrape the current page by class name (`.field`, `.result-value-inner`, `.calc-group-label`, `.calcs-subtable-row`, `.results-col`). Renaming or restructuring those nodes makes both buttons silently produce nothing — test them after any layout change.

---

## FAQ

**The exe will not open, or opens blank?**
It needs the WebView2 runtime. Windows 11 ships it; on Windows 10 install the free [WebView2 Runtime](https://developer.microsoft.com/microsoft-edge/webview2/). Or just use the HTML build in any browser.

**Windows says "Windows protected your PC".**
The exe is not code-signed, so SmartScreen blocks any downloaded unsigned binary once. Click *More info* → *Run anyway*. Checksums are published on the Releases page.

**Does any data leave my machine?**
No. The app makes no network requests at all — confirm it in the browser's Network panel. The single-file build does not even load external CSS or JS. Inputs live on your machine; copying the file to someone else does not carry your data.

**Can I print?**
Yes. `Ctrl+P` on a calculator page prints that page; the calculation book prints the whole set. The print stylesheet is tuned: paper white, KPI columns equal-width and never truncated, inputs not squashed.

**My result differs a lot from the design office.**
Check these first: units (kW vs W, kN vs kg), load partial factors, whether basic wind/snow pressure is the local value, terrain category and roughness class. The models here are simplified; systematic differences usually come from inputs, not from the formulas.

**Can I add my own calculators?**
Yes — MIT licence. Four steps above; the registry pattern leaves the layout untouched.

**Does it work on a phone?**
The HTML build opens in a mobile browser — categories become a dropdown, the index goes single-column, touch targets were sized up (see the mobile screenshot above). Complex forms are still more comfortable on a desktop.

---

## Changelog

See [CHANGELOG.md](CHANGELOG.md). Current version **1.1.0** (2026-12-12): interface rebuilt in an engineering-drawing direction, CSP blank-page bug fixed, calculators 37 → 56.

---

## License

MIT License — see [LICENSE](LICENSE). Free to use, modify, distribute and use commercially; keep the copyright notice.

---

<sub>An engineering estimating tool for order-of-magnitude checks at proposal stage. Actual project values must follow local weather data, manufacturer parameters and the reviewing authority. Disagree with a formula? Open an issue and let us get it right together.</sub>
