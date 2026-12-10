import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { normalizeImageUrl, formatProductDescription } from '../src/utils/productHelpers.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const API_BASE_URL = process.env.VITE_API_URL || 'https://heralds-be.vercel.app';

async function fetchJsonWithTimeout(url, timeoutMs = 6000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } finally {
    clearTimeout(timer);
  }
}

function sanitizeProduct(p) {
  return {
    ...p,
    description: formatProductDescription(p.description || ''),
    images: Array.isArray(p.images) ? p.images.map(img => normalizeImageUrl(img)) : [],
    colors: Array.isArray(p.colors)
      ? p.colors.map(c => ({ ...c, image: c.image ? normalizeImageUrl(c.image) : c.image }))
      : []
  };
}

export async function loadBuildCatalog() {
  let products = [];
  let categories = [];

  try {
    const [liveProducts, liveCategories] = await Promise.all([
      fetchJsonWithTimeout(`${API_BASE_URL}/api/products`),
      fetchJsonWithTimeout(`${API_BASE_URL}/api/categories`)
    ]);
    if (Array.isArray(liveProducts) && liveProducts.length > 0) {
      products = liveProducts.map(sanitizeProduct);
    }
    if (Array.isArray(liveCategories) && liveCategories.length > 0) {
      categories = liveCategories;
    }
    if (products.length > 0) {
      console.log(`[Catalog] Loaded ${products.length} live products and ${categories.length} categories from ${API_BASE_URL}`);
      return { products, categories };
    }
  } catch (err) {
    console.warn(`[Catalog] Live API fetch skipped/failed (${err.message}); falling back to local JSON.`);
  }

  try {
    const productsJsonPath = path.resolve(__dirname, '../../backend/products.json');
    if (fs.existsSync(productsJsonPath)) {
      const raw = JSON.parse(fs.readFileSync(productsJsonPath, 'utf-8'));
      if (Array.isArray(raw)) products = raw.map(sanitizeProduct);
    }
    const categoriesJsonPath = path.resolve(__dirname, '../../backend/categories.json');
    if (fs.existsSync(categoriesJsonPath)) {
      const rawCats = JSON.parse(fs.readFileSync(categoriesJsonPath, 'utf-8'));
      if (Array.isArray(rawCats)) categories = rawCats;
    }
  } catch (err) {
    console.warn('[Catalog] Fallback JSON read failed:', err.message);
  }

  return { products, categories };
}
