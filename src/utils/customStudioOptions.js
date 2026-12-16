/**
 * Heralds Custom Shirt Studio - Option Definitions, Color Swatches & Logo Compositing Helpers
 */

export const GARMENT_TYPES = [
  { id: 'Shirt', label: 'Shirt', subtitle: 'Formal, Casual, Oxford, Linen & Cuban' },
  { id: 'T-Shirt', label: 'T-Shirt', subtitle: 'Optional Crew, V-Neck & Streetwear' }
];

export const SHIRT_STYLES = ['Formal', 'Casual', 'Oxford', 'Linen', 'Cuban', 'Overshirt'];
export const TSHIRT_STYLES = ['Classic Crew', 'Relaxed Heavyweight', 'Streetwear Boxy', 'Smart Minimal'];

export const SLEEVE_TYPES = ['Short Sleeve', 'Long Sleeve'];

export const SHIRT_COLLARS = ['Classic', 'Button-Down', 'Spread', 'Mandarin', 'Cuban'];
export const TSHIRT_COLLARS = ['Crew Neck', 'V-Neck', 'Mock Neck', 'Henley'];

export const FIT_TYPES = ['Slim Fit', 'Regular Fit', 'Relaxed Fit', 'Oversized'];
export const POCKET_TYPES = ['No Pocket', 'Single Pocket', 'Double Pocket'];
export const BUTTON_STYLES = ['Standard', 'Contrast', 'Hidden'];
export const HEM_STYLES = ['Curved', 'Straight'];
export const FABRIC_TYPES = ['Cotton', 'Linen', 'Oxford', 'Polyester Blend', 'Other'];
export const PATTERN_TYPES = ['Plain', 'Striped', 'Checked', 'Floral', 'Geometric', 'Custom'];

export const PRINT_PLACEMENTS = ['Front', 'Back', 'Both Front and Back'];

export const PRINT_POSITIONS = [
  'Left Chest',
  'Right Chest',
  'Centre Chest',
  'Lower Front',
  'Upper Back',
  'Centre Back',
  'Full Back',
  'Sleeve',
  'Custom Position'
];

export const PRINT_SIZES = ['Small', 'Medium', 'Large', 'Full Size', 'Custom Dimensions'];

export const LUXURY_SWATCHES = [
  { label: 'Ivory White', hex: '#FFFFFF' },
  { label: 'Jet Black', hex: '#181818' },
  { label: 'Midnight Navy', hex: '#1C2841' },
  { label: 'Deep Burgundy', hex: '#721827' },
  { label: 'Olive Sage', hex: '#556B2F' },
  { label: 'Sand Beige', hex: '#D8C8B0' },
  { label: 'Slate Grey', hex: '#5A626A' },
  { label: 'Sky Blue', hex: '#7BAFD4' },
  { label: 'Charcoal', hex: '#34383B' },
  { label: 'Heralds Gold', hex: '#D4AF37' }
];

export const DEFAULT_CUSTOM_CONFIG = {
  garmentType: 'Shirt',
  shirtStyle: 'Casual',
  sleeveType: 'Short Sleeve',
  collarType: 'Classic',
  fitType: 'Regular Fit',
  pocket: 'Single Pocket',
  buttons: 'Standard',
  hemStyle: 'Curved',
  fabric: 'Cotton',
  customFabricNote: '',
  pattern: 'Plain',
  colors: {
    main: { label: 'Ivory White', hex: '#FFFFFF' },
    secondary: { label: 'Midnight Navy', hex: '#1C2841' },
    collar: { label: 'Ivory White', hex: '#FFFFFF' },
    sleeve: { label: 'Ivory White', hex: '#FFFFFF' },
    pocket: { label: 'Ivory White', hex: '#FFFFFF' },
    button: { label: 'Jet Black', hex: '#181818' }
  },
  customDescription: ''
};

export const DEFAULT_PRINT_CONFIG = {
  placements: ['Front'],
  position: 'Left Chest',
  size: 'Small',
  widthCm: '10',
  heightCm: '10',
  instructions: ''
};

export const POSITION_PRESETS = {
  'Left Chest': { x: 60, y: 36 },
  'Right Chest': { x: 40, y: 36 },
  'Centre Chest': { x: 50, y: 38 },
  'Lower Front': { x: 50, y: 66 },
  'Upper Back': { x: 50, y: 28 },
  'Centre Back': { x: 50, y: 44 },
  'Full Back': { x: 50, y: 46 },
  'Sleeve': { x: 24, y: 42 },
  'Custom Position': { x: 50, y: 42 }
};

export const SIZE_SCALE_PRESETS = {
  'Small': 14,
  'Medium': 22,
  'Large': 32,
  'Full Size': 42,
  'Custom Dimensions': 24
};

const ALLOWED_MIME_TYPES = ['image/png', 'image/jpeg', 'image/jpg', 'image/webp'];
const ALLOWED_EXT_RE = /\.(png|jpe?g|webp)$/i;
const MAX_LOGO_BYTES = 5 * 1024 * 1024; // 5 MB

export function validateLogoFile(file) {
  if (!file) return { valid: false, error: 'No file selected.' };
  if (!ALLOWED_MIME_TYPES.includes(file.type) && !ALLOWED_EXT_RE.test(file.name || '')) {
    return { valid: false, error: 'Invalid file type. Please upload a PNG, JPG, JPEG, or WEBP image.' };
  }
  if (file.size > MAX_LOGO_BYTES) {
    return { valid: false, error: 'File size exceeds 5 MB. Please upload a smaller image.' };
  }
  return { valid: true, error: null };
}

/**
 * Composites the generated garment image with the untouched user logo overlay
 * on an offscreen canvas for clean PNG preview download.
 */
export async function composePreviewPng({ baseImageUrl, logoDataUrl, showLogo, overlayPos, overlayScalePct }) {
  const loadImage = (src) =>
    new Promise((resolve, reject) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error('Failed to load image for export.'));
      img.src = src;
    });

  const baseImg = await loadImage(baseImageUrl);
  const canvas = document.createElement('canvas');
  canvas.width = baseImg.naturalWidth || 1024;
  canvas.height = baseImg.naturalHeight || 1024;
  const ctx = canvas.getContext('2d');

  ctx.drawImage(baseImg, 0, 0, canvas.width, canvas.height);

  if (showLogo && logoDataUrl) {
    const logoImg = await loadImage(logoDataUrl);
    const targetWidth = (canvas.width * overlayScalePct) / 100;
    const aspect = logoImg.naturalHeight / (logoImg.naturalWidth || 1);
    const targetHeight = targetWidth * aspect;
    const centerX = (canvas.width * overlayPos.x) / 100;
    const centerY = (canvas.height * overlayPos.y) / 100;

    ctx.drawImage(
      logoImg,
      centerX - targetWidth / 2,
      centerY - targetHeight / 2,
      targetWidth,
      targetHeight
    );
  }

  return canvas.toDataURL('image/png');
}
