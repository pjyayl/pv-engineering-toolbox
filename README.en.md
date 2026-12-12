# PV Engineering Toolbox

**English** · [中文](README.md)

A collection of offline calculators for PV and battery-storage engineering: **8 categories, 56 calculators**, covering module selection, structural loads, electrical checks and economics end to end. Pure front end — every input and result stays on your machine. No network calls, no uploads, no account.

> [!NOTE]
> This is a **preliminary-sizing tool**. It gives you the order of magnitude, the governing limits and the risk points of a project in about ten minutes. It is not a construction-drawing calculation package and does not replace design-office software or manufacturer selection tools. Each calculator states its own assumptions and limits of applicability at the bottom of the page.

---

## Contents

- [Why this exists](#why-this-exists)
- [Three ways to run it](#three-ways-to-run-it)
- [Interface](#interface)
- [Calculator list (56)](#calculator-list-56)
- [Three typical workflows](#three-typical-workflows)
- [Scope, references and limits](#scope-references-and-limits)
- [Implementation](#implementation)
- [Building from source](#building-from-source)
- [FAQ](#faq)
- [License](#license)

---

## Why this exists

Anyone who sizes PV systems runs into the same four problems:

- **The same number gets calculated ten times.** How much fits on the roof, is the purlin adequate, what is the voltage drop, when does it pay back — each one means opening a code book, an Excel sheet and an old reference table.
- **Excel files get passed down through three generations.** The formula lives in some cell; change one input and nobody knows what follows. Nobody can say which version is current.
- **The code gives you a formula but not the practice.** GB 50009 has the wind pressure equation, but what do you take for μsl, how do you compute βgz, do you superimpose internal pressure? That still comes from experience.
- **You cannot tell whether you got it wrong.** There is no sanity check on magnitude — a result off by ten times will happily compute to the end.

This toolbox takes the opposite approach: **one calculator, one question. Inputs are real numbers you can look up on site, and the output is a pass/fail judgement with the reason.** You finish a calculation knowing whether the scheme holds and which item governs.

Built for: proposal engineers, technical support, technical sales, site engineers, and anyone who needs to independently verify somebody else's numbers in ten minutes.

---

## Three ways to run it

| Form | File | Use case | Requirements |
|---|---|---|---|
| **Windows desktop app** | `pv-engineering-toolbox-win64.exe` | Daily use, double-click and go | Win10/11 (WebView2 runtime) |
| **Single-file web page** | `pv-engineering-toolbox.html` | Send to a colleague, carry on a USB stick, drop on a share | Any modern browser |
| **Run from source** | `webapp/` | You want to change formulas or add calculators | Node.js 18+ |

Both builds are identical in function — they come from the same front-end bundle. The desktop version is just a WebView2 shell with the HTML compiled into the executable, so it starts instantly, needs no installation and never touches the network.

**Download**: grab the latest from [Releases](https://github.com/pjyayl/pv-engineering-toolbox/releases).

---

## Interface

The layout is a two-column split: navigation on the left, the active calculator on the right.

**Left navigation**
- All 56 calculators listed under 8 categories
- ⭐ Star the ones you use often — they move to the top
- An overview page shows the category and calculator counts
- `Ctrl+K` opens global search: type "wind", "voltage drop" or "IRR" and jump straight there

**Input column**
- Every input is labelled with its unit; out-of-range values raise a yellow warning (e.g. μr outside 0–2.0)
- Some inputs support **parameter linking**: in the roof-load check you can pull `wk` straight from the wind-load calculator instead of retyping it
- Number fields accept typing and arrow-key stepping

**Result column**
- Two to four **KPI cards** on top: the answer that matters, enlarged ("Pass", "Payback 4.9 yr")
- Below them, **detail rows**: every intermediate value and the final verdict on its own line with units
- Colour is the verdict: green = pass, red = fail, yellow = caution
- Some pages include a diagram: load distribution, cross-section, utilisation bar

**Top bar**
- **Projects**: switch between projects; each keeps its own input values, and can be exported / imported as a `.pvproj.json` archive for backup or moving between machines
- **Calculation book**: "Add to book" stores the current inputs, key results and a note; reorder entries, print or export the whole book to PDF, Markdown (.md) or CSV (.csv)
- **中文 / EN**: full interface language switch, units included (元/年 ↔ CNY/yr)
- **Light / Dark**: two palettes; the desktop app also syncs the title bar

**Shortcuts**: `Ctrl+K` search, `Ctrl+P` print the current calculator, `Esc` close the drawer / go back

**Formula & basis**: every calculator has a built-in panel listing the governing equations, the meaning of each parameter and the reference codes (GB 50009, GB 55001-2021, GB 50797, IEC 61215, DL/T 5222 and others).

**Where data lives**: everything is kept in browser local storage. Close the app and your inputs are still there; nothing is uploaded. Clearing browser data wipes it, so export a `.pvproj.json` for anything you care about. The desktop build puts its WebView2 cache and project data under `%LOCALAPPDATA%\PVEngineeringToolbox\WebView2` and never writes temporary files to the desktop or the program folder.

---

## Calculator list (56)

The "Basis" column is the code or mechanics behind the model; any simplification is stated in the calculator's own footer note.

### 01 Array & mounting (7)

| Calculator | What it answers | Main inputs | Output |
|---|---|---|---|
| Row-to-row spacing | Minimum spacing so the front row does not shade the next one between 09:00 and 15:00 in winter | Latitude, module length, tilt, winter-solstice solar altitude | Minimum pitch, GCR, capacity per unit area |
| Ballast weight | Counterweight needed for a ballasted flat-roof mount against wind uplift | Basic wind pressure, shape coefficient, module area, self-weight, friction coefficient, safety factor | Required ballast (kg/m²), total ballast, slip check |
| String sizing | Whether string voltage stays inside the MPPT window at temperature extremes | Module Voc/Vmp and temperature coefficients, record low/high, inverter voltage window | Min/max modules per string, recommended length, max strings |
| Optimal tilt | Recommended tilt from latitude and the diffuse/direct ratio | Latitude, diffuse fraction | Recommended tilt, loss versus true optimum |
| Shadow length | Shadow cast by an obstruction of given height through the day | Obstruction height, solar altitude/azimuth, time window | Shadow length per period, required setback |
| POA irradiance transposition | Horizontal irradiation transposed to the tilted plane (hourly synthesis) | Latitude, tilt, azimuth deviation, GHI/DNI, albedo | Annual POA total, rear POA, tilt gain, beam/diffuse/ground components (HDKR) |
| Single-axis tracker | Tracking angle, backtracking and wind stow | Latitude, chord/pitch, axis params, time, wind | Ideal/achievable angle, instant gain, stow verdict |

### 02 Structural loads (10)

| Calculator | What it answers | Main inputs | Output | Basis |
|---|---|---|---|---|
| Wind load | Design wind pressure on cladding, internal pressure included | Basic wind pressure, terrain roughness, height, shape coefficient, **internal pressure coefficient Cpi**, gust factor | wk, net pressure (with internal pressure), load per module, comparison with rated load | GB 50009-2012 |
| Snow load | Roof snow pressure, including drift at steps | Basic snow pressure, exposure coefficient μr, **height difference h to the adjacent roof** | sk, snow load per module, drift length 2h | GB 50009-2012 Table 7.2.1 |
| Micropile capacity | Vertical bearing capacity of a small-diameter grouted pile | Diameter, length, side and tip resistance by layer, b0 subdivision | Characteristic capacity per pile, number of piles required | GB 50007 |
| Metal-roof purlin check | Strength and deflection of existing purlins under added PV load | Purlin section, span, spacing, dead/live/wind load, partial factors | Moment, stress, deflection, wind component for slip check | GB 50018 |
| Roof load summary & capacity check | Added load on the roof and three load combinations | Module/rail/ballast weight, snow, wind uplift, allowable roof load | Dead load, three design combinations, utilisation, required ballast | GB 50009 |
| Anchor pull-out / shear | Capacity of chemical or mechanical anchors | Anchor size, embedment, concrete strength, edge/interior spacing, steel strength | Concrete cone capacity, steel capacity, design value, safety factor | JGJ 145-2013, ETAG 001 |
| Clamp reaction & load sharing | Reaction at each clamp point for a clamped mount | Module size, wind/snow load, clamp positions, rail spacing | Reaction per clamp, line load on rail, bearing stress, glass span stress | Statics + plate theory |
| Continuous purlin (3–6 spans) | Internal forces and deflection of a multi-span purlin | Number of spans, span, spacing, loads | Support moment coefficients, max stress, deflection ratio | Three-moment equation |
| Screw pile capacity | Uplift/compression of ground-mount piles | Shaft/helix sizes, embedment, install torque, soil params | Torque & helix ultimates, governing value, safety factors | Torque correlation + helix bearing |
| Racking seismic quick check | Horizontal seismic action on racking | Intensity, site class, module mass, anchors | Base shear, overturning, per-anchor shear | GB 50011 base-shear |

### 03 Electrical & cables (14)

| Calculator | What it answers | Main inputs | Output | Basis |
|---|---|---|---|---|
| Cable voltage drop & ampacity | Drop on DC/AC circuits, derated ampacity, **short-circuit thermal withstand** | System type, conductor material, current, length, cross-section, installation method, ambient temperature, Ik, t | Drop (%), derated ampacity, minimum thermal section, recommended size | GB 50054, IEC 60364 |
| Grounding resistance | Resistance of vertical or horizontal electrodes | Soil resistivity, electrode length/diameter/count, burial depth | Single and parallel resistance, number of electrodes needed | GB 50057 |
| Panel demand load | Demand load and current by the utilisation-factor method | Circuit powers, demand factors, power factor | Demand load (kW/kVA), design current, suggested breaker | GB 50054 |
| Transformer sizing & losses | Transformer rating, loading and annual loss cost | Demand load, power factor, simultaneity factor, no-load/load losses, operating hours, **tariff** | Recommended rating, loading, annual losses (kWh), **annual loss cost** | GB/T 6451 |
| Cable tray sizing | Tray width, layers, **support-span deflection** | Cable list, fill ratio, construction live load, **span L, moment of inertia I** | Suggested tray size, fill ratio, total load, mid-span deflection, L/200 check | CECS 31 |
| Conduit / trunking fill | Cross-section and fill for mixed cable sizes | Cable list, conduit size | Total section, fill ratio, recommended conduit | GB 50303 (fill ≤ 40%) |
| Ribbon / busbar sizing | Current carrying and temperature rise of module ribbon | Current, material, allowed temperature rise, ambient | Minimum section, actual temperature rise | IEC 61215 related |
| Short-circuit thermal withstand | Admissible temperature rise during a fault | Prospective fault current Ik, clearing time t, material/insulation, section | Minimum section S_min, max admissible Ik, verdict | GB 50054: S ≥ √(I²t)/k |
| Protection discrimination | Selectivity between upstream and downstream devices | Rated currents, trip curves, fault current | Ratio check, current selectivity, time selectivity, suggested upstream rating | GB 50054, IEC 60947 |
| Lightning protection zone (rolling sphere) | Protected radius of one or two air terminals | Rolling-sphere radius (30/45/60 m), mast height, protected height, horizontal distance | Protected radius r₀/rx, coverage check, minimum mast height | GB 50057-2010 Annex D |
| Inverter sizing check | Whether DC input and MPPT capability cover the array | DC capacity, AC rating, max DC input, MPPT window/trackers, string data, bifacial gain | DC/AC ratio, DC input margin, string voltage, MPPT Isc/Imp, units needed | GB/T 19964, IEC 62109 |
| Step & touch voltage | Body-safety voltages under a ground fault | Soil resistivity, fault current, surface treatment, fault duration, grid spacing/depth | GPR, peak step/touch voltages, body tolerance limits, verdict | IEEE 80, GB/T 50065 |
| Inverter efficiency & reactive | Loading efficiency and reactive dispatch | Rating, efficiency points, active/DC input, target PF | Efficiency, Qmax, achievable PF, margin | Apparent-power circle |
| PV DC protection | String fuse / SPD / isolator selection | Voc/Isc, parallel strings, cold extreme, candidate specs | Fuse window, required SPD Ucpv, switch verdict | IEC 62548, IEC 61643-31 |

### 04 Yield & efficiency (9)

| Calculator | What it answers | Main inputs | Output |
|---|---|---|---|
| Annual yield | First-year and lifetime energy, with a **monthly breakdown** | Installed capacity, peak sun hours, PR, degradation, self-consumption share and tariff | First-year yield, 25-year total, **monthly table**, peak month, annual revenue |
| Degradation schedule | Year-by-year power and energy | First-year degradation, annual degradation, lifetime | Power and yield per year, cumulative |
| Module power (CTM) | Module output derived from cell efficiency | Cell efficiency, cell count, encapsulation loss, temperature coefficient, cell temperature | Module power, efficiency, power per unit area |
| DC/AC ratio & clipping | Clipping loss and energy gain from oversizing | DC capacity, inverter capacity, peak sun hours | DC/AC ratio, clipping loss (%), annual yield, AC full-load hours |
| PR loss breakdown | System efficiency from multiplied loss factors | Temperature, mismatch, wiring, soiling, availability, inverter, transformer, degradation | System PR, first-year yield, largest loss item |
| Footing concrete volume | Concrete procurement for racking footings | Type (stepped / pile grout / ballast), dimensions, count, density, waste | Volume per footing, total incl. waste, total weight |
| Module temperature & operating power | Cell temperature and delivered power | Ambient, POA, wind, temp model, γ, incidence | Tcell, operating power, temperature loss | Faiman / NOCT / Sandia |
| Hourly yield simulation (8760) | Full-year hourly yield & self-consumption | Latitude/tilt, annual GHI/DNI, DC/AC, weather & load shapes | Annual energy, simulated PR, clipping/export loss, self-use rate, monthly table | Sun position + HDKR + inverter curve |
| Single-diode I-V & hotspot | I-V at conditions and shading loss | Nameplate 4 points, irradiance/temp, shading, bypass diodes | Voc/Isc/Vmp/Imp/Pmp, shading loss, hotspot rise | Five-parameter diode model |

### 05 Area & bill of materials (4)

| Calculator | What it answers | Main inputs | Output |
|---|---|---|---|
| Module area & power density | Area and watts per square metre | Module power, dimensions, efficiency | Module area, power density (W/m²), area per MW |
| Site capacity estimate | Capacity from site or roof area, with a **usable-area factor** | Site area, module area, GCR, **usable fraction** | Effective area, module count, capacity, inverter/transformer layout |
| Array footprint | Overall array dimensions and land take | Module count, rows, pitch, tilt | Array length and width, total footprint, GCR |
| Steel usage & cost | Racking steel quantity and cost indicators | Section list, mass per metre, unit price, **galvanising allowance** | Total length, net mass, mass with galvanising, kg/kWp, cost indicator |

### 06 Carbon (1)

| Calculator | What it answers | Main inputs | Output |
|---|---|---|---|
| CO₂ avoidance | Lifetime avoided emissions, with **certificate revenue** | Annual yield, grid emission factor, lifetime, degradation, **certificate price and eligibility share** | Annual avoidance, lifetime avoidance, equivalent trees/coal, **annual certificate revenue** |

### 07 Storage (9)

| Calculator | What it answers | Main inputs | Output |
|---|---|---|---|
| Off-grid battery bank | Battery capacity for a stand-alone system | Daily consumption, days of autonomy, depth of discharge, system voltage, efficiency | Required capacity (kWh/Ah), series/parallel count, number of cells |
| Off-grid array sizing | Matching the array to the battery bank | Daily consumption, peak sun hours, system efficiency, battery capacity | Required array capacity, module count, charge-rate check |
| Battery cycle life & degradation | Cycle life and annual fade rate | Chemistry, DoD, cycling rate, horizon years | Cycles at DoD, life in years, annual fade | DoD power law + throughput |
| Storage dispatch & arbitrage | Hourly charge/discharge scheduling | Capacity/power, DoD, efficiencies, TOU windows | Daily/annual arbitrage, eq. cycles, SOC floor hours | Rule-based EMS sim |
| PCS sizing | PCS unit & parallel configuration | Capacity, target duration, unit rating, grid limit | Required power, unit count, actual duration, grid verdict | Power-energy ratio + overload |
| Demand shaving | Shaving power & capacity | Peak/target demand, peak duration, demand price, ratchet | Power to shave, required capacity, annual saving, payback | Ratchet-floor basis |
| Auxiliary consumption & net RTE | Standby/HVAC/no-load consumption | Standby, HVAC power/duty, throughput | Annual aux energy/cost, net RTE | 8760h annualization |
| Backup runtime | Runtime forward/inverse | Capacity, load, DoD, reserve, target hours | Usable energy, runtime, required capacity | Constant-load basis |
| Container footprint | Container count & site area | Size preset, total capacity, gap, road, layout | Count, installed cap, area dims, footprint | Fire gap + access road |

### 08 Economics (2)

| Calculator | What it answers | Main inputs | Output |
|---|---|---|---|
| Cash flow / IRR / LCOE | Lifetime cash flow, internal rate of return, levelised cost | Capacity, capex per W, annual yield, tariff/subsidy, O&M, discount rate, lifetime | **IRR, NPV, discounted payback, LCOE**, year-by-year cash flow |
| C&I storage economics | Peak-valley arbitrage plus demand-charge savings | Capacity, power, peak/valley spread, cycles, efficiency, demand charge, capex | Daily/annual arbitrage revenue, demand savings, **payback, IRR, LCOS** |

---

## Three typical workflows

### 1. Commercial rooftop, one order-of-magnitude proposal in a morning

1. **Site capacity estimate** — enter roof area and usable fraction (deduct skylights, fire lanes) → installed capacity
2. **Row-to-row spacing** — set pitch and GCR, confirm the roof can hold the array
3. **Roof load summary & capacity check** — module/rail weight against allowable roof load; see whether ballast must be reduced or the structure reinforced
4. **Wind load / Snow load** — confirm the extreme cases; results link directly into step 3
5. **Annual yield / PR loss breakdown** — first-year energy and its monthly shape
6. **Cash flow / IRR / LCOE** — capex and tariff in, payback and IRR out; quote from these numbers

The whole chain takes about ten minutes, against a full rebuild in Excel.

### 2. Utility-scale racking self-check

1. **Wind load** — local basic wind pressure, net pressure (remember Cpi)
2. **Continuous purlin** — enter 3–6 spans, check stress and deflection
3. **Micropile capacity** — capacity per pile from soil parameters, number of piles
4. **Steel usage & cost** — kg/kWp indicator for the cost estimate

### 3. Storage project economics

1. **C&I storage economics** — peak-valley spread, cycles, demand charge → payback and LCOS
2. **Off-grid battery bank** — for stand-alone or microgrid cases, size the bank first
3. **Cash flow / IRR / LCOE** — fold storage revenue into the project cash flow for the project-level IRR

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
- **No hourly simulation.** Yield and storage revenue are annual or typical-day estimates, not 8760-hour time series; complex tariffs, curtailment and demand response will deviate
- **No full cost estimate.** Steel and racking quantities and indicators only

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
| IEC 60364 / IEC 61215 | Electrical design, module testing |

### Known simplifications

1. **Loads are treated as equivalent uniformly distributed loads.** The roof-load summary converts point and line loads to area loads; local concentrations need a separate check
2. **Continuous purlins assume equal spans and constant stiffness.** Unequal spans or tapered sections need a proper model
3. **Clamp reactions use a simply supported plate model.** Glass span stress is conservative and given as a caution, not a hard verdict
4. **PR items are annual averages.** No seasonal variation; the monthly split uses a typical irradiation profile, not site data
5. **Storage is not simulated hourly.** "One cycle per day × cycle count" only; actual load profiles and SOC management are ignored
6. **IRR is solved numerically by bisection.** Fine for conventional cash flows; cash flows with multiple sign changes may have more than one IRR
7. **Default values are illustrative** (1000 kWp, 3.2 CNY/W, peak/valley 1.2/0.35 CNY and so on). Change them to your project before trusting any number

---

## Implementation

- **Front end**: React 18 + TypeScript + Vite, no UI framework — all styling is hand-written CSS (~3200 lines)
- **Architecture**: registry pattern. Adding a calculator takes three edits: `modules/<category>/Xxx.tsx`, one entry in `registry.ts`, one mapping in `componentMap.tsx`. Layout code does not change
- **Single-file export**: a custom build script inlines all JS and CSS into one HTML file (~1.12 MB) with zero external requests
- **Desktop shell**: C++ / Win32 + WebView2, assets compiled into the executable (~1.33 MB), loaded from memory at startup
- **Bilingual**: each module keeps a `COPY = { zh, en }` dictionary; units live in `components/units.ts` so English mode never leaks Chinese units
- **Parameter linking**: `state/sharedValues.ts` holds values shared across calculators (wk, installed capacity) for other calculators to pull
- **Persistence**: local storage for projects and inputs; calculation book entries stored locally

---

## Building from source

```bash
# Single-file HTML
cd webapp
npm install
npm run dev          # hot reload at http://localhost:5173
npx tsc --noEmit     # type check
npm run export:html  # writes the single-file HTML to the parent directory

# Windows desktop app (needs MSVC + the WebView2 SDK, fetched automatically by the script)
cd desktop
powershell -ExecutionPolicy Bypass -File build-exe.ps1
```

**Adding a calculator**

1. Create `Xxx.tsx` under `webapp/src/modules/<category>/` (use `NumberField`/`SelectField` from `fields.tsx`, `ResultRow`/`ResultMessage` for output)
2. Add `{ id, title, titleEn, keywords }` to the right `calcs` array in `modules/registry.ts`
3. Map the `id` to your component in `modules/componentMap.tsx`
4. `npx tsc --noEmit`, then `npm run export:html`

---

## FAQ

**The exe will not start, or shows a blank window.**
It needs the WebView2 runtime. Windows 11 ships with it; on Windows 10 install Microsoft's [WebView2 Runtime](https://developer.microsoft.com/microsoft-edge/webview2/) (free). Or just use the HTML build, which runs in any browser.

**Does my data go anywhere?**
No. The app makes no network requests — you can confirm in the dev-tools Network panel. Inputs stay on your machine; copying the file to a colleague does not carry your data.

**Can I print?**
Yes. `Ctrl+P` on any calculator, or print the whole calculation book from its drawer. Switch to the light theme first for better output.

**My result differs a lot from the design office's.**
Check these first: units (kW vs W, kN vs kg), partial load factors, whether basic wind/snow pressure is the local value, terrain category. The models here are simplified; systematic gaps usually come from inputs, not from the formulas.

**Can I add my own calculators?**
Yes — MIT licensed. Follow the four steps above; the registry pattern leaves the existing layout untouched.

**Does it work on a phone?**
The HTML build opens in a phone browser, but the interface is designed for desktop; the small screen is cramped.

---

## License

MIT — see [LICENSE](LICENSE). Use, modify, redistribute and sell freely; keep the copyright notice.

---

<sub>Engineering estimation tool for preliminary judgement and order-of-magnitude checks. Project values must come from local weather data, manufacturer datasheets and the reviewing authority's comments. If you think a formula is wrong, open an issue and let's correct it.</sub>
