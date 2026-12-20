# Credits and licences

## 3D model: PROTOTYPE, not the final AERFORM asset

| | |
|---|---|
| **Used as** | `public/models/aerform-01.glb`, every 3D view, and every product render in `public/images/renders/` |
| **Original** | "Materials Variants Shoe" © 2021 Shopify |
| **Source** | https://github.com/KhronosGroup/glTF-Sample-Assets/tree/main/Models/MaterialsVariantsShoe (file `glTF-Binary/MaterialsVariantsShoe.glb`, downloaded 17 Dec 2026; the original is kept in `assets-src/`) |
| **Licence** | Creative Commons Attribution 4.0 International (CC BY 4.0): https://creativecommons.org/licenses/by/4.0/ |

### What CC BY 4.0 requires of us (section 3(a) of the licence)

When we share the model, or anything made from it (the GLB, renders, screenshots, the reel), we must:

1. **Credit the creator:** Shopify, with the copyright notice "© 2021 Shopify".
2. **Name the licence:** "CC BY 4.0", with a link to it.
3. **Link to the source:** the Khronos URL above.
4. **Say it was modified.** We changed it, so the credit must say so.
5. **Add no extra restrictions:** no terms or technical measures that stop others doing what the licence allows.
6. **Imply no endorsement:** nothing may suggest that Shopify endorses AERFORM or ActoElevate.

The credit may be given "in any reasonable manner based on the medium". How we do it:
- **Site:** a line in the footer on every page, linking to the licence and the source. The text comes from `MODELS['aerform-01'].credit` in `src/config/models.js`.
- **GLB:** the `asset.copyright` field holds the same notice.
- **Reel and social posts:** put a short credit in the caption, for example: "Prototype 3D shoe adapted from 'Materials Variants Shoe' © 2021 Shopify, CC BY 4.0."

### What we changed (`scripts/build-model.mjs`)

1. Baked the transform; centred and scaled the shoe to length 1.
2. Split the single mesh into 11 named regions:
   - from its own connected components: laces, eyelets, tongue, tongue trim, heel tab, heel counter, accents, sole, upper shell;
   - the upper shell split into upper and lining by its "midnight" texture;
   - the sole split into midsole and outsole by the tread's texture island.
3. Removed the three colour textures and the `KHR_materials_variants` extension. Colours now come from our own colourway data.
4. Removed raised "///FOAM" lettering and a slash mark on the tongue patch from the normal map.
5. Re-encoded the textures as WebP (ORM reduced to 1024 px) and compressed the geometry with meshopt.

### Why the pmndrs "shoe-draco.glb" is not used

That file (in `pmndrs/examples`, MIT-licensed code) is the same Shopify shoe split into 8 materials: same 22,700 triangles, same texture names. Its example lists no asset source, and it's dated Dec 2020, while Khronos credits the model as © 2021 Shopify. We couldn't verify where it came from, so we did our own split from the original file instead.

## Product imagery

Every product image in `public/images/renders/` is rendered from the model above by `scripts/render-products.mjs`, so the CC BY credit above covers them too.

## Photography (Lookbook mood frames, placeholders)

The Lookbook on the homepage mixes our renders with five Unsplash photographs:
- **What they show:** architecture, surfaces, material and light.
- **What they don't show:** footwear, people or brand marks. Each was checked by eye at full size for logos, text and footwear, and none was found.
- **How they are labelled:** on the page as "Photograph" with the photographer's name. Renders are labelled "Render".
- **How they were found:** Unsplash search through Composio (`GETANYAPI_UNSPLASH_SEARCH_PHOTOS`) on 17 Dec 2026. Only images.unsplash.com files were used; nothing came from Unsplash+.
- **Licence:** the [Unsplash License](https://unsplash.com/license) permits free commercial and non-commercial use and modification. Attribution is not required, but we give it.
- **Our changes:** resized to WebP by `scripts/optimise-photos.mjs`. The originals are in `assets-src/photos/`. Two were graded, as noted in the table.

| File (`public/images/photos/`) | Photograph | Photographer | Changes |
|---|---|---|---|
| `concrete-stairs` | https://unsplash.com/photos/concrete-stairs-leading-into-darkness-with-dramatic-lighting-JmtEV6N3YQ4 | Jimmy Liu (https://unsplash.com/@jimmy__liu) | resized |
| `concrete-blocks` | https://unsplash.com/photos/grayscale-photography-of-concrete-blocks-9DRX_cW48RQ | uve sanchez (https://unsplash.com/@uvesanchez) | resized |
| `wall-light` | https://unsplash.com/photos/concrete-wall-with-geometric-light-and-shadow-u7VDgNGb78w | Bernard Hermant (https://unsplash.com/@bernardhermant) | resized, saturation 0.6 |
| `knit-macro` | https://unsplash.com/photos/white-knit-textile-on-white-surface--ikp7hwRJ_M | engin akyurt (https://unsplash.com/@enginakyurt) | resized |
| `light-trails` | https://unsplash.com/photos/an-orange-and-black-background-with-lines-O1k051lk3Qo | Rob Farella (https://unsplash.com/@robseize) | resized, saturation 0.55, brightness 0.92 |

### Collection mood photographs (chosen in Phase 6.0, placed in 6.2 and 6.4)

Six more Unsplash photographs, two for each collection. Where they are used:
- **Collections (Phase 6.2):** studio-ribs, night-tunnel and terrain-dunes, one in each collection band.
- **Our Story (Phase 6.4):** studio-raking-light, night-colonnade and terrain-moss, in the "Three moods" section.
- **Labels:** each is captioned on the page with the photographer's name, and labelled as a photograph.
- **How they were found:** the same search, on 18 Dec 2026.
- **How they were checked:** the same way. Each was looked at full size for people, footwear, logos and text.
- **Noted on two of them:**
  - `night-tunnel`: a small sign and a barrier sit at the far end of the tunnel. They are illegible, carry no brand mark, and are about 50 px wide at the 1200 px size.
  - `studio-ribs`: an abstract interior crop that appears to be a well-known public building. This is unverified, and the photo shows no name or mark.
- **Grading:** three were graded toward the palette, as noted in the table.
- **Rejected:** a layered sandstone close-up (Florian Schindler) was too heavy to use. It came to 675 KB at 1200 px, and still 388 KB after visible softening.

| File (`public/images/photos/`) | For | Photograph | Photographer | Changes |
|---|---|---|---|---|
| `studio-ribs` | Studio | https://unsplash.com/photos/curved-white-structural-ribs--n5F3fH0lIY | Ryan Shumway (https://unsplash.com/@shumzilla) | resized |
| `studio-raking-light` | Studio | https://unsplash.com/photos/sunlight-streaks-across-a-textured-concrete-wall-QbCcwYbiaQk | Yanhao Fang (https://unsplash.com/@alamanga) | resized |
| `night-colonnade` | Night | https://unsplash.com/photos/a-row-of-pillars-lit-by-a-street-lamp-rbTFdOEjlxE | Nhan Hoang (https://unsplash.com/@httnhan) | resized, saturation 0.7 |
| `night-tunnel` | Night | https://unsplash.com/photos/empty-hallway-with-lights-turned-on-soQB8zlec6w | Bruno Thethe (https://unsplash.com/@bruthethe) | resized |
| `terrain-dunes` | Terrain | https://unsplash.com/photos/sandy-dunes-create-textured-patterns-djL-llLanHo | Shubham Dhage (https://unsplash.com/@theshubhamdhage) | resized, saturation 0.75 |
| `terrain-moss` | Terrain | https://unsplash.com/photos/dark-rocks-covered-in-vibrant-green-moss-TCOLTsHgaK8 | Yanping Ma (https://unsplash.com/@maro_of_sengu) | resized, saturation 0.7, 0.6 px blur |

None of these photos shows AERFORM, and the page doesn't suggest otherwise. They are mood references set beside renders. Replace them with commissioned photography before any real launch.

## Fonts

- **Space Grotesk** (Florian Karsten) and **Inter** (Rasmus Andersson), both under the SIL Open Font License 1.1.
- Self-hosted through `@fontsource-variable`.

## Icons

Lucide (ISC licence).
