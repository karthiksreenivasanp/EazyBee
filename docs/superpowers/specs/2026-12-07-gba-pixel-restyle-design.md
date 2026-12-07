# EazyBee: GBA-era pixel restyle — design

Date: 2026-12-07 · Status: approved by the owner (v2 mockup) · Mockup: `2026-12-07-gba-pixel-restyle-mockup.png`

## Intent

The owner wants EazyBee, classes above all, to look like a Game Boy Advance–era RPG: tiled pixel scenery,
shaded sprites, framed windows and dialogue boxes. The app must keep working exactly as it does now.
The owner named four commercial GBA games as the reference for the *style*. Nothing is taken from those games:
every tile, sprite and frame is drawn from scratch for EazyBee.

## Decisions the owner made

- **Fonts stay as they are**: Nunito for all reading text; Pixelify Sans only for the logo. (Pixel text was
  rejected earlier as hard to read.)
- **Bee avatars stay as they are**: Prof. Hexa, the mentors and the Bee Crew (`bee.js`, `rig.js`) are not redrawn.
- **Restyle current layouts**: same screens, same DOM, same buttons and flows; no new game metaphors.

## Goals

1. Every class story plays on a detailed, tiled pixel backdrop instead of a flat gradient (10 backdrops, 83 stories).
2. Every story sprite and UI icon gets GBA-style volume: 24×24 detail, dark outline, 3-tone shading lit from the top left.
3. Every panel, button, chip, pill, modal, sheet, toast, option and bar gets stepped pixel edges and a
   bevel (light top-left line, dark bottom-right line), replacing rounded corners.
4. Screens sit on quiet tiled pixel backgrounds (grass for the home path, honeycomb wall for class,
   dotted menu paper for quiz, Recall, Store and Me, notebook for grown-ups).
5. The home path becomes a dirt trail with shaded stepping stones; the chapter challenge becomes a pixel hive tower.
6. Progress bars become segmented "health-bar" style bars.
7. The class transcript becomes a dialogue window with a ▼ marker when a line has finished.

## Non-goals

- No change to JavaScript behaviour, routes, data, content, timings, audio or the backend.
- No change to text, wording, font families or font sizes.
- No new screens, no new game mechanics (no overworld walking, no battles, no shop counters).
- No redraw of the bee avatars.

## Anti-goals (a failure even if it works)

- Anything copied or traced from the reference games: tiles, sprites, fonts, menu frames, characters, sounds.
- Text that is harder to read than today (contrast below 4.5:1, or text over busy tiles without a solid window behind it).
- Actors that float or sink: each backdrop keeps today's horizon so authored story coordinates still land right.
- A slower app: boot or class start noticeably slower than today, or a much bigger APK.
- Flashing or fast looping animation.

## Constraints

- Story stage is a 160×100 board; actor `[art, x, y, scale]` centres and the 12×scale footprint stay unchanged.
- Horizons per backdrop (stage y, of 100), taken from the current CSS:
  sky 72 · class 76 (board at x 18–82%, y 10–44%) · lab 70 (bench 70–74, floor 74+) · pond 55 (water below) ·
  desert 66 · kitchen 70 (tiled wall above, wooden counter below) · farm 52 (furrowed field below) ·
  forest 70 (trees at both sides) · night 75 (moon at 82%, 18%; stars) · space (stars everywhere).
- Sprite art stays authored as 12×12 text grids in `pixel.js` and `sprites2.js`, so the team edits art the same way.
- Works offline, in the Android WebView and in the browser; Capacitor build unchanged.
- Season themes (`app_config`) keep working on top of the new look.
- `prefers-reduced-motion` / the app's reduced-motion mode keeps every new animation off.

## Approaches considered

1. **Code-drawn art (chosen).** Extend today's system: tiles and backdrops drawn by code from small text
   grids and shape painters, rendered once to a cached image; sprites upgraded at render time; frames as
   tiny generated 9-slice images used by CSS `border-image`. Small app, crisp at any size, offline,
   editable as text.
2. **Pre-drawn PNG art.** More freedom per image, but a bigger app, art outside the text system, and every
   change needs an image editor. Rejected.
3. **Hand-redraw all 118 sprites at 24×24.** Best possible sprites but very slow. Rejected as the default;
   kept as a per-sprite override (`ART24`) for any sprite the automatic upgrade renders badly.

## UI system (every element follows these)

The owner rejected the first mockup for loose alignment and inconsistent elements. These rules fix that:

- **Edges:** 16 px screen margin; every block on a screen shares the same left and right edge.
- **Spacing:** only 4, 8, 12, 16 and 24 px.
- **Frame unit:** one art pixel = 3 px. Every frame is outline + light top-left edge + dark bottom-right edge,
  9 px thick (6 px on chips, tags and small tiles).
- **Heights:** primary buttons 56 · icon buttons and segmented controls 48 · stat pills 40 · chips and tags 32 ·
  class controls 64 · tab bar items 56.
- **Icons:** 24 px, or 48 px for feature icons; never in-between sizes, so pixels stay square.
- **Type (Nunito, unchanged fonts):** title 20/900 · heading 18/900 · body 16/400 · label 14/800 ·
  eyebrow 12/900 caps with 1.2 px tracking; line heights on a 4 px grid.
- **Alignment:** icons and text centred on the same line; headers are a 48 · 1fr · 48 grid with the title
  centred; lists keep a fixed icon or cursor column so text starts at the same x.
- **No new text:** the restyle adds no labels, counters or copy that the app doesn't already show.

## Interaction and delight (owner: "easy to use, interactive, students stay hooked")

Visual feedback only; no flow, rule or timing changes. Aim: students *want* to come back because the app
feels alive and rewarding, not because it pressures them.

- **Every tappable element presses:** frame drops 3 px and its shadow disappears while pressed; disabled
  elements lose the shadow and fade to 60%.
- **Clear state at a glance:** selected = honey frame plus ▶ cursor; correct = leaf frame plus pixel sparkle;
  wrong = berry frame plus a 2-step shake; locked = rock-grey with a lock icon. Colour is never the only signal.
- **Living home path:** the current stone bobs gently and the student's bee hovers beside it; finished stones
  show their stars; the trail behind finished lessons turns a warmer colour.
- **Rewards that feel earned:** Pots count up with a coin sparkle; hearts and streak icons pop when they change;
  achievement windows open with pixel confetti (existing `fx.js` effects, restyled).
- **Snappy transitions:** a 160 ms stepped fade between screens and a short pixel iris into class scenes.
- **Limits:** motion off in reduced-motion mode; nothing flashes more than 3 times a second; loops are slow
  (≥ 666 ms a step) and never sit beside text a student is reading.
- **Anti-goal for a children's app:** no new nudges, guilt messages, fake urgency, extra notifications or
  endless loops. Engagement comes from progress, feedback and charm.

## Design (the parts decided)

- **Palette ramps** (`public/gba.js`): 4-step ramps (highlight, base, shade, deep) for grass, trees, dirt,
  water, sky, wood, stone, sand, brick, night, plus the brand colours. Highlights shift toward yellow,
  shades toward blue, as in GBA-era art.
- **Sprites** (`pixel.js`): `px(name, size)` keeps its signature and cache. It scales the 12×12 grid to
  24×24 with Scale2x, then shades every non-outline pixel: lighter where the pixel above or to the left is
  outline or empty, darker where the pixel below or to the right is. `ART24[name]` overrides when present.
- **Backdrops** (`public/tiles.js`): one painter per backdrop draws a 160×100 canvas from tiles and shapes
  (shaded balls for trees, bushes, clouds, sun; dithered sky bands; grass with tufts and flowers; dirt
  paths; brick, tile and wood). Rendered once per backdrop to a data URL and cached. `Scene` shows it as
  the board's bottom layer; the letterbox bands above and below repeat the backdrop's top and bottom rows.
- **Frames** (`public/frames.js`): 8×8 and 10×10 text-grid frames turned into SVG data URLs at boot and
  exposed as CSS variables (`--f-win`, `--f-btn`, `--f-honey`, `--f-leaf`, `--f-berry`, `--f-sky`,
  `--f-plum`, `--f-wood`, `--f-chip`, `--f-dlg`). CSS applies them with `border-image … fill`, 3 px per art pixel.
  Buttons keep the chunky drop shadow (as `filter: drop-shadow`) and the press-down movement.
- **Screen tiles**: 16×16 canvas tiles drawn at boot, shown at 3× with `image-rendering: pixelated`.
- **Home path**: an orthogonal dirt trail behind the nodes; node discs become shaded stones
  (open = honey, done = leaf, locked = rock), boss nodes a hive tower; labels as small pixel tags.
- **Class**: stepped pixel hexagons replace the CSS hexagon clip around the avatars; the transcript panel
  uses the dialogue frame with a ▼ that appears once the current line has finished.
- **Bars**: track with inset light line, segment ticks every 10%, fill with a light top line and dark bottom line.

## Calls made by the designer (check these)

- **Costume sprites drawn on the bee keep today's 12×12 rendering**, because the owner asked for the avatars
  to stay as they are.
- **The download website is out of scope**; this restyles the app only.
- **The ▼ marker** is driven by the existing narration state events in `voice.js`; it only shows or hides
  an element and changes no timing.
- **Bee Dash** keeps its game logic; it picks up the new sprites automatically through `px()`.

## Left to the builder

- Exact tile art and ramp values for each backdrop, tuned by eye against the mockup.
- Which sprites need an `ART24` override after the automatic upgrade (expect a handful: thin lines, text-like art).
- How each existing CSS rule maps onto the frame variables, as long as sizes and spacing stay the same.

## How it will be checked

- Unit tests, cloud tests and the 20-check end-to-end run pass unchanged.
- Screenshots of every screen, before and after, at 390×844, compared side by side.
- All 10 backdrops rendered with every story's actors at their authored positions, checked for floating or sinking.
- Contrast of text on every frame colour ≥ 4.5:1; boot and class-start times within 10% of today.
