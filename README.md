# ပုံရိပ် daily · The Ponyeik Daily — Burmese Newspaper Photobooth

A browser photobooth that sets your portraits as a page of a vintage Burmese newspaper.
Everything — camera, capture, image processing, export — runs locally in the browser.

## Run

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # type-check + production build into dist/
```

The camera needs a secure context: `localhost` works; to test on a phone, serve over HTTPS
(e.g. `npx vite --host` behind an HTTPS tunnel, or `vite preview` with a certificate).

## Structure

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

**Privacy.** No network calls with photo data, no storage. Camera tracks are stopped when leaving the
booth, when the tab is hidden (restarted on return), and on page hide.

## Templates

| id | name | photos |
| --- | --- | --- |
| `front-page` | ရှေ့မျက်နှာ · Front Page | lead + columns (3 photos adds a story column) |
| `strip` | ဓာတ်ပုံတန်း · Booth Strip | single column, height grows with count |
| `broadsheet` | သတင်းစာ ဖြန့်ချပ် · Broadsheet Spread | landscape; story + classified ad + picture grid |
| `society` | လူမှုရေး စာမျက်နှာ · Society Page | oval cameos; story or pull-quote |

Add a template by implementing `Template` in `src/render/templates/common.ts` and registering it in
`templates/index.ts`.
