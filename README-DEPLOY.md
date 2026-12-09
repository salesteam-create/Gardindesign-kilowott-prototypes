# Rosland Gardindesign: deploy guide

This is a static website: plain HTML, CSS, JavaScript and images, with no build step and no server code.
Upload the contents of this folder to any web host and it works.

## What's in the folder

```
index.html            homepage (forside)
gardiner.html         Gardiner
solskjerming.html     Solskjerming
akustikk.html         Akustikk
om-studioet.html      Om studioet
arkitekter.html       For arkitekter og entreprenører
kontakt.html          Kontakt og book befaring (enquiry form)
personvern.html       Personvern og cookies
404.html              "page not found" page (works at the domain root and under /Gardindesign-kilowott-prototypes/ on GitHub Pages)
assets/style.css      design and layout for every page
assets/main.js        homepage scroll animations, menu, loader, form behaviour
assets/page.js        the same animations for the inner pages
assets/site.js        page-to-page curtain transition and cookie banner (every page)
assets/track.js       conversion tracking (see TRACKING.md)
assets/logo.png       logo (white; recoloured on the page)
assets/img/           24 images (22 photos + curtain-folds.jpg and curtain-weave.jpg, the linen curtain texture)
robots.txt            lets search engines index the site
.htaccess             caching and compression on Apache hosts (Domeneshop, One.com, …)
_headers              the same for Netlify and Cloudflare Pages
TRACKING.md           list of conversion events and how to connect analytics
```

The page also loads these from the internet: Google Fonts (Google Sans Flex), GSAP 3.12.5 and
ScrollTrigger from cdnjs, and Lenis 1.1.13 from unpkg.

## Deploy options

**Netlify, Vercel or Cloudflare Pages (quickest):** drag this folder into the dashboard's
"deploy" area, then connect the domain.

**Norwegian web hotel (Domeneshop, One.com and similar):** upload everything in this folder,
including `.htaccess`, into `www` / `public_html` with FTP or the host's file manager.
`index.html` must be at the top level.

**Check after upload:** open the site, scroll each page, open the menu, test both forms, and open a
made-up address (for example `/finnes-ikke`) to see the 404 page. Netlify and Cloudflare Pages use `404.html`
automatically; on Apache the included `.htaccess` sets it up.

## Before go-live

1. **Contact details:** the phone number and email are taken from the old website and appear on every
   page (contact sections and footer). Confirm they are still correct, especially if the email should move
   to a new domain.
2. **Contact form:** the form checks the fields and shows a thank-you message, but does not send
   anything yet. Connect it to a form service such as Formspree, Netlify Forms or Basin by
   adding an `action` and `method="POST"` to `<form class="form" …>`. The source and campaign
   fields (`utm_*`, `referrer` …) are added automatically as hidden fields.
3. **Analytics:** paste the Google Tag Manager, GA4 or Plausible snippet where it is marked in
   `<head>` of **every** `.html` file. Then mark `generate_lead` as the conversion. See TRACKING.md.
4. **Cookie consent:** the banner is built in and uses Google Consent Mode (statistics off until the visitor
   says yes). Have the client check the text on `personvern.html` (retention period, suppliers) before launch.
5. **Social links:** the Instagram and LinkedIn links in the footer still point to `#`.
6. **Favicon:** the tab icon uses the white logo, which is hard to see in light browser tabs.
   Swap in a dark or square icon when one is available.

## Updating later

`index.html` loads the CSS and JS with a version number (`?v=28`). After editing those files,
raise the number so visitors get the new version instead of a cached copy.

## Two page designs, mixed across the site

The inner pages use two layouts so the site does not feel repetitive:

- **Design A (light editorial):** Gardiner, Akustikk, Kontakt, Personvern. Large headline on a light page, wide
  image below, numbered rows, image and text sections, image tiles.
- **Design B (split screen):** Solskjerming, Om studioet, For arkitekter. Dark text panel beside a full-height image,
  a list that shows a photo when you hover a row, chapters with a contents list that follows you, a full-screen
  call to action with a round button, and previous/next links.

Both share the same colours, type, menu, footer, form and tracking. Styles for B are in the "Template B" part of
`assets/style.css`; motion for both is in `assets/page.js`.
