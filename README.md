# truespace4u.com

Marketing site for **TrueSpace4U**, a home interiors studio. Plain HTML, CSS and JS: no build step and no dependencies.

## Files

| Path | Purpose |
|------|---------|
| `index.html` | Home page: hero with lead form, offerings, room ideas, style explorer, price estimator, process, quality, showcase, reviews, FAQs and contact form |
| `design-ideas.html` | Filterable design gallery with lightbox (`design-ideas.html#kitchen` opens pre-filtered) |
| `coming-soon.html` | The earlier coming-soon page, kept for reference |
| `css/style.css` | All styles (brand colours are CSS variables at the top) |
| `js/main.js` | Slider, estimator, forms, modal, lightbox, filters |
| `assets/img/` | Interior photos (Unsplash licence: free for commercial use, no attribution required) |
| `favicon.svg`, `CNAME` | Tab icon and GitHub Pages domain |

## Lead form

Every form collects **name, phone (+91, validated as a 10-digit Indian mobile) and email**, plus a WhatsApp opt-in, the form's location (`source`) and, for estimator leads, the estimate shown.

Until the backend exists, leads are saved in the browser's `localStorage` (key `ts_leads`) so the flow can be tested. To connect a backend, set the endpoint at the top of `js/main.js`:

```js
window.TRUESPACE_CONFIG = { leadEndpoint: "https://api.example.com/leads" };
```

The site then sends a `POST` with a JSON body:

```json
{ "name": "…", "phone": "+919876543210", "email": "…", "whatsappOptIn": true,
  "source": "hero", "estimate": "…", "page": "/", "submittedAt": "ISO-8601" }
```

A hidden honeypot field (`company`) silently drops simple bot submissions.

## Before launch: placeholders to replace

Search the code for `TODO(client)`:

- Email and studio address (header, footer, floating buttons)
- Trust figures (45-day delivery, 10-year warranty) and payment milestones in "How it works"
- Price-estimator rates (`PRICE` in `js/main.js`)
- Customer reviews (currently sample text with "Customer name")
- Showcase and gallery photos: swap in real completed projects as they become available
- Social media links, privacy policy and terms pages

## Hosting (GitHub Pages)

1. Repo **Settings → Pages** → Source: *Deploy from a branch* → Branch: `main`, folder `/ (root)`.
2. Custom domain `truespace4u.com`, then tick **Enforce HTTPS**.
3. DNS at the registrar:

   | Type | Name | Value |
   |------|------|-------|
   | A | @ | 185.199.108.153 |
   | A | @ | 185.199.109.153 |
   | A | @ | 185.199.110.153 |
   | A | @ | 185.199.111.153 |
   | CNAME | www | `<your-github-username>.github.io` |

> Pushing to `main` publishes the site. Keep work in progress on a separate branch until the placeholders above are filled in.

## Preview locally

Open `index.html` in a browser, or run `python3 -m http.server` in this folder and visit http://localhost:8000.
