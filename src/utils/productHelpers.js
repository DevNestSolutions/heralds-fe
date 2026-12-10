/**
 * Product URL, Image Optimization & Content Hygiene Helpers for Heralds Sri Lanka
 */

/**
 * Ensures Cloudinary URLs use HTTPS (eliminates mixed-content issues)
 * and applies automatic WebP/AVIF format & quality optimization.
 */
export function normalizeImageUrl(url = '', width = null) {
  if (!url || typeof url !== 'string') {
    return 'https://images.unsplash.com/photo-1593030103066-0093718efeb9?auto=format&fit=crop&q=80&w=1200';
  }

  let normalized = url.trim();
  if (normalized.startsWith('http://res.cloudinary.com/')) {
    normalized = normalized.replace('http://res.cloudinary.com/', 'https://res.cloudinary.com/');
  }

  if (normalized.includes('res.cloudinary.com/') && normalized.includes('/image/upload/') && !normalized.includes('/f_auto')) {
    const transform = width ? `f_auto,q_auto,w_${width}` : 'f_auto,q_auto';
    normalized = normalized.replace('/image/upload/', `/image/upload/${transform}/`);
  }

  return normalized;
}

/**
 * Cleans Facebook/social artifacts (like "[hidden information]" or hashtag blocks)
 * from product descriptions while preserving authentic product copy.
 */
export function formatProductDescription(rawDesc = '') {
  if (!rawDesc || typeof rawDesc !== 'string') return '';

  return rawDesc
    .replace(/\[hidden information\]/gi, '+94 70 570 0616')
    .replace(/#[A-Za-z0-9_]+/g, '')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

/**
 * Generates clean, unique plain-text SEO descriptions for product metadata and JSON-LD,
 * stripping excessive emojis and avoiding empty or duplicate descriptions.
 */
export function buildProductSeoDescription(product) {
  if (!product) return '';
  const priceText = `Rs. ${Number(product.price || 0).toLocaleString()}`;
  const colorList = Array.isArray(product.colors) && product.colors.length > 0
    ? ` Available colors: ${product.colors.map(c => c.name).filter(Boolean).join(', ')}.`
    : '';
  const styleList = Array.isArray(product.styles) && product.styles.filter(Boolean).length > 0
    ? ` Style: ${product.styles.filter(Boolean).join(', ')}.`
    : '';

  const cleaned = formatProductDescription(product.description)
    // Remove emoji/pictographs for clean search snippets
    .replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu, '')
    .replace(/\s+/g, ' ')
    .trim();

  if (cleaned.length >= 40) {
    const snippet = cleaned.length > 125 ? `${cleaned.slice(0, 122).trim()}...` : cleaned;
    return `${product.name} (${priceText}) — ${snippet}${colorList} Islandwide delivery across Sri Lanka.`;
  }

  return `Shop ${product.name} online at Heralds Sri Lanka for ${priceText}.${styleList}${colorList} Crafted for Sri Lankan weather with islandwide courier delivery and Cash on Delivery.`;
}
