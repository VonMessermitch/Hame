/**
 * Decodificador de texturas clásicas (.dds DXT1/DXT3/DXT5/RGBA, .tga y formatos estándar PNG/JPG/BMP)
 * hacia Data URL PNG estándar compatible con Three.js y glTF 2.0 (.glb).
 */

function rgb565ToRgb888(c: number): [number, number, number] {
  const r5 = (c >> 11) & 0x1f;
  const g6 = (c >> 5) & 0x3f;
  const b5 = c & 0x1f;
  return [
    Math.round((r5 * 255) / 31),
    Math.round((g6 * 255) / 63),
    Math.round((b5 * 255) / 31),
  ];
}

function decodeDxtColorBlock(
  view: DataView,
  blockOffset: number,
  isDxt1: boolean,
  outColors: Uint8Array, // 16 * 4 bytes
) {
  const c0 = view.getUint16(blockOffset, true);
  const c1 = view.getUint16(blockOffset + 2, true);
  const [r0, g0, b0] = rgb565ToRgb888(c0);
  const [r1, g1, b1] = rgb565ToRgb888(c1);

  const pal = [
    [r0, g0, b0, 255],
    [r1, g1, b1, 255],
    [0, 0, 0, 255],
    [0, 0, 0, 255],
  ];

  if (isDxt1 && c0 <= c1) {
    pal[2] = [Math.round((r0 + r1) / 2), Math.round((g0 + g1) / 2), Math.round((b0 + b1) / 2), 255];
    pal[3] = [0, 0, 0, 0];
  } else {
    pal[2] = [
      Math.round((2 * r0 + r1) / 3),
      Math.round((2 * g0 + g1) / 3),
      Math.round((2 * b0 + b1) / 3),
      255,
    ];
    pal[3] = [
      Math.round((r0 + 2 * r1) / 3),
      Math.round((g0 + 2 * g1) / 3),
      Math.round((b0 + 2 * b1) / 3),
      255,
    ];
  }

  const bits = view.getUint32(blockOffset + 4, true);
  for (let i = 0; i < 16; i++) {
    const idx = (bits >>> (i * 2)) & 0x3;
    const p = pal[idx];
    outColors[i * 4] = p[0];
    outColors[i * 4 + 1] = p[1];
    outColors[i * 4 + 2] = p[2];
    outColors[i * 4 + 3] = p[3];
  }
}

function decodeDxt5AlphaBlock(bytes: Uint8Array, offset: number, outAlphas: Uint8Array) {
  const a0 = bytes[offset];
  const a1 = bytes[offset + 1];
  const table = new Uint8Array(8);
  table[0] = a0;
  table[1] = a1;

  if (a0 > a1) {
    for (let i = 1; i <= 6; i++) {
      table[1 + i] = Math.round(((7 - i) * a0 + i * a1) / 7);
    }
  } else {
    for (let i = 1; i <= 4; i++) {
      table[1 + i] = Math.round(((5 - i) * a0 + i * a1) / 5);
    }
    table[6] = 0;
    table[7] = 255;
  }

  // Leer 48 bits en dos enteros de 24 bits (little-endian)
  const low24 = bytes[offset + 2] | (bytes[offset + 3] << 8) | (bytes[offset + 4] << 16);
  const high24 = bytes[offset + 5] | (bytes[offset + 6] << 8) | (bytes[offset + 7] << 16);

  for (let i = 0; i < 8; i++) {
    outAlphas[i] = table[(low24 >>> (i * 3)) & 0x7];
    outAlphas[8 + i] = table[(high24 >>> (i * 3)) & 0x7];
  }
}

export function decodeDDSBufferToRgba(buffer: ArrayBuffer): {
  width: number;
  height: number;
  rgba: Uint8ClampedArray;
} {
  if (buffer.byteLength < 128) {
    throw new Error('Archivo DDS demasiado corto o inválido.');
  }
  const view = new DataView(buffer);
  const bytes = new Uint8Array(buffer);
  const magic = String.fromCharCode(bytes[0], bytes[1], bytes[2], bytes[3]);
  if (magic !== 'DDS ') {
    throw new Error('Cabecera DDS inválida (se esperaba "DDS ").');
  }

  const height = view.getUint32(12, true);
  const width = view.getUint32(16, true);
  const pfFlags = view.getUint32(80, true);
  const fourCC = String.fromCharCode(bytes[84], bytes[85], bytes[86], bytes[87]);
  const rgbBitCount = view.getUint32(88, true);
  const rMask = view.getUint32(92, true);
  const gMask = view.getUint32(96, true);
  const bMask = view.getUint32(100, true);
  const aMask = view.getUint32(104, true);

  let dataOffset = 128;
  let resolvedFormat = fourCC;

  if ((pfFlags & 0x4) !== 0 && fourCC === 'DX10' && buffer.byteLength >= 148) {
    const dxgi = view.getUint32(128, true);
    dataOffset = 148;
    if (dxgi >= 70 && dxgi <= 72) resolvedFormat = 'DXT1';
    else if (dxgi >= 73 && dxgi <= 75) resolvedFormat = 'DXT3';
    else if (dxgi >= 76 && dxgi <= 78) resolvedFormat = 'DXT5';
    else if (dxgi === 87 || dxgi === 88 || dxgi === 28 || dxgi === 29) resolvedFormat = 'RGBA';
  }

  const rgba = new Uint8ClampedArray(width * height * 4);

  if ((pfFlags & 0x4) !== 0 && (resolvedFormat === 'DXT1' || resolvedFormat === 'DXT3' || resolvedFormat === 'DXT5')) {
    const blocksX = Math.max(1, Math.ceil(width / 4));
    const blocksY = Math.max(1, Math.ceil(height / 4));
    const blockBytes = resolvedFormat === 'DXT1' ? 8 : 16;
    const blockColors = new Uint8Array(16 * 4);
    const blockAlphas = new Uint8Array(16);

    let ptr = dataOffset;
    for (let by = 0; by < blocksY; by++) {
      for (let bx = 0; bx < blocksX; bx++) {
        if (ptr + blockBytes > buffer.byteLength) break;

        if (resolvedFormat === 'DXT1') {
          decodeDxtColorBlock(view, ptr, true, blockColors);
        } else if (resolvedFormat === 'DXT3') {
          for (let i = 0; i < 8; i++) {
            const byteVal = bytes[ptr + i];
            blockAlphas[i * 2] = (byteVal & 0x0f) * 17;
            blockAlphas[i * 2 + 1] = ((byteVal >> 4) & 0x0f) * 17;
          }
          decodeDxtColorBlock(view, ptr + 8, false, blockColors);
        } else {
          decodeDxt5AlphaBlock(bytes, ptr, blockAlphas);
          decodeDxtColorBlock(view, ptr + 8, false, blockColors);
        }

        for (let py = 0; py < 4; py++) {
          const y = by * 4 + py;
          if (y >= height) continue;
          for (let px = 0; px < 4; px++) {
            const x = bx * 4 + px;
            if (x >= width) continue;
            const srcIdx = py * 4 + px;
            const dstIdx = (y * width + x) * 4;
            rgba[dstIdx] = blockColors[srcIdx * 4];
            rgba[dstIdx + 1] = blockColors[srcIdx * 4 + 1];
            rgba[dstIdx + 2] = blockColors[srcIdx * 4 + 2];
            rgba[dstIdx + 3] =
              resolvedFormat === 'DXT1' ? blockColors[srcIdx * 4 + 3] : blockAlphas[srcIdx];
          }
        }

        ptr += blockBytes;
      }
    }
    return {width, height, rgba};
  }

  // DDS sin compresión (24 o 32 bits)
  if (rgbBitCount === 32 || rgbBitCount === 24) {
    const step = rgbBitCount / 8;
    const isBgra = bMask === 0x000000ff || rMask === 0x00ff0000;
    for (let i = 0; i < width * height; i++) {
      const p = dataOffset + i * step;
      if (p + step > buffer.byteLength) break;
      const b0 = bytes[p];
      const b1 = bytes[p + 1];
      const b2 = bytes[p + 2];
      const b3 = step === 4 && (aMask !== 0 || (pfFlags & 0x1) !== 0) ? bytes[p + 3] : 255;

      const d = i * 4;
      if (isBgra) {
        rgba[d] = b2;
        rgba[d + 1] = b1;
        rgba[d + 2] = b0;
      } else {
        rgba[d] = b0;
        rgba[d + 1] = b1;
        rgba[d + 2] = b2;
      }
      rgba[d + 3] = b3;
      void gMask;
    }
    return {width, height, rgba};
  }

  throw new Error(`Formato DDS "${resolvedFormat || rgbBitCount + 'bpp'}" no soportado.`);
}

export function decodeTGABufferToRgba(buffer: ArrayBuffer): {
  width: number;
  height: number;
  rgba: Uint8ClampedArray;
} {
  if (buffer.byteLength < 18) {
    throw new Error('Archivo TGA inválido.');
  }
  const view = new DataView(buffer);
  const bytes = new Uint8Array(buffer);
  const idLength = bytes[0];
  const imageType = bytes[2];
  const width = view.getUint16(12, true);
  const height = view.getUint16(14, true);
  const bpp = bytes[16];
  const descriptor = bytes[17];
  const topOrigin = (descriptor & 0x20) !== 0;

  if ((imageType !== 2 && imageType !== 10) || (bpp !== 24 && bpp !== 32)) {
    throw new Error('Solo se soportan TGA RGB/RGBA de 24/32 bits sin comprimir o RLE.');
  }

  const pixelBytes = bpp / 8;
  const rgba = new Uint8ClampedArray(width * height * 4);
  let ptr = 18 + idLength;
  let pixelIdx = 0;
  const totalPixels = width * height;

  const writePixel = (idx: number, b: number, g: number, r: number, a: number) => {
    const x = idx % width;
    const rawY = Math.floor(idx / width);
    const y = topOrigin ? rawY : height - 1 - rawY;
    const dst = (y * width + x) * 4;
    rgba[dst] = r;
    rgba[dst + 1] = g;
    rgba[dst + 2] = b;
    rgba[dst + 3] = a;
  };

  if (imageType === 2) {
    while (pixelIdx < totalPixels && ptr + pixelBytes <= buffer.byteLength) {
      const b = bytes[ptr];
      const g = bytes[ptr + 1];
      const r = bytes[ptr + 2];
      const a = pixelBytes === 4 ? bytes[ptr + 3] : 255;
      writePixel(pixelIdx++, b, g, r, a);
      ptr += pixelBytes;
    }
  } else {
    while (pixelIdx < totalPixels && ptr < buffer.byteLength) {
      const header = bytes[ptr++];
      const count = (header & 0x7f) + 1;
      if ((header & 0x80) !== 0) {
        const b = bytes[ptr] ?? 0;
        const g = bytes[ptr + 1] ?? 0;
        const r = bytes[ptr + 2] ?? 0;
        const a = pixelBytes === 4 ? (bytes[ptr + 3] ?? 255) : 255;
        ptr += pixelBytes;
        for (let k = 0; k < count && pixelIdx < totalPixels; k++) {
          writePixel(pixelIdx++, b, g, r, a);
        }
      } else {
        for (let k = 0; k < count && pixelIdx < totalPixels && ptr + pixelBytes <= buffer.byteLength; k++) {
          const b = bytes[ptr];
          const g = bytes[ptr + 1];
          const r = bytes[ptr + 2];
          const a = pixelBytes === 4 ? bytes[ptr + 3] : 255;
          ptr += pixelBytes;
          writePixel(pixelIdx++, b, g, r, a);
        }
      }
    }
  }

  return {width, height, rgba};
}

function rgbaToPngDataUrl(width: number, height: number, rgba: Uint8ClampedArray, maxDim = 1024): string {
  const scale = Math.max(width, height) > maxDim ? maxDim / Math.max(width, height) : 1;
  const srcCanvas = document.createElement('canvas');
  srcCanvas.width = width;
  srcCanvas.height = height;
  const sctx = srcCanvas.getContext('2d');
  if (!sctx) throw new Error('Contexto 2D no disponible.');
  const imgData = new ImageData(new Uint8ClampedArray(rgba), width, height);
  sctx.putImageData(imgData, 0, 0);

  if (scale === 1) {
    return srcCanvas.toDataURL('image/png');
  }

  const outW = Math.max(1, Math.round(width * scale));
  const outH = Math.max(1, Math.round(height * scale));
  const dstCanvas = document.createElement('canvas');
  dstCanvas.width = outW;
  dstCanvas.height = outH;
  const dctx = dstCanvas.getContext('2d');
  if (!dctx) return srcCanvas.toDataURL('image/png');
  dctx.drawImage(srcCanvas, 0, 0, outW, outH);
  return dstCanvas.toDataURL('image/png');
}

/**
 * Convierte un archivo de textura (.dds, .tga, .png, .jpg, .bmp, .webp) a Data URL PNG
 * para previsualizar en WebGL e incrustar directamente dentro de archivos .glb (glTF 2.0).
 */
export async function loadTextureFileAsPngDataUrl(
  file: File,
  maxDim = 1024,
): Promise<{dataUrl: string; width: number; height: number; formatLabel: string}> {
  const lower = file.name.toLowerCase();

  if (lower.endsWith('.dds')) {
    const buffer = await file.arrayBuffer();
    const {width, height, rgba} = decodeDDSBufferToRgba(buffer);
    return {
      dataUrl: rgbaToPngDataUrl(width, height, rgba, maxDim),
      width,
      height,
      formatLabel: 'DDS → PNG',
    };
  }

  if (lower.endsWith('.tga')) {
    const buffer = await file.arrayBuffer();
    const {width, height, rgba} = decodeTGABufferToRgba(buffer);
    return {
      dataUrl: rgbaToPngDataUrl(width, height, rgba, maxDim),
      width,
      height,
      formatLabel: 'TGA → PNG',
    };
  }

  const rawUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('No se pudo leer el archivo de textura.'));
    reader.readAsDataURL(file);
  });

  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error('Formato de imagen no reconocido.'));
    el.src = rawUrl;
  });

  const scale = Math.max(img.width, img.height) > maxDim ? maxDim / Math.max(img.width, img.height) : 1;
  const w = Math.max(1, Math.round(img.width * scale));
  const h = Math.max(1, Math.round(img.height * scale));
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Contexto 2D no disponible.');
  ctx.drawImage(img, 0, 0, w, h);

  return {
    dataUrl: canvas.toDataURL('image/png'),
    width: w,
    height: h,
    formatLabel: 'PNG',
  };
}
