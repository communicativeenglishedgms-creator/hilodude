# HILO DUDE – Google Search Console & SEO Setup Guide

Website: `https://hilo-dude.vercel.app/`

This guide walks through the **manual Google account actions** needed after deploying the updated build to Vercel.

> **Important:** Technical SEO files, metadata, Open Graph cards, structured data, and public landing pages are already implemented in the repository. Submitting the sitemap and requesting indexing **require your Google account** in Google Search Console and cannot be done automatically from code.

---

## 1. Confirm Live Deployment

After deploying to Vercel, open each URL in a browser and confirm it loads with HTTP 200:

- Homepage: `https://hilo-dude.vercel.app/`
- Sitemap: `https://hilo-dude.vercel.app/sitemap.xml`
- Robots file: `https://hilo-dude.vercel.app/robots.txt`
- Social share image: `https://hilo-dude.vercel.app/og-image.jpg`
- Public pages:
  - `https://hilo-dude.vercel.app/about/`
  - `https://hilo-dude.vercel.app/real-life-talk/`
  - `https://hilo-dude.vercel.app/interview-practice/`
  - `https://hilo-dude.vercel.app/learn-english-through-tamil/`
  - `https://hilo-dude.vercel.app/vocabulary-and-games/`
  - `https://hilo-dude.vercel.app/privacy/`
  - `https://hilo-dude.vercel.app/terms/`
- Unknown route check (should show 404 page with HTTP 404 status): `https://hilo-dude.vercel.app/this-page-does-not-exist/`
- API health check (must stay working): `https://hilo-dude.vercel.app/api/health`

---

## 2. Add the Website to Google Search Console

1. Sign in to [Google Search Console](https://search.google.com/search-console) using your Google account (`communicativeenglishedgms@gmail.com`).
2. Click **Add property** (top-left property selector).
3. Choose **URL prefix** and enter:
   ```
   https://hilo-dude.vercel.app/
   ```
4. Click **Continue**.

---

## 3. Verify Domain Ownership

Your homepage `index.html` already preserves this HTML verification meta tag:

```html
<meta name="google-site-verification" content="oE08Ithc81x_k0XTkXjfHavQC0F-6kPwPjNSU1wqP3E" />
```

1. In Google Search Console's verification options, select **HTML tag**.
2. Confirm the token matches your account's verification tag (if Google shows a different token, replace the value inside `index.html` and redeploy).
3. Click **Verify**.
4. Leave the meta tag in `index.html` permanently so ownership stays verified.

---

## 4. Submit `sitemap.xml`

1. In the left sidebar, open **Indexing → Sitemaps**.
2. Under **Add a new sitemap**, enter:
   ```
   sitemap.xml
   ```
3. Click **Submit**.
4. Wait a few minutes (or refresh later) and verify the status reads **Success** with **8 discovered URLs**.

---

## 5. Inspect Individual URLs & Request Indexing

1. Paste `https://hilo-dude.vercel.app/` into the top **Inspect any URL** bar.
2. Check:
   - **URL is on Google** or ready to be indexed
   - **User-declared canonical**: `https://hilo-dude.vercel.app/`
   - **Crawl allowed**: Yes
   - **Indexing allowed**: Yes
3. Click **Test Live URL** to verify mobile rendering, metadata, and structured data.
4. Click **Request Indexing**.
5. Repeat for priority public pages:
   - `https://hilo-dude.vercel.app/about/`
   - `https://hilo-dude.vercel.app/real-life-talk/`
   - `https://hilo-dude.vercel.app/interview-practice/`
   - `https://hilo-dude.vercel.app/learn-english-through-tamil/`
   - `https://hilo-dude.vercel.app/vocabulary-and-games/`

---

## 6. Validate Structured Data & Social Previews

- [Google Rich Results Test](https://search.google.com/test/rich-results): test `/` and `/about/` to verify valid `WebSite`, `SoftwareApplication`, `WebPage`, and `BreadcrumbList` JSON-LD.
- [Open Graph / social preview check](https://www.opengraph.xyz/): verify `https://hilo-dude.vercel.app/og-image.jpg` appears cleanly on shared links.

---

## 7. Monitor Indexing & Search Performance

1. **Indexing → Pages**: check for soft-404s, crawl anomalies, or unexpected exclusions.
2. **Enhancements → Breadcrumbs**: confirm public guide breadcrumbs validate cleanly.
3. **Performance → Search results**: track impressions, clicks, average CTR, and queries after Google indexes your pages.
4. **Experience → Core Web Vitals**: monitor LCP, INP, and CLS on real mobile visitors.

> Google independently decides whether, when, and how pages are indexed and ranked. Clear content, fast mobile performance, and authentic internal links give your site the strongest technical foundation.
