import fs from 'fs';
import path from 'path';
import { fileURLToPath, pathToFileURL } from 'url';
import { JOURNAL_ARTICLES } from '../src/data/editorialContent.js';
import { loadBuildCatalog } from './fetch-catalog.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const distDir = path.resolve(__dirname, '../dist');
const ssrDir = path.resolve(__dirname, '../dist-ssr');
const templatePath = path.join(distDir, 'index.html');

function escapeHtml(str = '') {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function serializeInitialData(data) {
  return JSON.stringify(data).replace(/</g, '\\u003c');
}

function replaceOrInsertMeta(html, pattern, replacement, fallbackAnchor = '</head>') {
  if (pattern.test(html)) {
    return html.replace(pattern, replacement);
  }
  return html.replace(fallbackAnchor, `    ${replacement}\n  ${fallbackAnchor}`);
}

function applySeoToHtml(template, renderedHtml, seo, initialData) {
  let out = template.replace('<div id="root"></div>', `<div id="root">${renderedHtml}</div>`);

  if (seo.title) {
    out = out.replace(/<title>[\s\S]*?<\/title>/, `<title>${escapeHtml(seo.title)}</title>`);
    out = replaceOrInsertMeta(
      out,
      /<meta property="og:title" content="[^"]*"\s*\/?>/,
      `<meta property="og:title" content="${escapeHtml(seo.title)}" />`
    );
    out = replaceOrInsertMeta(
      out,
      /<meta name="twitter:title" content="[^"]*"\s*\/?>/,
      `<meta name="twitter:title" content="${escapeHtml(seo.title)}" />`
    );
  }

  if (seo.description) {
    out = replaceOrInsertMeta(
      out,
      /<meta name="description" content="[^"]*"\s*\/?>/,
      `<meta name="description" content="${escapeHtml(seo.description)}" />`
    );
    out = replaceOrInsertMeta(
      out,
      /<meta property="og:description" content="[^"]*"\s*\/?>/,
      `<meta property="og:description" content="${escapeHtml(seo.description)}" />`
    );
    out = replaceOrInsertMeta(
      out,
      /<meta name="twitter:description" content="[^"]*"\s*\/?>/,
      `<meta name="twitter:description" content="${escapeHtml(seo.description)}" />`
    );
  }

  if (seo.keywords) {
    out = replaceOrInsertMeta(
      out,
      /<meta name="keywords" content="[^"]*"\s*\/?>/,
      `<meta name="keywords" content="${escapeHtml(seo.keywords)}" />`
    );
  }

  if (seo.robots) {
    out = replaceOrInsertMeta(
      out,
      /<meta name="robots" content="[^"]*"\s*\/?>/,
      `<meta name="robots" content="${escapeHtml(seo.robots)}" />`
    );
  }

  if (seo.canonical) {
    out = replaceOrInsertMeta(
      out,
      /<link rel="canonical" href="[^"]*"\s*\/?>/,
      `<link rel="canonical" href="${escapeHtml(seo.canonical)}" />`
    );
    out = replaceOrInsertMeta(
      out,
      /<meta property="og:url" content="[^"]*"\s*\/?>/,
      `<meta property="og:url" content="${escapeHtml(seo.canonical)}" />`
    );
  }

  if (seo.ogType) {
    out = replaceOrInsertMeta(
      out,
      /<meta property="og:type" content="[^"]*"\s*\/?>/,
      `<meta property="og:type" content="${escapeHtml(seo.ogType)}" />`
    );
  }

  if (seo.ogImage) {
    out = replaceOrInsertMeta(
      out,
      /<meta property="og:image" content="[^"]*"\s*\/?>/,
      `<meta property="og:image" content="${escapeHtml(seo.ogImage)}" />`
    );
    out = replaceOrInsertMeta(
      out,
      /<meta name="twitter:image" content="[^"]*"\s*\/?>/,
      `<meta name="twitter:image" content="${escapeHtml(seo.ogImage)}" />`
    );
  }

  const headInjections = [];
  if (seo.schema) {
    headInjections.push(`<script id="dynamic-jsonld" type="application/ld+json">${JSON.stringify(seo.schema)}</script>`);
  }
  if (initialData && Array.isArray(initialData.products) && initialData.products.length > 0) {
    headInjections.push(`<script>window.__HERALDS_INITIAL_DATA__=${serializeInitialData(initialData)};</script>`);
  }

  if (headInjections.length > 0) {
    out = out.replace('</head>', `    ${headInjections.join('\n    ')}\n  </head>`);
  }

  return out;
}

async function run() {
  if (!fs.existsSync(templatePath)) {
    throw new Error(`Missing built index.html at ${templatePath}`);
  }

  const template = fs.readFileSync(templatePath, 'utf-8');
  const ssrEntry = path.join(ssrDir, 'entry-server.js');
  const { render } = await import(pathToFileURL(ssrEntry).href);

  const initialData = await loadBuildCatalog();

  const staticRoutes = [
    '/',
    '/products',
    '/customizable',
    '/journal',
    ...JOURNAL_ARTICLES.map(a => `/journal/${a.slug}`),
    '/size-guide',
    '/shipping-returns',
    '/privacy-policy',
    '/terms',
    '/about',
    '/contact',
    ...initialData.products.map(p => `/product/${p.id}`)
  ];

  for (const route of staticRoutes) {
    const { html, seo } = render(route, initialData);
    const fullPage = applySeoToHtml(template, html, seo, initialData);

    if (route === '/') {
      fs.writeFileSync(path.join(distDir, 'index.html'), fullPage, 'utf-8');
    } else {
      const cleanRel = route.replace(/^\//, '');
      const fileOut = path.join(distDir, `${cleanRel}.html`);
      fs.mkdirSync(path.dirname(fileOut), { recursive: true });
      fs.writeFileSync(fileOut, fullPage, 'utf-8');
    }
    console.log(`Prerendered: ${route}`);
  }

  fs.rmSync(ssrDir, { recursive: true, force: true });
  console.log(`Successfully prerendered ${staticRoutes.length} routes.`);
}

run().catch(err => {
  console.error('Prerender failed:', err);
  process.exit(1);
});
