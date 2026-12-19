# Painprenelle — v2 redesign proposal

Preview: **https://painprenelle.be/v2/** (after a push). Content admin: **https://painprenelle.be/v2/admin/**.
The pages are now Jekyll templates, so opening `v2/index.html` straight from disk shows raw `{{ … }}` tags; GitHub Pages renders them.

## What I found reviewing the current site

**Bugs**
- The footer email link on every page is misspelled: `mailto:info@painprennelle.be` (double "n"), so it never reaches Caroline.
- The page body still contains Mobirise filler text ("free css templates", "bootstrap template", "portfolio website templates").
- The order form posts through Mobirise's form relay (an encrypted token tied to the Mobirise app). If that service changes, orders silently stop arriving.
- Typo on the presentation page: "La pain a toujours été…"
- Footer still says © 2024.

**Stale or exposed content**
- `index2.html` and `video.html` are still live with the old phone number, old prices, old bread names and old hours (orders "jusqu'au jeudi 20h").
- `backup.zip` (7.5 MB, a full Mobirise project backup) is committed and publicly downloadable at painprenelle.be/backup.zip.
- `assets/images/background1.jpg` is a stock photo of an office.
- Duplicate images are named both with and without spaces/accents.

**UX**
- There's no strong hero and no visual identity, even though Caroline has a beautiful watercolour logo and professional photos that are mostly unused.
- The holiday notice has to be edited by hand in two places (home and Actualités).
- On mobile, all the content is one long stack of identical-looking blocks.

## What v2 does

| | |
|---|---|
| **Visual identity** | Palette taken from the watercolour: cream paper, leaf green, wheat gold. Serif headlines (Fraunces) with a handwritten accent (Caveat). Uses the real workshop photos: kneading, flour, wood fire. |
| **Order form** | Same as today: Nom, Email, Téléphone, Commande, sent through the same Formoid/Mobirise relay with the same encrypted address token, so orders arrive exactly as before. It's only restyled. (jQuery + `formoid.min.js` are copied into `v2/vendor/` for this.) |
| **Live status** | "Ouvert maintenant · jusqu'à 20h" / "Fermé · prochaine vente vendredi à 16h" / "En congé jusqu'au…", plus a highlight on today's card and the current Saturday season. |
| **One place to edit** | Holidays, hours, season months, depots and email live in `_data/reglages.yml`, editable from the CMS (see below). The holiday banner disappears by itself after the last day off. |
| **Notre histoire** | All of Caroline's original text is kept (only typos fixed), as a chaptered read with a sticky table of contents. It adds the nutrition figures as small stat cards, a stone mill vs. steel rollers comparison, and the 4 benefits of levain as cards. |
| **Technical** | Two HTML pages + 1 CSS + 1 JS. Bootstrap and the Mobirise runtime are gone; only jQuery + Formoid are kept for the order form. Images are resized (heaviest 160 KB). It also adds schema.org `Bakery` data for Google, real alt text, keyboard focus styles, reduced-motion support, and pages tested at desktop and 390 px phone width. |

## Decisions for you / Caroline

1. **Order sending.** Unchanged for now (Formoid relay). It's still a dependency on Mobirise's service; replacing it later (e.g. Formspree) would be a small change.
2. **Saturday season.** The old text says "novembre à avril" *and* "avril à octobre". v2 treats **April as market season**. Change `marche.debutMois` if that's wrong.
3. **"35 ans"** in the bio may be out of date.
4. **Going live.** Remove the `<meta name="robots" content="noindex">` line from both pages and move `v2/*` to the root, or point links at it. If Mobirise is still used to publish, it would overwrite the root, so decide whether to keep editing in Mobirise or switch to these hand-written files.
5. Consider deleting `backup.zip`, `index2.html` and `video.html` from the live site.

## Editing content with Sveltia CMS

v2 is edited through [Sveltia CMS](https://sveltiacms.app/) at `/v2/admin/`. Nothing needs installing or building:
GitHub Pages already runs Jekyll on this repo. Each time Caroline clicks **Save**, the CMS commits a YAML file to `master`,
and the site updates 1–2 minutes later.

| CMS page | File | Used by |
|---|---|---|
| Congés & horaires | `_data/reglages.yml` | Hours cards, footer, holiday banner, open/closed status (injected into `window.REGLAGES` for `script.js`), schema.org |
| Nos pains & prix | `_data/pains.yml` | "Nos pains" cards (order, photo, label, sizes, prices, hide temporarily) |
| Page d'accueil | `_data/accueil.yml` | Hero and photo, values strip, bread-section texts, practical info (Markdown), quote and photos, order intro and example, Google description |
| Notre histoire | `_data/histoire.yml` | The whole story page: hero, then chapters made of blocks (text with optional portrait, % figures, quote, 2-column comparison, subheading, benefit cards, handwritten line, wide photo). Chapters are numbered automatically and listed in the table of contents. |

Shared Liquid pieces live in `_includes/v2/` (header, footer, icons, price formatting, French non-breaking spaces).

**CMS features used** (`v2/admin/config.yml`, `v2/admin/preview.js`)
- *Singletons*: the four pages open directly from the sidebar.
- *Live previews* styled with the site's own `style.css`. They also check content as you type: holiday end date before start date or already past, empty banner message, badly written hours, breads with no photo or a 0 € price, duplicate chapter anchors. Hidden breads show as greyed out.
- *Typed blocks* (list `types`) for the story chapters, *Markdown* fields with a reduced toolbar, list summaries, collapsed lists, input patterns and limits.
- *Image optimization*: uploads are converted to WebP and resized to at most 1600 px.
- *View on Live Site* links (`preview_path`) from each page.
- The editorial workflow (drafts in pull requests) is **not** enabled. It needs a token with Pull requests permission, GitHub won't let you approve your own pull request, and GitHub Pages doesn't build per-PR previews, so for a single editor it only adds steps.

**Signing in.** Caroline needs a GitHub account with write access to `painprenelle/painprenelle.github.io`.
- *Simplest (works now):* on the admin page, click **Sign In with Token**, follow the link to create a GitHub token
  (fine-grained, this repo only, *Contents: read & write*), and paste it. The browser remembers it.
- *Nicer (optional):* deploy [Sveltia CMS Authenticator](https://github.com/sveltia/sveltia-cms-auth) to a free Cloudflare
  Worker, then uncomment `base_url` in `v2/admin/config.yml`. This enables a normal "Sign in with GitHub" button.

**Gotchas**
- Hours are written `16h` / `8h30`. The CMS enforces this format, because GitHub Pages' YAML parser reads an unquoted `16:00` as the number 960.
- When v2 moves to the site root, update `/v2/` in the image paths in `_data/pains.yml` and in `media_folder` / `public_folder` / `site_url` in the CMS config.

## Privacy & legal (minimal setup, no cookie banner needed)

- **No third-party requests on page load.** Fonts are self-hosted in `v2/fonts/` (latin + latin-ext, 384 KB). The Google Maps map and the YouTube video (story page, `youtube-nocookie.com`) load only when the visitor clicks.
- **Legal notice** in the footer: name and enterprise/VAT number BE 0734.938.316 (BCE: Caroline Baltus, sole proprietor, VAT-registered since 2019-10-01). Editable in *Congés & horaires*.
- **Privacy page** `v2/confidentialite.html`, editable in the CMS (*Confidentialité*), linked from the footer and under the order form.
- Still open: where Mobirise's form relay processes data (EU or not). If it's outside the EU, say so on the privacy page or switch to an EU form service.
