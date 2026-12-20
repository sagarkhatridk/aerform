# AERFORM: design direction

**The idea: a product studio, not a shop.** The site is a lit studio with one object in it, AERFORM 01. Every section treats the shoe the way a technical photographer or an engineer would: lit, measured, annotated, then taken apart. Shopping happens inside that frame, not instead of it.

## Visual language

| Device | What it is | Why |
|---|---|---|
| **Studio sweep** | A soft radial gradient that acts as a cyclorama. Its colours come from the active colourway's `env` (`bg`, `sweep`). | Gives a lit space instead of a flat background, and lets the colourway change the room as well as the shoe. |
| **Crop marks** | Four L-shaped corners around the product stage. | They mark the shoe as a "subject in frame", like a studio capture. |
| **FIG. captions** | `FIG. 01 — AERFORM 01, CW 01 Chalk White` | A technical, catalogued voice that supports "precise" and "engineered" without saying so. |
| **Ruler** | A ground line with tick marks under the hero shoe. | Measurement as a visual cue for engineering. |
| **Ghost type** | Oversized outlined words behind the product (`GRAPHITE`, `01`). | Scale and drama without competing with the product. |
| **Index numbers** | `01 —— Section` eyebrows, `CW 01` codes, `02 / 06` counters. | Gives the brand its precise, systematic tone. |
| **Light/dark rhythm** | Sections alternate light (chalk, warm white) and dark (graphite) tones, and the colourways do too (Chalk light, Graphite dark, Silver light, Electric dark, Sandstone light, Forest dark). | Gives a cinematic contrast rhythm. Avoids the "black + neon" cliché the brief ruled out. |

Not used, on purpose: rounded cards, drop-shadowed product cards, gradients as decoration, glassmorphism (the only blur is the solid header once scrolled), and neon.

## Colour

The brief's palette, used with restraint:
- **Neutrals:** Graphite `#111315` and Chalk `#EAE8E1` do most of the work. Warm White `#F5F4EF` is the alternate light tone.
- **Silver:** Muted Silver `#AEB3B6` and Architectural Grey `#777D80` are for secondary text and rules.
- **Accents:**
  - Champagne `#C9A66B`: the single brand accent (MOVEMENT., part numbers, the hero dot).
  - Sage `#B8C1B5` and Electric Blue `#526DE0`: only through colourways.
  - Electric is also the colour of the dev-only "static render" badge.
- **Text on dark sections:** `--ink` and `--muted` are recomputed per `data-tone`, so dark sections get chalk text automatically.

## Type

- **Space Grotesk** for display: uppercase, tight tracking (-0.05em), line height 0.86–0.9.
  - Scale: `display-xl` (≈10vw), `display-l`, `display-m`, `display-s`.
- **Inter** for interface and body.
- **`label`:** 10.5 px, +0.18em, uppercase. The precise caption voice.
- **`label-num`:** tabular numerals for codes and prices.
- Both fonts are self-hosted with `@fontsource-variable`, so there's no Google Fonts request.

## Motion

- **Animation stack:** GSAP for timelines (reveal, colourway transitions, camera moves, homepage scroll reveals) and R3F `useFrame` for per-frame motion. CSS transitions for UI, hover and focus. Framer Motion is not used (decided 17 Dec). Lenis not added.
- **Easing:** expo-out for arrivals, quint in-out for loops. Nothing bounces.
- **Opening reveal:**
  - The headline lines rise out of a mask, and the still render of the shoe eases in.
  - The live scene takes over only once it is genuinely ready, and only after that entrance has finished. The swap happens in one frame at the identical pose, light and shadow, with idle motion then easing in.
  - There is no crossfade: two identical semi-transparent layers (the shadow, edges) visibly darken while they overlap.
  - The 3D turn-in reveal is used in the showcase, not on the site, because it can't start without a visible jump from a still that is already on screen.
- **Idle:** about 7° sway over 14 s, a 1° roll and a 1.3 cm float (in shoe-length units). Cursor parallax up to about 12°.
- **Drag:** horizontal drag turns the shoe, with inertia; after 2.8 s it eases back to the composed pose by the nearest full turn. Touch drag is horizontal only (`touch-action: pan-y`), so the page still scrolls. Arrow keys turn it too.
- **Colourway change (1.1 s):** the new colour travels heel to toe across the real parts, with a soft edge. Roughness, sheen and clearcoat ease together. The studio sweep, the key and rim light tints and the section tone follow the same blend.
- **Reduced motion:** no reveal, idle or cursor motion; colourway changes take 0.35 s; the scene renders only on demand.
- **Scroll reveals (Phase 4, below the hero):** declared in markup (`data-reveal`, `data-stagger`, `data-parallax`) and run by `src/motion/useScrollMotion.js`.
  - Kinds: fade and lift by 22 px; a mask that uncovers upwards while the image settles from a 1.08 zoom; a hairline drawn from the left; and staggered groups 80 ms apart. Each plays once at 88% of the viewport height and never reverses.
  - Parallax: only the Lookbook's concrete and light-trail frames and the closing "01". At most ±8%, eased, from 768 px up, never on phones.
  - Transforms, opacity and clip-path only. Content already on screen when a section mounts is never hidden.
  - GSAP runs the tweens and is loaded on demand. It is the same chunk the hero already uses.
  - **ScrollTrigger is not used.** It keeps a requestAnimationFrame loop running for as long as it is enabled, which measured at about 3% of the main thread with nothing moving. A passive scroll listener checks pending reveals instead, so with nothing moving, nothing runs.
  - Reduced motion: no reveal is set up at all.
  - Waiting content is hidden with opacity, never `visibility` (Phase 6.4 fix), so it stays focusable and readable by screen readers. Focus moving into a section reveals the whole section at once.
- **Colour Evolution:** the room changes over 1.1 s. `--bg`, `--sweep`, `--ink` and `--paper` are registered CSS properties, so the background, type and rules move together. The renders cross-fade over 0.9 s and drift 2.5% in the direction of travel. The edition name and materials fade in. The ghost name re-enters over 1.1 s.

## Homepage composition

The order is the brief's Section 4 order.

1. **Announcement bar:** removed in Phase 5.1. Its "Free returns, 30 days" was an invented policy, and nothing replaces it.
2. **Header:** transparent over the hero; solid with blur after scrolling. Its ink follows the tone of the section beneath it.
3. **Hero:**
   - Headline bottom-left at about 10vw, with the shoe floating on the right over a ruler and inside crop marks.
   - A bottom rail holds the scroll cue, the six colourway chips and "Drag to explore".
   - Below 1024 px the layout stacks: headline, shoe, copy.
4. **Colour evolution:** full screen. The shoe is in profile, with a ghost edition name behind it.
   - The selected edition shows its name and code. Material notes sit bottom-right.
   - Six edition controls work as a radio group: arrows, Home and End, plus previous/next buttons and a horizontal swipe on the shoe.
   - Each edition is a pre-rendered still. There is no second WebGL canvas.
   - The hero's colourway is deliberately not driven from here.
5. **Design in motion:** three close-ups (heel, lacing, midsole and outsole), alternating sides.
   - Each image uncovers on scroll, then markers appear on the parts.
   - Marker positions are measured from the renders by `scripts/render-parts.mjs` and stored in `src/data/partAnchors.js`, not placed by eye.
6. **Anatomy (dark):** the assembled inner-side view. The exploded view stays held back.
   - Eight component groups. Selecting one dims the render and lays that group's own pixel-aligned render on top (`public/images/renders/parts/`), with a marker on its measured position.
   - Mouse hover and keyboard focus preview a part; click or Enter pins it; Escape clears.
   - On desktop the image stays pinned beside the list. On mobile it is pinned under the header above the list.
7. **Featured editions:** the same asymmetric grid; portrait plates are 4:5.
   - Each plate is lit in its own colourway and shows code and collection.
   - The whole tile is one link. Hover and focus lift the shoe and show "View edition"; on touch screens that cue is always visible.
   - Prices are marked "for illustration".
8. **Lookbook (dark), "Campaign 01":** eight frames in three spreads plus a closing band.
   - Spread one: product and concrete. Spread two: a material triptych. Spread three: architecture and movement.
   - Renders and Unsplash photographs are never combined in one frame. Every caption says "Render" or "Photo, <photographer>".
   - No call to action: the "Open the lookbook" button was removed (Phase 6.0 correction) because it led to a holding page.
9. **Philosophy:** "FORM FOLLOWS MOVEMENT." with four principles: Precision, Proportion, Form, Movement.
   - The plan-view figure has length, width and centre guides, captioned as drawn guides, not measurements.
10. **Final statement:** the shoe returns over a ghost "01", which drifts slightly. "The future / in motion." rises line by line, followed by the CTAs.
    - The float render's baked shadow runs off its bottom edge, so it is faded with a CSS mask here. The stills the hero uses are untouched.
11. **Footer:**
    - The newsletter is marked "Not connected". It validates on the front end only, with aria-invalid and a polite live message, and after submit it says nothing was sent or stored.
    - Link columns sit in a labelled `nav`. The 3D model and photo credits are at the bottom.
    - **Columns (Phase 6.0):** Shop (All editions, Men, Women, Your bag), Collections (All, Studio, Night, Terrain), and AERFORM 01 (The shoe, Design studio, Innovation, Our story).
    - The Customer care column (Shipping, Returns, Size guide, Care for your pair), Contact and Lookbook are gone. They pointed at pages and policies that don't exist.
    - "Your bag" is a button that opens the drawer.
    - **Bottom row:** logo, social labels and the copyright. Privacy, Terms and Cookies were removed (Phase 6.0 correction); they return only with real policy pages.

## Navigation and inner pages (Phase 6.0)

- **Header:**
  - The links are Collections, Shop all, Men, Women, Innovation and Our Story.
  - The shop is one route, with the audience in the URL. Every edition is offered to both (EU 36–46), so Men and Women are views, not separate catalogues.
  - One rule decides the current link: `components/navigation/active.js`. It is shown by an underline and full opacity (not colour alone) and announced with `aria-current="page"`.
  - The mobile menu marks the current link the same way, with a champagne index number and an underline.
- **Mobile menu:** the Lookbook and Contact links are removed. Design studio stays.
- **Inner page opening:** `PageIntro`, the studio sweep with the eyebrow, a `display-l` h1 and the lede. The holding pages use it too.
- **Section heading:** `SectionHeader`, the homepage editions heading, now shared.
- **Collections, Innovation and Our Story:** built in Phases 6.2–6.4. See their sections below.
- **Collection photographs:** six Unsplash mood photographs, two per collection (`CREDITS.md`). Three are on Collections and three on Our Story, each captioned with the photographer.

## Shop (Phase 6.1)

- **Opening:** `PageIntro` with the audience title (All editions, Men, Women) and one lede. All: "AERFORM 01 in six editions. One size run, EU 36–46." Men and Women: "The same six editions, offered to everyone. One size run, EU 36–46." "EU 36–46" never breaks across lines. Men and Women have no lead images of their own: they are the same catalogue.
- **Controls:** the audience switch (links, in the URL), the edition count, the sort ("Edition order", then price both ways) and a "Collection" filter (All, Studio, Night, Terrain) as underlined text buttons, matching the switch. On phones the "Collection" label sits above the buttons, so all four stay visible. Every control is at least 44 px tall.
- **Editorial layout, not a regular grid:** on desktop, rows alternate large and small tiles ([large small], [small large], …); the large tile spans two columns and fills the row's height. A lone last tile is large. With a filter (two editions) the pattern still reads as one large and one small. Tablets and landscape phones get two even columns, phones one.
- **Design your own:** a full-width studio-sweep tile always ends the list, filtered or not: eyebrow "Customisation Studio", title "Design your own", "Start from any edition and restyle ten regions using the colours and finishes of the six editions.", link "Open the studio". The Chalk render beside it is decorative.
- **Tiles:** as on the homepage, plus the full finish line (at most two lines). On desktop with a fine pointer, hovering a tile cross-fades to the side view (300 ms, opacity only; the existing slight lift stays). Nothing depends on hover: on touch the side view isn't rendered or loaded.
- **Changing filter or sort:** the list fades in (0.25 s, opacity only), with no layout animation. The new count is announced politely ("2 editions in Night").
- **Note:** "Prices are illustrative. AERFORM is a concept by ActoElevate, and nothing is sold." at the end of the page.
- **Finish lines** (`products.js`): short ones on every tile, full ones on the Shop. They name only what the renders show: colour, matte, satin, gloss or metallic-looking finish, and the parts (upper, side panels, eyelets). No materials or construction.

## Collections (Phase 6.2)

- **Intro:** "Three collections. Six editions." with an outlined ghost "03", and in-page links (Studio, Night, Terrain). Each link is `aria-current="location"` when its band is the one in the URL.
- **Three bands, each a mood:**
  - Studio on warm, light;
  - Night on graphite, dark and mirrored (photo left, render right);
  - Terrain on sand, light.
- **Band contents:**
  - Row one: a floating render of one edition in its own studio sweep, with crop marks, beside a mood photograph.
  - Row two: the two edition tiles beside a close-up render.
  - On phones and tablets the photograph and the close-up are inset to two thirds of the width, so they don't dominate.
- **No tile sits on its own colour:** the band grounds were chosen so no edition's studio colour matches the band.
- **Compare ("Side by side."):** six side renders with code, collection, name and price, then Shop all editions and Open the studio.
- **Images:** `Plate` frames every image with a numbered caption. "Photo, <photographer>" or "Render" tells them apart.

## Innovation (Phase 6.3)

- **Framing:** "A study in form." A design study of the prototype model, not engineering. No measured or tested property is claimed.
- **Anatomy in 3D:**
  - The viewer is pinned: sticky on desktop; on tablets and phones, a short strip under the header.
  - Seven steps beside it: Upper, Side panels, Lacing, Eyelets, Heel, Midsole, Outsole.
  - Each step turns the camera to the Studio's shot for that part and lights the part; the rest fade towards the studio colour.
  - Edition: Graphite, because its faded parts stay legible. The Outsole step switches to Silver, whose grey outsole reads on its pale studio. The caption says so.
  - Auto-turn starts paused here. Reduced motion: the camera moves at once.
- **Close-ups:** three renders on graphite, with numbered markers on the measured part positions.
- **Five finishes:** Matte, Satin, Gloss, Lustre and Metal. Each has an example render and the parts and editions that use it, generated from the Studio's option data. They describe the rendered look, never a material.
- **"As it is.":** a prototype model; outer parts only; no exploded view, and why; a design study. Then the model credit with licence and source links.

## Our Story (Phase 6.4)

- **Voice:** the brand speaking about form, never a company history. No founders, years, places, factories or numbers.
- **Sections:**
  - "Air, given form." (the name, ghost "AER");
  - "Form before decoration." (vision);
  - "Four principles.": the homepage's four, word for word, each paired with a render and one sentence on what it shows; renders and text alternate sides;
  - "One shape, six editions.": a dark editorial strip, staggered on wide screens, each edition to its product page;
  - "Three moods.": three photographs and two renders in an offset grid on graphite;
  - "Plainly put.": the concept statement.
- **Honesty:**
  - the photographs are labelled as photographs of places, not of AERFORM;
  - the concept section says AERFORM is a concept by ActoElevate, that nothing is sold, and that the model is a credited prototype.

## Claims (copy rules for the product)

Copy describes only what the model's geometry and materials show:
- the counts of laces, eyelets and panels;
- the shapes;
- that the midsole is one continuous piece.

The edition finish lines were replaced with approved wording in Phase 6.1. The collection one-liners in `products.js` ("reflective", "built for the long way round") are not approved and stay hidden (decision of 20 Dec); don't show them. "Premium performance and lifestyle footwear" (`BRAND.shortDescription`) must not be used on the site either.

There are no claims about cushioning, grip, support, durability, performance or internal structure. "Foam", "moulded" and "stitched" were removed because nothing verifies them. The Philosophy principles are design intent, not specifications.

## Product page and Customisation Studio (Phase 5)

**Layout.**
- **Desktop:** the 3D viewer takes 7–8 of the 12 columns and is sticky; the buy panel scrolls beside it.
- **Below 1024 px:** the viewer comes first (62svh).
- **With the Studio open on a screen at least 600 px tall:** the viewer is pinned under the header at `--pin-h` = clamp(240px, 32svh, 320px), including its control strip.
  - The shoe is width-limited in that box, so it stays about the same size as in a taller box. The options get about 60% of the screen.
  - On short (landscape) screens it is not pinned.
  - The Studio scrolls to just under the pinned viewer (`scroll-margin-top`).
- The viewer's controls sit in a strip under the stage, never over the shoe.
- **Add to Bag bar:** a compact bar appears on phones once the main button has scrolled away, but not while the Studio is open. There, the "Your design" box has its own Add to Bag button below 1024 px. It uses the same handler and size check, so there is one sticky layer fewer.
- **Header:** logo, primary navigation, the bag, and the menu below 1024 px.
  - The inactive Wishlist icon was removed in 5.1, and the inactive Search and Account icons in 5.2.
  - The product page's wishlist toggle still stores designs locally; there is no wishlist view.
- **Saved designs (5.2):** a "Saved designs (n)" disclosure under the Customise button, closed by default.
  - Each entry shows its code, edition, number of changes, when it was saved, and each change with a swatch.
  - **Restore** goes to that design's edition page with the Studio open. A design currently showing reads "Showing". An unsaved custom design being replaced is saved first.
  - **Delete** shows "Deleted … Undo" and moves focus to the next entry.
  - **Storage:** the data format is unchanged from Phase 5. Entries naming an unknown edition, part or option are dropped (never reinterpreted), and the panel says how many. Saved designs stay separate from the bag.
  - The panel opens by itself when a design is saved, or auto-saved on an edition switch.
  - Restore and Delete are 44 px tall. The Studio's region chips are 44 px too (were 38).

**Viewer.**
- One canvas, reusing `ShoeStage` in a product mode:
  - the shoe stays where it was turned;
  - zoom 1–1.9 (buttons, pinch, Ctrl+wheel, +/− keys);
  - 0 or the reset button returns to the composed view;
  - a slow auto-turn starts after 6 s without input, can be paused, and is off with reduced motion.
- The still render shows first and stays as the fallback.
- Frames stop off screen and in background tabs.

**Studio rules.**
- Regions are real, separate parts of the model, each rendered alone to confirm it (`docs/phase5/parts`).
- Options are only the colour-and-finish combinations the six editions already use for that region. No other colours exist, so every option is one the 3D shoe shows exactly (`docs/phase5/options`).
- Near-identical edition colours (ΔE < 8, same finish) are offered as one option. That is why laces and midsole have two options each, and the Studio says so.
- A custom design is never named or coded like an edition. It is "AERFORM 01, custom design", with a code `CU <edition>-<hash>` and "Based on CW 0x … Not an official edition."
- The studio light follows the base edition.
- The highlight fades every other part towards the studio background (a shader uniform that is a no-op at 0, so the hero is untouched).

**State.**
- Three separate stores, each in localStorage:
  - design (edition, overrides, size, quantity, plus up to 6 saved designs);
  - bag;
  - wishlist.
- Everything read from storage is validated. Anything invalid is dropped, never reinterpreted.
- Switching edition with a custom design saves the design first, so nothing is lost silently.
- A design travels to the 3D layer as a "look key" (`chalk` or `chalk|laces:graphite`), so the existing colourway transition handles custom designs too.

**Bag.**
- A frontend prototype with no backend. It opens as a drawer from the header and from Add to Bag.
- A line is one design in one size; anything else is a separate line.
- Custom lines keep a small thumbnail captured from the live shoe at the composed pose.
- Checkout is shown disabled with "Checkout is not available in this concept."

**Copy (extends Claims).**
- Materials and construction describe what the model shows. No materials are named, because none are specified.
- There is no care section, because no care information exists.
- Shipping and returns are marked illustrative, with no invented terms.
- The concept product description and FAQ state plainly that nothing is sold.

## Headings

No heading width is set in `ch`. A `ch` value can stay at the fallback font's width after the web font swaps in, which caused the broken wraps in "One form. Six expressions." and the footer heading. Those headings now use explicit line breaks.

## 3D architecture (for the swap to a final model)

- `src/config/parts.js`: canonical part names. Colourways are written only in terms of these.
- `src/config/models.js`: per model, the GLB url, its mesh-to-part map, the studio groupings, the textile parts and a transform correction.
- `src/data/colourways.js`: per part colour, roughness, metalness, sheen and clearcoat, plus `env` for the surroundings.
- `src/three/shoeMaterials.js`: framework-agnostic. Shared by the live scene and the product render tool, so product images and the interactive shoe always match.
- `scripts/build-model.mjs`: rebuilds `public/models/aerform-01.glb` from the original Shopify file.
- `src/three/shots.js`, `studio.js`, `rig.js`: camera presets, the studio lighting and the motion state. The live scene, the render tool and the showcase all use them, so stills and the live shoe share pose and light.
- `scripts/render-products.mjs` + `tools/render.html`: product images rendered from our own model.

## Reel (9:16) composition

- **Camera:** closer to profile than the site hero, so the shoe can fill about 88% of the frame width. The toe is raised on a diagonal.
- **Position:** the shoe sits above centre.
- **Caption:** below the shoe, in this order:
  - the code line;
  - the edition name, large, in the display face;
  - a short rule;
  - the tagline.
- **Wordmark:** top left.
- **Interface zones:** the right edge and the bottom ~20% are left clear for Instagram's interface. These are approximate zones, not an official spec.
- **Turntable framing:** the turntable uses a pulled-back variant of each format's shot, because the heel swings towards the camera.
- **Checking:** `scripts/check-framing.mjs` checks every sequence against safe margins.

## Exploded view (held back)

The exploded view isn't used on the site.

- **Phase 2 version:** the parts were in the wrong positions (fixed). Once corrected, it had two problems:
  - the upper, separated from its tongue and collar, read as a slipper;
  - the baked ambient occlusion, made for the assembled shoe, shows as grey blotches on the separated tongue.
- **Best honest variant, "stack":** in `tools/render.html?a=exploded&x=stack&ao=0.5`. The upper stays one assembly; only the sole layers, eyelets and laces separate, and the AO is reduced. It is better, but not convincing enough:
  - the outsole is a thin shell in this model, so on its own it floats as a wire-like line;
  - faint AO marks remain on the tongue;
  - separating the sole exposes that there is no insole or strobel layer.
- **What would fix it:** a model with real internal layers. Inventing them isn't an option.
- **Anatomy section:** now shows the assembled medial view, with the same layout.

## Known limits of the prototype model

- 22.7k triangles, 2K textures. Macro close-ups of the knit go soft; the heel, laces and sole hold up.
- No internal parts: there's no separate insole or foam core, so the anatomy shows only outer parts.
- The midsole and outsole split comes from the tread's own texture island, so it's real, not painted.
- The upper and the lining are one connected surface, split by texture, so the lining can't move independently in the exploded view.
- The shape is a generic knit runner. It is **not** the final AERFORM design.
