/**
 * Realistic Garment Print Compositor
 * Applies cylindrical torso perspective curvature, fabric-fold displacement mapping,
 * shadow/highlight lighting modulation, and textile weave blending onto generated shirt images.
 */

function clamp(val, min, max) {
  return val < min ? min : val > max ? max : val;
}

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`Failed to load image: ${src.slice(0, 80)}`));
    img.src = src;
  });
}

/**
 * Bilinear interpolation sample from RGBA pixel array
 */
function sampleBilinear(data, width, height, x, y) {
  if (x < 0 || y < 0 || x >= width - 1 || y >= height - 1) {
    const cx = clamp(Math.round(x), 0, width - 1);
    const cy = clamp(Math.round(y), 0, height - 1);
    const idx = (cy * width + cx) * 4;
    if (x < -1 || y < -1 || x > width || y > height) {
      return [0, 0, 0, 0];
    }
    return [data[idx], data[idx + 1], data[idx + 2], data[idx + 3]];
  }

  const x0 = Math.floor(x);
  const y0 = Math.floor(y);
  const x1 = x0 + 1;
  const y1 = y0 + 1;
  const fx = x - x0;
  const fy = y - y0;

  const i00 = (y0 * width + x0) * 4;
  const i10 = (y0 * width + x1) * 4;
  const i01 = (y1 * width + x0) * 4;
  const i11 = (y1 * width + x1) * 4;

  const w00 = (1 - fx) * (1 - fy);
  const w10 = fx * (1 - fy);
  const w01 = (1 - fx) * fy;
  const w11 = fx * fy;

  return [
    data[i00] * w00 + data[i10] * w10 + data[i01] * w01 + data[i11] * w11,
    data[i00 + 1] * w00 + data[i10 + 1] * w10 + data[i01 + 1] * w01 + data[i11 + 1] * w11,
    data[i00 + 2] * w00 + data[i10 + 2] * w10 + data[i01 + 2] * w01 + data[i11 + 2] * w11,
    data[i00 + 3] * w00 + data[i10 + 3] * w10 + data[i01 + 3] * w01 + data[i11 + 3] * w11
  ];
}

/**
 * Composites artwork realistically onto the generated shirt image.
 * Returns a PNG/JPEG data URL.
 */
export async function composeRealisticGarmentPrint({
  baseImageUrl,
  artworkUrl,
  overlayPos = { x: 50, y: 38 },
  overlayScalePct = 22,
  displacementStrength = 10,
  fabricTextureStrength = 0.2,
  inkOpacity = 0.94,
  outputMime = 'image/jpeg',
  outputQuality = 0.92
}) {
  const baseImg = await loadImage(baseImageUrl);
  const width = baseImg.naturalWidth || 1024;
  const height = baseImg.naturalHeight || 1024;

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(baseImg, 0, 0, width, height);

  if (!artworkUrl) {
    return canvas.toDataURL(outputMime, outputQuality);
  }

  const artImg = await loadImage(artworkUrl);
  const artW = clamp(Math.round((width * overlayScalePct) / 100), 24, width);
  const artAspect = (artImg.naturalHeight || 1) / (artImg.naturalWidth || 1);
  const artH = clamp(Math.round(artW * artAspect), 24, height);

  // Render artwork into an offscreen buffer at target scale for clean sampling
  const artCanvas = document.createElement('canvas');
  artCanvas.width = artW;
  artCanvas.height = artH;
  const artCtx = artCanvas.getContext('2d', { willReadFrequently: true });
  artCtx.drawImage(artImg, 0, 0, artW, artH);
  const artPixels = artCtx.getImageData(0, 0, artW, artH).data;

  const centerX = Math.round((width * overlayPos.x) / 100);
  const centerY = Math.round((height * overlayPos.y) / 100);
  const startX = clamp(centerX - Math.floor(artW / 2), 0, width - 1);
  const startY = clamp(centerY - Math.floor(artH / 2), 0, height - 1);
  const endX = clamp(startX + artW, 0, width);
  const endY = clamp(startY + artH, 0, height);

  const regionW = endX - startX;
  const regionH = endY - startY;
  if (regionW <= 4 || regionH <= 4) {
    return canvas.toDataURL(outputMime, outputQuality);
  }

  // Pad region slightly for fold gradient sampling
  const pad = 4;
  const rx0 = clamp(startX - pad, 0, width - 1);
  const ry0 = clamp(startY - pad, 0, height - 1);
  const rx1 = clamp(endX + pad, 0, width);
  const ry1 = clamp(endY + pad, 0, height);
  const rw = rx1 - rx0;
  const rh = ry1 - ry0;

  const baseRegion = ctx.getImageData(rx0, ry0, rw, rh);
  const baseData = baseRegion.data;

  // Compute raw luminance across region
  const lum = new Float32Array(rw * rh);
  let lumSum = 0;
  for (let i = 0, p = 0; i < baseData.length; i += 4, p++) {
    const l = 0.299 * baseData[i] + 0.587 * baseData[i + 1] + 0.114 * baseData[i + 2];
    lum[p] = l;
    lumSum += l;
  }
  const meanLum = Math.max(lumSum / Math.max(1, lum.length), 36);

  // Smooth luminance (3x3 box pass x2) to separate macro cloth folds from micro fiber weave
  const smoothLum = new Float32Array(lum);
  const tmpLum = new Float32Array(lum.length);
  for (let pass = 0; pass < 2; pass++) {
    for (let y = 1; y < rh - 1; y++) {
      for (let x = 1; x < rw - 1; x++) {
        let acc = 0;
        for (let ky = -1; ky <= 1; ky++) {
          const row = (y + ky) * rw;
          acc += smoothLum[row + x - 1] + smoothLum[row + x] + smoothLum[row + x + 1];
        }
        tmpLum[y * rw + x] = acc / 9;
      }
    }
    smoothLum.set(tmpLum);
  }

  // Apply perspective curvature + fold displacement + shading + weave texture
  for (let y = startY; y < endY; y++) {
    const localY = y - ry0;
    const ny = ((y - startY) / Math.max(1, regionH)) * 2 - 1; // [-1, 1]

    for (let x = startX; x < endX; x++) {
      const localX = x - rx0;
      const pIdx = localY * rw + localX;
      const nx = ((x - startX) / Math.max(1, regionW)) * 2 - 1; // [-1, 1]

      // Cylindrical chest/torso curvature warp
      const curveX = nx * (1 + 0.045 * (nx * nx));
      const curveY = ny - 0.025 * (1 - nx * nx);

      const lx0 = clamp(localX - 2, 0, rw - 1);
      const lx1 = clamp(localX + 2, 0, rw - 1);
      const ly0 = clamp(localY - 2, 0, rh - 1);
      const ly1 = clamp(localY + 2, 0, rh - 1);

      const gradX = (smoothLum[localY * rw + lx1] - smoothLum[localY * rw + lx0]) / 255;
      const gradY = (smoothLum[ly1 * rw + localX] - smoothLum[ly0 * rw + localX]) / 255;
      const depthNorm = (smoothLum[pIdx] - meanLum) / 255;

      const dispX = gradX * displacementStrength + depthNorm * (displacementStrength * 0.35);
      const dispY = gradY * displacementStrength;

      const srcX = ((curveX + 1) * 0.5) * (artW - 1) + dispX;
      const srcY = ((curveY + 1) * 0.5) * (artH - 1) + dispY;

      const [ar, ag, ab, aa] = sampleBilinear(artPixels, artW, artH, srcX, srcY);
      if (aa < 4) continue;

      const bIdx = pIdx * 4;
      const br = baseData[bIdx];
      const bg = baseData[bIdx + 1];
      const bb = baseData[bIdx + 2];

      const rawL = lum[pIdx];
      const smL = smoothLum[pIdx];

      // Shirt fold lighting multiplier & subtle highlight sheen
      const shade = clamp(smL / meanLum, 0.56, 1.16);
      const microWeave = (rawL - smL) * fabricTextureStrength;
      const specular = Math.max(0, smL - meanLum) * 0.14;

      const shadedR = clamp(ar * shade + microWeave + specular, 0, 255);
      const shadedG = clamp(ag * shade + microWeave + specular, 0, 255);
      const shadedB = clamp(ab * shade + microWeave + specular, 0, 255);

      const alpha = (aa / 255) * inkOpacity;
      baseData[bIdx] = Math.round(br * (1 - alpha) + shadedR * alpha);
      baseData[bIdx + 1] = Math.round(bg * (1 - alpha) + shadedG * alpha);
      baseData[bIdx + 2] = Math.round(bb * (1 - alpha) + shadedB * alpha);
    }
  }

  ctx.putImageData(baseRegion, rx0, ry0);
  return canvas.toDataURL(outputMime, outputQuality);
}
