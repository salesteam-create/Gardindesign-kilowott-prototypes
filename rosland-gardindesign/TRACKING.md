# Rosland Gardindesign: conversion tracking plan

The site sends conversion events without changing anything visible. All tracking lives in
`site/assets/track.js`. Every event goes to `window.dataLayer`, which Google Tag Manager and GA4 read.
If `gtag()` or `plausible()` is on the page, events are also sent there directly.

**Debug:** open the site with `?debug=track` (for example `http://localhost:5178/?debug=track`) and
watch the browser console.

## The main conversion

| Event | When | Useful parameters |
|---|---|---|
| `generate_lead` | Contact form sent and valid (homepage or kontakt.html) | `form` (kontakt / kontaktside), `page`, `lead_type` (befaring / tilbud / stoffprover / prosjekt / annet), `interests`, `has_phone`, `has_company`, `has_message`, `utm_source`, `utm_medium`, `utm_campaign`, `referrer` |

In GA4, mark `generate_lead` as a **key event** (conversion).

## Micro-conversions (intent signals)

| Event | When | Parameters |
|---|---|---|
| `cta_click` | Any "Book befaring", "Bestill stoffprøver" or "Send en forespørsel" link | `cta_text`, `location` (header, arkitekter, menu, …) |
| `contact_click` | Phone or email link clicked | `method` (phone / email), `location` |
| `form_start` | First field in the form is focused | `first_field` |
| `form_interest_select` | A service chip is ticked or unticked | `interest`, `checked` |
| `form_enquiry_select` | Enquiry type chosen on kontakt.html | `enquiry` |
| `next_page_click` | The large "next page" link at the bottom of an inner page | `target` |
| `form_submit_attempt` | Send pressed (valid or not) | — |
| `form_validation_error` | Send pressed with missing or invalid fields | `fields` |
| `form_abandon` | Form started, then the visitor leaves without sending | `last_field` |

## Funnel and engagement

| Event | When | Parameters |
|---|---|---|
| `page_ready` | Page loaded | `referrer`, `utm_source`, `utm_campaign` |
| `section_view` | A section is first seen | `section`, `step` (1 = hero … 9 = kontakt) |
| `service_view` | Gardiner, Solskjerming or Akustikk becomes active in Fagfelt | `service` |
| `faq_open` | An FAQ question is opened | `question` |
| `scroll_depth` | 25 / 50 / 75 / 100 % of the page | `percent` |
| `engaged_time` | 30 / 60 / 120 s of visible time on the page | `seconds` |
| `menu_open` / `menu_close` / `menu_link_click` / `footer_link_click` | Navigation use | `target` |

## Lead source on the form

The first visit in a browser session records `utm_*`, `gclid`, `fbclid`, the referring site, the
landing page and the time. These are added to the contact form as **hidden fields**, so whoever
receives the form can see which campaign or channel each enquiry came from.

## Suggested reports

1. **Lead funnel:** `section_view` (hero) → `section_view` (kontakt) → `form_start` → `form_submit_attempt` → `generate_lead`.
2. **CTA performance:** `cta_click` broken down by `location` and `cta_text`.
3. **Form friction:** `form_validation_error` by `fields`, and `form_abandon` by `last_field`.
4. **Service demand:** `generate_lead` by `interests`, compared with `service_view` by `service`.
5. **Channel quality:** `generate_lead` by `utm_source` / `referrer`.

## Still needed before launch

- Add the GTM, GA4 or Plausible snippet where marked in the `<head>` of `index.html`.
- Connect the form to an email or form service, so the hidden fields arrive with each enquiry.
- Add a cookie and consent banner if GA4 or Meta tracking is used (GDPR). Plausible does not need one.

## Multi-page site and cookie consent

- `track.js` runs on every page. `page_ready` and `generate_lead` include `page` (the path).
- Links to `kontakt.html` count as `cta_click`. Preset links such as `kontakt.html?type=stoffprover&tema=akustikk`
  pre-select the form and are reported as `preset`.
- Menu and footer clicks report the destination page in `target`.
- **Consent:** every page sets Google Consent Mode defaults to *denied* in `<head>`. The cookie banner (`site.js`)
  stores the choice in `localStorage` (`rg_consent`) and sends `consent update` plus a `consent_update` event.
  The campaign source (`rg_lead_source`) is only kept in `sessionStorage` after the visitor accepts statistics.
