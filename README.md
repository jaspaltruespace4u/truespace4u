# truespace4u.com

Coming-soon page for **TrueSpace4U** — plain HTML/CSS, no build step.

## Files

| File | Purpose |
|------|---------|
| `index.html` | The coming-soon page |
| `favicon.svg` | Browser tab icon |
| `CNAME` | Tells GitHub Pages to serve the site at `truespace4u.com` |

## Before going live

- The **Get in touch** button links to `hello@truespace4u.com`. Change it in `index.html` if you use a different address.

## Host it free on GitHub Pages

1. Push this repo to GitHub.
2. Repo **Settings → Pages** → Source: *Deploy from a branch* → Branch: `main`, folder `/ (root)` → Save.
3. Under **Custom domain**, confirm `truespace4u.com`, then tick **Enforce HTTPS** once it becomes available.
4. At your domain registrar, add these DNS records:

   | Type | Name | Value |
   |------|------|-------|
   | A | @ | 185.199.108.153 |
   | A | @ | 185.199.109.153 |
   | A | @ | 185.199.110.153 |
   | A | @ | 185.199.111.153 |
   | CNAME | www | `<your-github-username>.github.io` |

DNS can take from a few minutes up to 24–48 hours to update.

## Preview locally

Open `index.html` in any browser.
