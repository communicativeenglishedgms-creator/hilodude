import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const BASE = 'https://hilo-dude.vercel.app';
const root = process.cwd();

function read(rel: string): string {
  return fs.readFileSync(path.join(root, rel), 'utf8');
}

function extractJsonLdBlocks(html: string): any[] {
  const blocks: any[] = [];
  const re = /<script[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi;
  let m: RegExpExecArray | null;
  while ((m = re.exec(html)) !== null) {
    blocks.push(JSON.parse(m[1].trim()));
  }
  return blocks;
}

// 1. sitemap.xml exists and is valid XML
const sitemap = read('public/sitemap.xml');
assert.ok(sitemap.includes('<?xml version="1.0" encoding="UTF-8"?>'), 'sitemap missing XML declaration');
assert.ok(sitemap.includes('<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'), 'sitemap missing urlset namespace');
const locMatches = Array.from(sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)).map((m) => m[1].trim());
assert.ok(locMatches.length >= 8, `Expected >= 8 URLs in sitemap, got ${locMatches.length}`);

// 2. Every sitemap URL uses HTTPS canonical domain, no duplicates, no private routes, and resolves to a real file
const seenUrls = new Set<string>();
const forbidden = ['/admin', '/dashboard', '/api', '/login', '/profile', '/report', '/onboarding', '/judge-test'];
for (const url of locMatches) {
  assert.ok(url.startsWith(`${BASE}/`), `Sitemap URL must use canonical HTTPS domain: ${url}`);
  assert.ok(!seenUrls.has(url), `Duplicate sitemap URL: ${url}`);
  seenUrls.add(url);
  for (const bad of forbidden) {
    assert.ok(!url.toLowerCase().includes(bad), `Private route leaked into sitemap: ${url}`);
  }
  const urlPath = url.slice(BASE.length);
  const filePath = urlPath === '/' ? 'index.html' : path.join('public', urlPath.replace(/^\/|\/$/g, ''), 'index.html');
  assert.ok(fs.existsSync(path.join(root, filePath)), `Sitemap URL has no matching file (${filePath}): ${url}`);
}

// 3. robots.txt exists, allows /, disallows private routes, and references sitemap
const robots = read('public/robots.txt');
assert.ok(/Allow:\s*\//.test(robots), 'robots.txt must allow /');
assert.ok(/Disallow:\s*\/api\//.test(robots), 'robots.txt must disallow /api/');
assert.ok(/Disallow:\s*\/admin\//.test(robots), 'robots.txt must disallow /admin/');
assert.ok(/Disallow:\s*\/dashboard\//.test(robots), 'robots.txt must disallow /dashboard/');
assert.ok(robots.includes(`Sitemap: ${BASE}/sitemap.xml`), 'robots.txt must reference canonical sitemap');

// 4. og-image.jpg exists and is non-empty
const ogStats = fs.statSync(path.join(root, 'public/og-image.jpg'));
assert.ok(ogStats.size > 20_000, 'public/og-image.jpg is unexpectedly small');

// 5. Check index.html metadata, preserved verification tag, canonical, OG, Twitter, and JSON-LD
const indexHtml = read('index.html');
assert.ok(indexHtml.includes('oE08Ithc81x_k0XTkXjfHavQC0F-6kPwPjNSU1wqP3E'), 'Google verification meta tag must be preserved');
assert.ok(indexHtml.includes(`<link rel="canonical" href="${BASE}/"`), 'Homepage canonical URL missing or incorrect');
assert.ok(/<meta[^>]*name=["']description["'][^>]*content=["'][^"']{40,}["']/i.test(indexHtml), 'Homepage meta description missing');
assert.ok(/<meta[^>]*property=["']og:image["'][^>]*content=["']https:\/\/hilo-dude\.vercel\.app\/og-image\.jpg["']/i.test(indexHtml), 'Homepage og:image missing');
assert.ok(/<meta[^>]*name=["']twitter:card["'][^>]*content=["']summary_large_image["']/i.test(indexHtml), 'Homepage twitter:card missing');
assert.ok(!/noindex/i.test(indexHtml), 'Homepage must NOT contain noindex');
const homeJsonLd = extractJsonLdBlocks(indexHtml);
assert.ok(homeJsonLd.length >= 1, 'Homepage JSON-LD missing');
assert.ok(JSON.stringify(homeJsonLd).includes('SoftwareApplication'), 'Homepage JSON-LD must include SoftwareApplication');
assert.ok(JSON.stringify(homeJsonLd).includes('WebSite'), 'Homepage JSON-LD must include WebSite');

// 6. Verify every public page has unique title, unique description, canonical, no accidental noindex, valid JSON-LD, and working internal links
const titles = new Set<string>();
const descs = new Set<string>();
for (const url of locMatches) {
  const urlPath = url.slice(BASE.length);
  const fileRel = urlPath === '/' ? 'index.html' : path.join('public', urlPath.replace(/^\/|\/$/g, ''), 'index.html');
  const html = read(fileRel);
  const titleMatch = html.match(/<title>([^<]+)<\/title>/i);
  const descMatch = html.match(/<meta[^>]*name=["']description["'][^>]*content=["']([^"']+)["']/i);
  assert.ok(titleMatch && titleMatch[1].trim().length >= 10, `Missing/short title in ${fileRel}`);
  assert.ok(descMatch && descMatch[1].trim().length >= 40, `Missing/short description in ${fileRel}`);
  assert.ok(!titles.has(titleMatch[1].trim()), `Duplicate <title> found in ${fileRel}`);
  assert.ok(!descs.has(descMatch[1].trim()), `Duplicate meta description found in ${fileRel}`);
  titles.add(titleMatch[1].trim());
  descs.add(descMatch[1].trim());
  assert.ok(html.includes(`<link rel="canonical" href="${url}"`), `Canonical mismatch in ${fileRel}: expected ${url}`);
  assert.ok(!/content=["'][^"']*noindex/i.test(html), `Accidental noindex in public page ${fileRel}`);
  const ld = extractJsonLdBlocks(html);
  assert.ok(ld.length >= 1, `Missing JSON-LD in ${fileRel}`);

  // Check internal root-relative links resolve
  const hrefs = Array.from(html.matchAll(/href=["'](\/[^"'#?]*)/g)).map((m) => m[1]);
  for (const href of hrefs) {
    if (href === '/' || href === '/manifest.webmanifest' || href === '/og-image.jpg') continue;
    const candidateDir = path.join(root, 'public', href.replace(/^\/|\/$/g, ''), 'index.html');
    const candidateFile = path.join(root, 'public', href.replace(/^\//, ''));
    assert.ok(fs.existsSync(candidateDir) || fs.existsSync(candidateFile), `Broken internal link ${href} in ${fileRel}`);
  }
}

// 7. Verify 404.html is marked noindex
const notFound = read('public/404.html');
assert.ok(/noindex/i.test(notFound), '404.html must include noindex');

// 8. Verify vercel.json preserves /api/* routing and noindex headers on private routes
const vercel = JSON.parse(read('vercel.json'));
assert.ok(Array.isArray(vercel.rewrites) && vercel.rewrites.some((r: any) => r.source === '/api/(.*)'), 'vercel.json must preserve /api/* rewrite');
assert.ok(!vercel.rewrites.some((r: any) => r.destination === '/index.html'), 'vercel.json should not mask missing routes as HTTP 200');
assert.ok(Array.isArray(vercel.headers) && vercel.headers.some((h: any) => h.source === '/api/(.*)'), 'vercel.json should set X-Robots-Tag noindex on /api/*');

// 9. Verify SEO_SETUP.md exists
assert.ok(fs.existsSync(path.join(root, 'SEO_SETUP.md')), 'SEO_SETUP.md missing');

console.log(`SEO Validation PASS: ${locMatches.length} canonical HTTPS public pages, valid sitemap.xml, robots.txt, unique metadata, JSON-LD, og-image.jpg, 404.html, and vercel.json verified.`);
