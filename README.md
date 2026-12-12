# ပုံရိပ် daily · The Ponyeik Daily — Burmese Newspaper Photobooth

A browser photobooth that sets your portraits as a page of a vintage Burmese newspaper.
Take three or four photos, choose a layout, write your own headline, and download the finished
front page as a PNG or an A4 PDF. Everything (camera, capture, image processing, export) runs locally in the
browser: your photos never leave your device.

## Features

- **Photobooth capture**: a 3- or 4-frame session with a three-second countdown per frame, retake
  and restart; switch between the device's cameras.
- **Four newspaper layouts**: front page, booth strip, broadsheet spread and society page (see
  [Templates](#templates)).
- **Bilingual typesetting**: headlines, captions and dates in Myanmar script and English, with
  Myanmar numerals and a Yangon-time dateline.
- **Print treatments**: photo tone, halftone screen and paper stock, applied with seeded randomness
  so every edition looks like real newsprint.
- **Landmark backgrounds**: each language edition has a city landmark (Shwedagon Pagoda, Yangon ·
  Elizabeth Tower, London · Cologne Cathedral · Shibuya Crossing, Tokyo). The front page shows it as
  a faint pen sketch behind the lead story; in the editor any layout can print a landmark, or the
  reader's own photo, beneath the page in mono, sepia, halftone or original, with position, zoom,
  opacity and tone controls kept per layout.
- **Live weather box**: current conditions in Yangon from the keyless Open-Meteo API.
- **Export**: a full-resolution PNG of the page, an A4 PDF of the same page, plus the individual photographs with or without
  the print treatment.

## Tech stack

React 18 · TypeScript · Vite 6 · Tailwind CSS 4 · HTML Canvas 2D · Fontsource (Noto Serif / Sans
Myanmar, Old Standard TT). No backend and no advertising. Anonymous daily visitor counts come from
Google Analytics 4 (`public/analytics.js`); photos and anything typed are never sent.

## Run

Requires Node.js 20 or newer.

```bash
npm install
npm run dev          # http://localhost:5173
npm run build        # type-check + production build into dist/
npm run preview      # serve the production build
```

The camera only works in a secure context. `localhost` counts as secure; to try it on a phone,
run `npm run dev:phone`, which serves the app over HTTPS with a self-signed certificate on your
local network (accept the browser warning on the phone). The dev server listens on all network
interfaces so that other devices on your network can reach it.

**Browser support:** a recent Chrome, Edge, Safari (14.1+) or Firefox (125+). Myanmar line
breaking needs `Intl.Segmenter`, and the camera needs `getUserMedia`.

## How it works

```
src/
  camera/        useCamera (MediaDevices lifecycle, switching, errors) · capture (frame → canvas)
  session/       usePhotoSession (3/4 frames, retake, restart) · useEdition (layout, copy, treatment)
  processing/    filters (tone, halftone, grain, vignette) · paper (procedural newsprint)
  render/        renderer (layout-unit drawing API, Myanmar-aware wrapping) · compose · templates/
  components/    landing/ · camera/ · editor/ · ui/
  lib/           fonts (load-before-draw), myanmar (numerals, dates, segmentation), download
```

**Preview = export.** The editor preview, the layout thumbnails, the landing-page specimens and the
PNG export all go through `render/compose.ts → drawComposition()`. Effects are defined in layout
units with seeded randomness, so the only difference between preview and download is resolution.

**Myanmar typography.** Noto Serif Myanmar (headlines) and Noto Sans Myanmar (body) are bundled via
Fontsource and explicitly loaded with `document.fonts.load()` — including the Myanmar unicode-range
subset — before any canvas text is drawn. Line wrapping uses `Intl.Segmenter` (ICU's Burmese word
dictionary) and never splits a grapheme cluster. Myanmar text is never letter-spaced.

**Privacy.** No photo data is sent anywhere. The weather lookup carries Yangon's fixed coordinates
and nothing about the user (no cookies, no referrer). Visits are counted anonymously with Google
Analytics 4 (`public/analytics.js`): advertising, ad personalisation and Google signals are off, and
its only storage is the `_ga` cookies; it does not run on a local dev server. Camera tracks are stopped when leaving the booth, with the
booth's camera switch, when the tab is hidden (restarted on return), and on page hide. Photos and
their filtered copies are released when they leave the session. See [SECURITY.md](SECURITY.md) and
[docs/security-audit.md](docs/security-audit.md).

## Templates

| id | name | photos |
| --- | --- | --- |
| `front-page` | ရှေ့မျက်နှာ · Front Page | lead + columns (3 photos adds a story column) |
| `strip` | ဓာတ်ပုံတန်း · Booth Strip | single column, height grows with count |
| `broadsheet` | သတင်းစာ ဖြန့်ချပ် · Broadsheet Spread | landscape; story + classified ad + picture grid |
| `society` | လူမှုရေး စာမျက်နှာ · Society Page | oval cameos; story or pull-quote |

**Landmark artwork.** The four landmark drawings in `src/assets/landmarks/` are pen-and-ink
sketches traced from photographs by `scripts/landmarks/sketch.mjs`: contour strokes follow the edges,
hatching builds up with the shadows, and the sky is left as bare paper. To redraw one, put a photo
at `scripts/landmarks/source/<name>.jpg` (not committed) and run
`node scripts/landmarks/sketch.mjs <name>` (macOS; photos are decoded with `sips`). Use photos you
have the right to adapt. `render/landmarks.ts` holds the
language mapping and the background layer, which `drawComposition()` prints after the paper and
before the template, so preview, PNG and PDF match.

Add a template by implementing `Template` in `src/render/templates/common.ts` and registering it in
`templates/index.ts`.

## Licence

The code is released under the [MIT License](LICENSE).

The bundled fonts keep their own licences: Noto Serif Myanmar, Noto Sans Myanmar and Old Standard TT
are distributed under the SIL Open Font License 1.1 (via Fontsource). Weather data comes from
[Open-Meteo](https://open-meteo.com/) (CC BY 4.0).

### Photo credits

The four landmark sketches in `src/assets/landmarks/` (Shwedagon Pagoda, Elizabeth Tower,
Cologne Cathedral and Shibuya Crossing) were redrawn as pen-and-ink sketches by Min Khant Thaw
from photographs on [Unsplash](https://unsplash.com), used under the
[Unsplash License](https://unsplash.com/license). The original photographs belong to their
photographers and are not included in this repository. The sketches are not covered by the
MIT License.

Thank you to the Unsplash photographers. If you took one of these photographs and would like to
be credited by name, or would like the sketch removed, please [open an issue](https://github.com/burmesetales/ponyeikdaily-photobooth/issues)
and it will be done promptly.
