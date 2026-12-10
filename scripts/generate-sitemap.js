import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { JOURNAL_ARTICLES } from '../src/data/editorialContent.js';
import { loadBuildCatalog } from './fetch-catalog.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const SITE_URL = process.env.VITE_SITE_URL || 'https://heralds-fe.vercel.app';

async function run() {
  const { products, categories: liveCategories } = await loadBuildCatalog();

  const routes = [
    { url: '/', priority: '1.0', changefreq: 'daily' },
    { url: '/products', priority: '0.9', changefreq: 'daily' },
    { url: '/customizable', priority: '0.8', changefreq: 'weekly' },
    { url: '/journal', priority: '0.9', changefreq: 'weekly' },
    { url: '/size-guide', priority: '0.85', changefreq: 'monthly' },
    { url: '/about', priority: '0.7', changefreq: 'monthly' },
    { url: '/contact', priority: '0.7', changefreq: 'monthly' },
    { url: '/shipping-returns', priority: '0.6', changefreq: 'monthly' },
    { url: '/privacy-policy', priority: '0.5', changefreq: 'yearly' },
    { url: '/terms', priority: '0.5', changefreq: 'yearly' }
  ];

  // Add Editorial Journal Articles
  JOURNAL_ARTICLES.forEach(article => {
    routes.push({
      url: `/journal/${article.slug}`,
      priority: '0.85',
      changefreq: 'monthly'
    });
  });

  // Add Category routes
  const categories = liveCategories.length > 0
    ? liveCategories
    : ['Shirts', 'T-Shirts', 'Hoodies', 'Pants', 'Shorts'];

  categories.forEach(cat => {
    routes.push({
      url: `/products?category=${encodeURIComponent(cat)}`,
      priority: '0.8',
      changefreq: 'weekly'
    });
  });

  // Add Product routes
  const productIds = products.length > 0 ? products.map(p => p.id) : [1];
  productIds.forEach(id => {
    routes.push({
      url: `/product/${id}`,
      priority: '0.85',
      changefreq: 'weekly'
    });
  });

  const today = new Date().toISOString().split('T')[0];

  const sitemapXml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:xhtml="http://www.w3.org/1999/xhtml">
${routes
  .map(
    r => `  <url>
    <loc>${SITE_URL}${r.url}</loc>
    <lastmod>${today}</lastmod>
    <changefreq>${r.changefreq}</changefreq>
    <priority>${r.priority}</priority>
  </url>`
  )
  .join('\n')}
</urlset>
`;

  const publicPath = path.resolve(__dirname, '../public/sitemap.xml');
  fs.writeFileSync(publicPath, sitemapXml, 'utf-8');
  console.log(`Generated sitemap with ${routes.length} URLs at ${publicPath}`);

  const distPath = path.resolve(__dirname, '../dist/sitemap.xml');
  if (fs.existsSync(path.dirname(distPath))) {
    fs.writeFileSync(distPath, sitemapXml, 'utf-8');
    console.log(`Updated dist sitemap at ${distPath}`);
  }
}

run().catch(err => {
  console.error('Sitemap generation failed:', err);
  process.exit(1);
});
