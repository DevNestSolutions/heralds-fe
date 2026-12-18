/**
 * Heralds Clothing - Complete Custom Shirt WhatsApp Order Formatter & Persistent Preview Uploader
 */

export const HERALDS_WHATSAPP_NUMBER = '94705700616';

export function buildCustomOrderWhatsAppMessage({
  orderId = null,
  config,
  printConfig,
  selectedPrint = null,
  logoFileInfo = null,
  frontImageUrl = null,
  backImageUrl = null
}) {
  const isShirt = config.garmentType === 'Shirt';
  const fabricValue = config.fabric === 'Other' && config.customFabricNote
    ? `Other (${config.customFabricNote})`
    : config.fabric;

  const hasArtwork = Boolean(selectedPrint || logoFileInfo);
  const printSizeDisplay = printConfig.size === 'Custom Dimensions'
    ? `Custom Dimensions (${printConfig.widthCm} cm x ${printConfig.heightCm} cm)`
    : printConfig.size;

  const lines = [
    '*HERALDS CLOTHING – CUSTOM SHIRT ORDER*',
    ...(orderId ? [`*Order Ref:* #HER-${orderId}`] : []),
    '',
    `• Garment Type: ${config.garmentType}`,
    `• Shirt Style: ${config.shirtStyle}`,
    `• Sleeve Type: ${config.sleeveType}`,
    `• ${isShirt ? 'Collar Type' : 'Neckline'}: ${config.collarType}`,
    `• Fit: ${config.fitType}`,
    `• Pocket Style: ${config.pocket}`,
    ...(isShirt ? [
      `• Buttons: ${config.buttons}`,
      `• Hem Style: ${config.hemStyle}`
    ] : []),
    `• Fabric: ${fabricValue}`,
    `• Pattern: ${config.pattern}`,
    `• Main Colour: ${config.colors.main.label} (${config.colors.main.hex})`,
    ...(config.colors.secondary?.hex && config.colors.secondary.hex !== config.colors.main.hex
      ? [`• Secondary Colour: ${config.colors.secondary.label} (${config.colors.secondary.hex})`]
      : []),
    ...(config.colors.collar?.hex && config.colors.collar.hex !== config.colors.main.hex
      ? [`• Collar Colour: ${config.colors.collar.label} (${config.colors.collar.hex})`]
      : []),
    ...(config.colors.sleeve?.hex && config.colors.sleeve.hex !== config.colors.main.hex
      ? [`• Sleeve Colour: ${config.colors.sleeve.label} (${config.colors.sleeve.hex})`]
      : []),
    ...(config.pocket !== 'No Pocket' && config.colors.pocket?.hex && config.colors.pocket.hex !== config.colors.main.hex
      ? [`• Pocket Colour: ${config.colors.pocket.label} (${config.colors.pocket.hex})`]
      : []),
    ...(isShirt && config.buttons !== 'Hidden'
      ? [`• Button Colour: ${config.colors.button.label} (${config.colors.button.hex})`]
      : [])
  ];

  if (selectedPrint) {
    lines.push(`• Selected Print Name: ${selectedPrint.name} (ID #${selectedPrint.id})`);
  } else if (logoFileInfo) {
    lines.push(`• Custom Artwork File: ${logoFileInfo.name}`);
  }

  if (hasArtwork) {
    lines.push(`• Print Placement: ${printConfig.placements.join(', ')} (${printConfig.position})`);
    lines.push(`• Print Size: ${printSizeDisplay}`);
    if (printConfig.instructions?.trim()) {
      lines.push(`• Print Placement Instructions: ${printConfig.instructions.trim()}`);
    }
  }

  if (config.customDescription?.trim()) {
    lines.push(`• Custom Design Instructions: ${config.customDescription.trim()}`);
  }

  if (frontImageUrl) {
    lines.push('');
    lines.push(`• Generated Design Image URL: ${frontImageUrl}`);
  }
  if (backImageUrl) {
    lines.push(`• Generated Back View URL: ${backImageUrl}`);
  }

  return lines.join('\n');
}

export function buildWhatsAppChatUrl(messageText) {
  return `https://wa.me/${HERALDS_WHATSAPP_NUMBER}?text=${encodeURIComponent(messageText)}`;
}

/**
 * Converts a data URL to a File object for Web Share API image attachment on mobile browsers.
 */
export async function dataUrlToFile(dataUrl, filename = 'heralds-custom-shirt.png') {
  const res = await fetch(dataUrl);
  const blob = await res.blob();
  return new File([blob], filename, { type: blob.type || 'image/png' });
}
