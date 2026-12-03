# Havenora: AI image & video prompt pack

Goal: photo-real visuals for the scroll story (blueprint → house → interior) and the still slots,
matching the feel of the demo video. Generate them in your AI tools, drop the files into
`tools/incoming/`, then run the import commands at the bottom.

Works with: **Google Flow / Veo 3**, **Kling 2.x**, **Runway Gen-4**, **Higgsfield**, **Luma** (video),
and **Midjourney v7**, **Gemini (Nano Banana)**, **ChatGPT image**, **Flux Kontext** (images).

---

## 0. The one rule: same house, same camera

The scroll story only feels like one shot if every keyframe shows **the same villa from the same
camera position**. Do not generate each keyframe from scratch. Instead:

1. Generate the **finished villa (K4)** first and pick the best one. This is your master image.
2. Make every other keyframe by **editing the master image** (Gemini / ChatGPT image edit / Flux Kontext):
   "keep the exact same camera, framing, landscape and sky, but …".
3. Animate between keyframes with **first frame + last frame** video generation.

### Villa description (paste into every prompt)

> A modern Mediterranean luxury villa on a dry coastal hillside above a calm sea: two stacked
> horizontal volumes, white smooth plaster upper floor cantilevered over a ground floor of
> floor-to-ceiling glass and warm travertine stone walls, thin flat roof slabs with deep overhangs,
> wood soffits, slim black steel columns, a long rectangular infinity pool with travertine deck in
> front, olive trees, wild dry grasses and low Mediterranean shrubs around it, distant hills across
> the bay.

### Style tail (paste at the end of every prompt)

> photorealistic architectural photography, shot on a full-frame camera, 35mm lens, golden-hour
> sunset light, sun low on the horizon to the left, warm orange horizon fading to soft blue sky,
> subtle haze, natural colours, crisp detail, high dynamic range, 16:9, no text, no watermark,
> no people

---

## 1. Story keyframes (images, 16:9, at least 1920×1080, ideally 2560×1440)

Camera for K1 to K4: elevated three-quarter view from the land side, about 15 m away and 8 m up,
looking at the villa with the sea and sunset behind it. The villa sits centre-right, leaving calm
space on the **left third** for headline text.

| Key | Edit prompt (applied to the master K4) |
|---|---|
| **K4: Finished** (master; generate this one fresh) | *[villa description]*, early dusk, warm interior lights glowing through the glass, turquoise pool lit from within, small garden lights along the deck, *[style tail]* |
| **K3: Structure** | Same camera, framing, landscape and sky. Replace the finished villa with the same building under construction: raw grey concrete frame, slabs and columns complete, no glass, no plaster, empty unfinished concrete pool shell, some timber formwork and rebar, construction dust. Daylight sunset, no interior lights. |
| **K2: Foundation** | Same camera, framing, landscape and sky. Only the concrete foundation slab and the excavated pool pit remain on the levelled hillside plot, with fresh concrete, a few rebar starter bars and surveyor stakes. No walls. |
| **K1: Hologram** | Same camera and landscape. The empty levelled plot with a large blue architectural blueprint sheet lying on the ground; glowing white holographic wireframe lines rise from the blueprint and trace the outline of the villa in 3D, light streaks, soft bloom. |
| **K0: Blueprint** | Close-up of two hands holding a large blue architectural blueprint of a modern villa (white line drawing, floor plan and elevation), held up in front of the same sunset coastal hillside and sea, background softly out of focus, the blueprint fills the lower two-thirds of the frame. |
| **K5: Interior** | Inside the finished villa's living room at dusk, looking out through floor-to-ceiling glass doors towards the sea and sunset; low cream linen sofa, travertine coffee table, oak floor, warm recessed lights, minimal styling, *[style tail]* |

Tip: if an edit drifts (house shape changes), re-run with "keep the building silhouette and position
identical" and lower creativity/strength.

---

## 2. Story video clips (first-frame → last-frame, 5 s each, 1080p, 24 fps)

| Clip | First → Last | Motion prompt |
|---|---|---|
| **S1** | K0 → K1 | The blueprint is lowered and laid onto the hillside; glowing white lines lift off the paper and draw the villa in 3D light. Smooth slow camera rise and pull-back. |
| **S2** | K1 → K2 | The holographic lines solidify into a concrete foundation slab and pool pit; the blueprint fades away. Locked-off camera, very slow push-in. |
| **S3** | K2 → K3 | Time-lapse construction: concrete columns, walls and floor slabs rise from the foundation, construction dust. Locked-off camera. |
| **S4** | K3 → K4 | Time-lapse finishing: plaster, stone cladding and glass appear, the pool fills with turquoise water, the sun sets and warm interior lights turn on. Locked-off camera. |
| **S5** | K4 → K5 | Cinematic smooth dolly forward across the pool deck and through the open glass doors into the living room, slight motion blur, ending on the sea view. |

Settings: no camera shake, no cuts, no text. Generate 2 or 3 takes of each and keep the smoothest.
Export each as MP4. Upscale to 1080p or higher if your tool offers it.

---

## 3. Still images (AI or stock photos)

Stock alternative: unsplash.com or pexels.com (free licence), using the search terms below.

| File name | Size | Prompt / search |
|---|---|---|
| `keys.jpg` | 16:9, ≥2560 px | The finished villa (K4) at blue-hour dusk from a low, wider angle, all lights on. *Search: "modern villa pool dusk"* |
| `mask.jpg` | 16:9, ≥2560 px | Same villa from the opposite side, golden hour, pool in the foreground. *Search: "luxury villa infinity pool sunset"* |
| `stats.jpg` | 16:9, ≥1920 px | Modern concrete building under construction on a coastal hillside, sunset (shown greyscale on the site). *Search: "concrete house construction"* |
| `residential.jpg` | 3:4, ≥1200×1600 | Modern luxury family villa with pool at dusk. *Search: "modern villa exterior"* |
| `land.jpg` | 3:4 | Empty sunlit hillside building plot with surveyor stakes, olive trees, sea view. *Search: "land plot sea view"* |
| `apartments.jpg` | 3:4 | Elegant mid-rise residential apartment building with balconies at dusk, warm lit windows. *Search: "modern apartment building balconies"* |
| `flats.jpg` | 3:4 | Contemporary low-rise block of flats, warm brick and white frames, tree-lined street, golden hour. *Search: "modern block of flats"* |
| `commercial.jpg` | 3:4 | Modern glass office tower with a podium at dusk, warm lit floors. *Search: "modern office building glass dusk"* |

---

## 4. Import into the site

Put the files in `site/tools/incoming/`:

- `story-1.mp4` … `story-5.mp4` (S1–S5, joined in order), **or** one ready-made `story.mp4`
- the still images, using the file names above (`.jpg`, `.png` or `.webp`)

Then, inside `site/`:

```bash
npm run frames     # video(s) -> public/frames/story (1600px) + story-m (960px), updates frame count
npm run photos     # stills  -> public/images/*.webp (cropped and resized)
```

Reload the dev server; the site picks the new assets up automatically.
