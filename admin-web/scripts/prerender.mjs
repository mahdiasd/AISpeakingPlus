import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const distDir = path.join(rootDir, 'dist');
const ssrDir = path.join(rootDir, 'dist-ssr');

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function buildHeadTags(meta) {
  const tags = [
    `<title>${escapeHtml(meta.title)}</title>`,
    `<meta name="description" content="${escapeHtml(meta.description)}" />`,
    `<meta name="robots" content="index, follow, max-image-preview:large" />`,
    `<link rel="canonical" href="${escapeHtml(meta.canonical)}" />`,
    `<meta property="og:type" content="website" />`,
    `<meta property="og:locale" content="fa_IR" />`,
    `<meta property="og:site_name" content="AISpeaking" />`,
    `<meta property="og:title" content="${escapeHtml(meta.title)}" />`,
    `<meta property="og:description" content="${escapeHtml(meta.description)}" />`,
    `<meta property="og:url" content="${escapeHtml(meta.canonical)}" />`,
    `<meta property="og:image" content="${escapeHtml(meta.ogImage)}" />`,
    `<meta property="og:image:width" content="1200" />`,
    `<meta property="og:image:height" content="630" />`,
    `<meta name="twitter:card" content="summary_large_image" />`,
    `<meta name="twitter:title" content="${escapeHtml(meta.title)}" />`,
    `<meta name="twitter:description" content="${escapeHtml(meta.description)}" />`,
    `<meta name="twitter:image" content="${escapeHtml(meta.ogImage)}" />`,
  ];

  if (meta.preloadHero) {
    tags.push(
      `<link rel="preload" as="image" type="image/webp" href="/videos/hero-desktop-poster.webp" media="(min-width: 768px)" fetchpriority="high" />`,
      `<link rel="preload" as="image" type="image/webp" href="/videos/hero-mobile-poster.webp" media="(max-width: 767px)" fetchpriority="high" />`
    );
  }

  for (const schema of meta.jsonLd) {
    const safeJson = JSON.stringify(schema).replace(/</g, '\\u003c');
    tags.push(`<script type="application/ld+json">${safeJson}</script>`);
  }

  return tags.join('\n    ');
}

async function run() {
  const templatePath = path.join(distDir, 'index.html');
  const template = await fs.readFile(templatePath, 'utf-8');

  const entryUrl = pathToFileURL(path.join(ssrDir, 'entry-server.js')).href;
  const { render, getSeoMeta } = await import(entryUrl);

  const routes = [
    { url: '/', outFile: path.join(distDir, 'index.html') },
    { url: '/terms/', outFile: path.join(distDir, 'terms', 'index.html') },
  ];

  for (const route of routes) {
    const appHtml = render(route.url);
    const meta = getSeoMeta(route.url);
    const headTags = buildHeadTags(meta);

    let html = template.replace('<!--SEO_HEAD-->', headTags);
    html = html.replace('<!--APP_HTML-->', appHtml);

    await fs.mkdir(path.dirname(route.outFile), { recursive: true });
    await fs.writeFile(route.outFile, html, 'utf-8');
    console.log(`[prerender] Wrote ${path.relative(rootDir, route.outFile)} (${html.length} bytes)`);
  }

  await fs.rm(ssrDir, { recursive: true, force: true });
  console.log('[prerender] Cleaned up dist-ssr');
}

run().catch((err) => {
  console.error('[prerender] Failed:', err);
  process.exit(1);
});
