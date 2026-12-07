# GBA-era pixel restyle Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Redraw every EazyBee visual (sprites, class backdrops, panels, buttons, chips, bars, path, screen backgrounds) in GBA-era pixel style while fonts, bee avatars, layouts, DOM and behaviour stay exactly as they are.

**Architecture:** A pure pixel toolkit (`gba.js`) draws into in-memory pixel buffers so it is testable in Node. `pixel.js` upgrades every 12×12 sprite to a shaded 24×24 at render time. `tiles.js` paints the 10 class backdrops, screen tiles and path stones; `frames.js` turns tiny text-grid frames into SVG data URLs and installs everything as CSS variables at boot. A new `skin.css`, loaded after `style.css`, maps every existing class onto the frames and the UI system rules, so `style.css` and the DOM stay untouched except for three small hooks (trail, ▼ marker, backdrop layer).

**Tech Stack:** Vanilla ES modules, CSS `border-image`, `<canvas>` only for PNG export in the browser, Node `node --test` for unit tests, Playwright e2e (`test/e2e_v2.py`).

**Spec:** `docs/superpowers/specs/2026-12-07-gba-pixel-restyle-design.md` (mockup: `…-mockup.png`)

## Global Constraints

- Fonts unchanged: Nunito for all text; Pixelify Sans only for `.logo`. No `font-family`, `font-size` or wording changes outside the type scale below.
- Bee avatars unchanged: `bee.js`, `rig.js` untouched; costume sprites on the bee keep 12×12 rendering.
- No JS behaviour, route, data, timing, audio or backend change; no new text, labels or counters.
- All art original; nothing from the reference games.
- Edges: 16 px screen margin; every block shares the same left/right edge.
- Spacing only 4, 8, 12, 16, 24 px.
- Frame unit: 1 art pixel = 3 px; frames 9 px thick (6 px on chips, tags, small tiles): outline `#3B2316`, light top-left edge, dark bottom-right edge, 1-pixel notched corners.
- Heights: primary buttons 56 · icon buttons and segmented controls 48 · stat pills 40 · chips and tags 32 · class controls 64 · tab items 56.
- Icons 24 px, or 48 px for feature icons; never other sizes.
- Type (Nunito): title 20/900 · heading 18/900 · body 16/400 · label 14/800 · eyebrow 12/900 caps, 1.2 px tracking; line heights on a 4 px grid.
- Horizons (stage y of 100): sky 72 · class 76 (board x 18–82 %, y 10–44 %) · lab 70 (bench 70–74, floor 74+) · pond 55 · desert 66 · kitchen 70 · farm 52 · forest 70 · night 75 (moon at 82 %, 18 %) · space none.
- Motion: off under `html.reduced` and `prefers-reduced-motion`; nothing flashes > 3×/s; loops ≥ 666 ms per step and never beside reading text.
- Text contrast ≥ 4.5:1 on every frame fill.
- Boot and class-start time within 10 % of today; no new dependencies in the app.

## Review Focus

- **Narrow phones and big system text (320 px wide, 130 % font scale):** fixed-height buttons must grow instead of clipping two-line labels (an earlier bug). Pinned in Task 4.
- **Season themes on:** `html.season-*` tints must still show over the new screen tiles. Pinned in Task 4.
- **Reduced motion:** the stone bob, cursor bob, iris and stepped fades must not run. Pinned in Task 8.
- **Story stage at other aspect ratios** (class stage is 1 / .9 with `max-height: 50dvh`): letterbox bands must continue the backdrop, actors stay on the horizon. Pinned in Task 7.
- **Long words and Indian scripts inside frames** (chat bubbles, options, cards): text wraps inside the 9 px frame, no horizontal overflow. Pinned in Task 4.

---

### Task 1: Pixel toolkit (`gba.js`)

**Files:**
- Create: `public/gba.js`
- Test: `test/gba.test.mjs`

**Interfaces:**
- Produces:
  - `RAMPS: Record<string, [hi, base, shade, deep]>` with keys `grass, tree, dirt, water, sky, wood, stone, sand, brick, night, honey, leaf, berry, sky2, plum, rock`.
  - `lighten(hex) -> hex`, `darken(hex) -> hex` (highlight hue moves 25 % toward 55°, lightness +42 % of the remaining range; shade hue 18 % toward 250°, lightness ×0.72, saturation ×1.08 + .04).
  - `class Pix { constructor(w, h); set(x, y, hex); get(x, y) -> hex|null; rect(x, y, w, h, hex); ball(cx, cy, r, ramp, outline|null); grid(rows, pal, x, y) }`.
  - `scale2x(rows: string[]) -> string[]` (EPX rules), `shadeGrid(rows, pal) -> {w, h, cells: (hex|null)[][]}`.
  - `toSVG(cells, size) -> string` (merged horizontal runs, `shape-rendering="crispEdges"`), `toDataURL(pix) -> string` (browser only, via canvas).

- [ ] **Step 1: Write the failing tests** in `test/gba.test.mjs`:
  - `scale2x(['ab','cd'])` returns 4 rows of length 4 and a lone pixel `['.k.','kkk','.k.']` keeps its plus shape.
  - `shadeGrid(['.yy.','.yy.'] scaled)`: top-left fill pixel equals `lighten('#FFC531')`, bottom-right fill pixel equals `darken('#FFC531')`, outline `k` pixels stay `#2B1D0E`.
  - `lighten('#4CC26A')` is lighter than the input (relative luminance) and `darken` is darker.
  - `new Pix(4,4).ball(2,2,1, RAMPS.honey, '#3B2316')` sets the centre to a ramp colour and the ring to the outline.
  - `toSVG` of a 2×1 run produces exactly one `<rect` with `width="2"`.
- [ ] **Step 2: Run** `node --test test/gba.test.mjs` — expected FAIL (module not found).
- [ ] **Step 3: Implement** `public/gba.js` with the interfaces above (prototype in `/home/claude/gbamock/gba.js` holds working `scale2x`, `lighten`, `darken`, `ball`; port them onto `Pix`).
- [ ] **Step 4: Run** `node --test test/gba.test.mjs` — expected PASS. Add the file to `npm test`'s glob if it is not picked up.
- [ ] **Step 5: Commit** `feat(art): pixel toolkit for GBA-style rendering`.

### Task 2: Shaded 24×24 sprites (`pixel.js`)

**Files:**
- Modify: `public/pixel.js` (`px`), `public/ui.js:94,98` (costume calls)
- Test: `test/gba.test.mjs` (append)

**Interfaces:**
- Consumes: `scale2x`, `shadeGrid`, `toSVG` from Task 1.
- Produces: `px(name, size = 48, cls = '', { flat = false } = {}) -> svg string` — `viewBox="0 0 24 24"` normally, `0 0 12 12` when `flat`; `addArt24(map)` registers hand-drawn 24×24 overrides used instead of the automatic upgrade.

- [ ] **Step 1: Write the failing tests:** `px('bulb')` contains `viewBox="0 0 24 24"`; `px('bulb', 48, '', { flat: true })` contains `viewBox="0 0 12 12"`; after `addArt24({ bulb: <24 rows of 24> })` the output equals that grid's `toSVG`; unknown names still fall back to `star`; the cache returns the identical string on a second call.
- [ ] **Step 2: Run** `node --test test/gba.test.mjs` — expected FAIL on the viewBox assertion.
- [ ] **Step 3: Implement** the upgrade in `px`; keep the `PAL`/`ART` text grids and the `K → k` mapping; pass `{ flat: true }` at both costume call sites in `ui.js` `avatar()`.
- [ ] **Step 4: Run** `npm test` — expected PASS (existing content tests included).
- [ ] **Step 5: Visual check:** `npm run dev`, open `/#/welcome` → student flow, confirm icons are 24×24 shaded and the bee with a costume looks exactly as before (compare with `test/results/shots/15-me.png` from the last e2e run).
- [ ] **Step 6: Commit** `feat(art): shaded 24×24 sprites; costumes stay flat`.

### Task 3: Frames, tiles and skin install (`frames.js`, `tiles.js` part 1)

**Files:**
- Create: `public/frames.js`, `public/tiles.js`
- Modify: `public/app.js` (boot: call `installSkin()` before the first `render()`), `public/index.html` (add `<link rel="stylesheet" href="skin.css">` after `style.css`; create an empty `public/skin.css`)
- Test: `test/skin.test.mjs`

**Interfaces:**
- Consumes: `Pix`, `RAMPS`, `toDataURL` (Task 1).
- Produces:
  - `FRAMES: Record<name, {rows: string[], pal: Record<char, hex>, slice: number}>` with names `win, btn, honey, leaf, berry, sky, plum, wood, chip, honeychip, tile, ok, bad, dlg` (`dlg` is the 10×10 double frame with a `#FFE07A` band; all others 8×8, slice 3) and glyphs `cursor` (8×8 ▶) and `more` (7×5 ▼).
  - `frameURL(name) -> 'data:image/svg+xml,…'`.
  - `TILES` painters `grass, wall, dots, notebook` (16×16) and `STONES` painters `open, done, locked, boss` (21×21, boss = hive tower) in `tiles.js`.
  - `installSkin(root = document.documentElement)`: sets `--f-<frame>`, `--g-cursor`, `--g-more`, `--t-<tile>`, `--stone-<state>` as `url("…")` values; idempotent; returns the number of variables set.
- [ ] **Step 1: Write the failing tests:** every `FRAMES` entry has square rows of the stated size and only uses characters present in its `pal`; outline colour of every frame is `#3B2316`; `frameURL('win')` starts with `data:image/svg+xml,`; each tile painter returns a 16×16 `Pix` with no `null` cell; each stone painter returns 21×21 and its centre pixel is in the matching ramp; text-contrast helper `contrast(fillHex, '#3B2316') >= 4.5` for fills `win, btn, honey, leaf, sky, chip, tile, ok, bad` and `contrast(fill, '#FFFDF6') >= 4.5` for `plum` and `wood`.
- [ ] **Step 2: Run** `node --test test/skin.test.mjs` — expected FAIL.
- [ ] **Step 3: Implement** both modules (frame grids and tile art as in `/home/claude/gbamock/mock2.js`); `installSkin` uses `toDataURL` only in the browser.
- [ ] **Step 4: Run** `npm test` — expected PASS; in the browser `getComputedStyle(document.documentElement).getPropertyValue('--f-win')` is non-empty.
- [ ] **Step 5: Commit** `feat(skin): pixel frames, screen tiles and stones installed as CSS variables`.

### Task 4: Skin for shared components (`skin.css`)

**Files:**
- Modify: `public/skin.css`
- Test: `test/visual.py` (new, Playwright)

**Interfaces:**
- Consumes: CSS variables from Task 3.
- Produces: tokens in `skin.css` `:root` — `--s1..--s5` (4/8/12/16/24), `--fw: 9px`, `--fw-s: 6px`, `--h-btn: 56px`, `--h-ctl: 48px`, `--h-pill: 40px`, `--h-chip: 32px`; utility rule `.pxframe` (border-image from `--f-win`) used by later tasks.

Covers (existing classes, no DOM change): `.btn` and its variants (`honey, leaf, berry, sky, big, small, wide, grade, google`, `:disabled`, `:active`), `.icon-btn`, `.topbar`, `.chip` (+ `used, dim, in`), `.stat`, `.seg`, `.field input`, `.chat-in input`, `.meter`, `.qbar`, `.barw`, `.tabs/.tab`, `.sheet`, `.modal`, `.toast`, `.speech-pill`, `.season-banner`, all cards (`.next-card, .unit, .hub-head, .step, .row-btn, .kid, .shop-card, .res-row div, .me-stats div, .ach, .slider, .toggle, .idcard, .pick, .empty-p, .term-test, .feedback, .msg, .opt, .arbox div, .passage, .bin, .tray, .dchip, .slot-box, .flash > div`), and screen backgrounds (`#app` dots tile, `.home` grass, `.class` wall, parent screens notebook) without hiding `html.season-*` colours.

- [ ] **Step 1: Write the failing test** `test/visual.py`: runs the e2e account flow from `e2e_v2.py` (import its helpers; cleanup only its own recorded accounts), then on home, hub, quiz, results, store, me, recall, chat and parent screens asserts (a) every `.btn, .chip, .stat, .opt, .tab` has `border-image-source` containing `data:image/svg`, (b) no element's `scrollWidth > clientWidth + 1` at viewport 320×640 with `document.documentElement.style.fontSize = '130%'`, (c) with `html.season-diwali` the `#app` computed `background-color` is `rgb(255, 243, 224)`, (d) a chat message of 60 Devanagari characters without spaces stays inside `.chat-log` width; saves screenshots to `test/results/skin/`.
- [ ] **Step 2: Run** `python3 test/visual.py` — expected FAIL on (a).
- [ ] **Step 3: Implement** the rules, following the Global Constraints (one frame style, the heights, 16 px edges, icon sizes, type scale). Buttons keep `filter: drop-shadow(0 3px 0 #3B2316)` and drop 3 px on `:active`; `:disabled` uses the `chip` frame at 60 % opacity; fixed heights are `min-height` so two-line labels grow.
- [ ] **Step 4: Run** `python3 test/visual.py` and `python3 test/e2e_v2.py` — expected both PASS (e2e 20/20).
- [ ] **Step 5: Review screenshots** in `test/results/skin/` against `mock2.png`: same edges, sizes and type.
- [ ] **Step 6: Commit** `feat(skin): pixel frames for every shared component`.

### Task 5: Home path

**Files:**
- Modify: `public/app.js` (home render: call `drawTrail(pathEl)` after the path renders and on resize), `public/skin.css`
- Create: `public/trail.js`
- Test: `test/visual.py` (append)

**Interfaces:**
- Produces: `drawTrail(pathEl: HTMLElement) -> SVGElement` — inserts (or replaces) one `svg.trail` as the first child of `.path`, drawing an orthogonal route through the centres of `.node .disc` elements in order: horizontal at the current node's centre height, then vertical to the next centre. Outer stroke `#8A5A30` 36 px, inner `#E3C283` 24 px, `shape-rendering="crispEdges"`; segments up to the last `.node.done` use inner `#F2C46B` (warmer).
- [ ] **Step 1: Write the failing test:** on home, `.path svg.trail` exists; its path starts within 2 px of the first `.disc` centre and ends within 2 px of the last; after `window.dispatchEvent(new Event('resize'))` and switching Term tabs there is still exactly one `svg.trail`.
- [ ] **Step 2: Run** — expected FAIL.
- [ ] **Step 3: Implement** `trail.js`; in `skin.css` give `.node .disc` the stone images (`--stone-open/done/locked/boss`, 84×84, `image-rendering: pixelated`, no border, no radius) with the icon at 48 px; `.nlabel` as a 32 px `chip` tag; `.node-bee` 48 px beside the stone; boss nodes use `--stone-boss`.
- [ ] **Step 4: Run** `python3 test/visual.py` and the e2e — expected PASS.
- [ ] **Step 5: Commit** `feat(skin): dirt trail and stepping stones on the home path`.

### Task 6: Classroom

**Files:**
- Modify: `public/skin.css`, `public/learn.js:59,89` (transcript hook)
- Test: `test/visual.py` (append)

**Interfaces:**
- Consumes: `voice.events` / `voice.state()` (existing).
- Produces: `.cls-panel.line-done` class — added when `voice.state()` becomes `'idle'` after `line()` appended a `p.now`, removed when the next `line()` runs; CSS shows the `--g-more` ▼ at the panel's bottom-right only in that state.
- [ ] **Step 1: Write the failing test:** in class, `.cls-panel` uses the `dlg` frame; `.cls-stage` uses the `btn` frame with no border-radius; `.cls-slot::before` clip-path is a stepped hexagon (computed `clip-path` contains at least 12 points); after narration of the first line finishes, `.cls-panel.line-done` exists; on the next line it is gone.
- [ ] **Step 2: Run** — expected FAIL.
- [ ] **Step 3: Implement:** `.cls-room` uses `--t-wall`; hexagon rings and cards use one stepped polygon (12 points on a 3 px grid); `.cls-recap` becomes a honey-light `win` frame (keep rotate only when not reduced); `.cls-tag`, `.cls-name` as chips; `.cbtn` as 64 px `btn` frames with 24 px icons, Ask = `sky`, Next stays plain unless already styled; `.class-dots` as 24×9 pixel segments.
- [ ] **Step 4: Run** `python3 test/visual.py` and e2e — expected PASS.
- [ ] **Step 5: Commit** `feat(skin): pixel classroom, dialogue transcript and ▼ marker`.

### Task 7: Class backdrops (`tiles.js` part 2, `scene.js`)

**Files:**
- Modify: `public/tiles.js`, `public/scene.js` (constructor, `layout()`), `public/style.css:141-150` (delete the `.bg-*` gradients only)
- Test: `test/skin.test.mjs`, `test/visual.py` (append)

**Interfaces:**
- Produces: `BACKDROPS: Record<'sky'|'class'|'lab'|'pond'|'desert'|'kitchen'|'farm'|'forest'|'night'|'space', (pix: Pix) => void>`; `HORIZON` constant with the Global Constraints values (space `null`); `backdropURL(name) -> data URL` (cached, unknown name → `sky`); `edgeColors(name) -> {top: hex, bottom: hex}` (top row and bottom row colour at x 80).
- `Scene` adds `<img class="st-bg" alt="">` as the stage's first child, sized and placed in `layout()` to the board rect (`ox, oy, 160u × 100u`), and sets the stage background to `linear-gradient(top 50 %, bottom 50 %)` from `edgeColors` so letterbox bands continue the scene.
- [ ] **Step 1: Write the failing tests:** each painter fills all 16 000 cells; for every backdrop with a horizon, the cell at `(80, HORIZON-1)` is not in that backdrop's ground ramp and `(80, HORIZON)` is; `night` has a moon-ramp pixel within 3 cells of (131, 18); `space` has ≥ 40 star pixels; `class` has board colour at (80, 25).
- [ ] **Step 2: Run** `node --test test/skin.test.mjs` — expected FAIL.
- [ ] **Step 3: Implement** the 10 painters (sky and lab start from the prototype in `/home/claude/gbamock/gba.js`; correct lab's bench to rows 70–74) and the `Scene` changes.
- [ ] **Step 4: Visual check (Review Focus):** add to `test/visual.py` a page that mounts one story per backdrop at stage sizes 340×212 and 340×306 (the class stage's 1 / .9 ratio) and saves screenshots; confirm actors stand on the horizon and the letterbox continues sky and ground.
- [ ] **Step 5: Run** `npm test`, `python3 test/visual.py`, e2e — expected PASS.
- [ ] **Step 6: Commit** `feat(art): ten tiled class backdrops`.

### Task 8: Interaction and delight

**Files:**
- Modify: `public/skin.css`
- Test: `test/visual.py` (append)

Rules (visual only): `.opt.sel` shows `--g-cursor` in a fixed 24 px left column with a 2-step bob (700 ms per step); `.opt.right` leaf frame + existing `stars()` burst, `.opt.wrong` berry frame + existing `.shake`; `.node.current .disc` bobs 3 px (2 steps, 800 ms); `.scr` entry becomes a 160 ms stepped fade (`steps(4)`); class entry uses a 240 ms stepped iris (`clip-path: circle()` in 6 steps); stat pills pop (`.boing`) when their value changes — reuse existing `countUp`/`flyHoney` calls, no JS change.

- [ ] **Step 1: Write the failing test:** with `html.reduced` set, `document.getAnimations().filter(a => a.playState === 'running')` is empty 300 ms after opening home, class and quiz; without it, `.node.current .disc` has a running animation whose step duration ≥ 666 ms.
- [ ] **Step 2: Run** — expected FAIL on the second assertion.
- [ ] **Step 3: Implement** the rules in `skin.css`.
- [ ] **Step 4: Run** `python3 test/visual.py` and e2e — expected PASS.
- [ ] **Step 5: Commit** `feat(skin): pixel interaction states and transitions`.

### Task 9: Full verification and hand-off

**Files:**
- Modify: `docs/TEAM-GUIDE.md` (how to edit sprites, `ART24` overrides, tiles, frames), `docs/ARCHITECTURE.md` (skin layer), `docs/ACCEPTANCE.md` (new results)

- [ ] **Step 1: Run** `npm test`, `npm run test:cloud`, `python3 test/e2e_v2.py`, `python3 test/offline_sync.py`, `python3 test/visual.py` — expected all PASS; record counts.
- [ ] **Step 2: Measure** boot-to-home and class-start times before (on `main`) and after (this branch) with the same dev server, 5 runs each; expected after ≤ before × 1.10.
- [ ] **Step 3: Sprite audit:** render every name in `ART_NAMES` and `SPRITES` at 48 px on one page; add `ART24` overrides for any that read worse than the 12×12 original.
- [ ] **Step 4: Build** `bash scripts/build-apk.sh dev` and install-test on a phone or emulator if available; otherwise note it in ACCEPTANCE.
- [ ] **Step 5: Update docs** and open a PR from `feat/gba-pixel-restyle` with before/after screenshots.
