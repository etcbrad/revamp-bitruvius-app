export interface PartEffects {
  mode: 'original' | 'silhouette' | 'stained-glass';
  threshold: number;
  saturation: number;
  blur: number;
  pixelate: number;
  feather: number;
  tint?: string;
}

export interface CutoutPart {
  id: string;
  originalDataUrl: string;
  processedDataUrl: string;
  x: number;
  y: number;
  width: number;
  height: number;
  effects: PartEffects;
  anchors: { id: string; x: number; y: number }[];
}

export const defaultEffects: PartEffects = {
  mode: 'silhouette',
  threshold: 180, // High enough to catch gray anti-aliasing around black
  saturation: 100,
  blur: 0,
  pixelate: 1,
  feather: 0,
};

function hexToRgb(hex: string) {
  const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  return result ? {
    r: parseInt(result[1], 16),
    g: parseInt(result[2], 16),
    b: parseInt(result[3], 16)
  } : null;
}

export async function processPartEffects(
  originalDataUrl: string,
  effects: PartEffects
): Promise<string> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      let canvas = document.createElement('canvas');
      canvas.width = img.width;
      canvas.height = img.height;
      let ctx = canvas.getContext('2d', { willReadFrequently: true })!;

      // 1. Pixelation (downscale then upscale)
      if (effects.pixelate > 1) {
        const pSize = effects.pixelate;
        const sw = Math.ceil(img.width / pSize);
        const sh = Math.ceil(img.height / pSize);
        
        const offCanvas = document.createElement('canvas');
        offCanvas.width = sw;
        offCanvas.height = sh;
        const offCtx = offCanvas.getContext('2d')!;
        offCtx.drawImage(img, 0, 0, sw, sh);
        
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(offCanvas, 0, 0, sw, sh, 0, 0, canvas.width, canvas.height);
        ctx.imageSmoothingEnabled = true;
      } else {
        ctx.drawImage(img, 0, 0);
      }

      // 2. CSS Filters (Blur, Saturation)
      if (effects.blur > 0 || effects.saturation !== 100) {
        const offCanvas = document.createElement('canvas');
        offCanvas.width = canvas.width;
        offCanvas.height = canvas.height;
        const offCtx = offCanvas.getContext('2d')!;
        offCtx.putImageData(ctx.getImageData(0, 0, canvas.width, canvas.height), 0, 0);
        
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.filter = `saturate(${effects.saturation}%) blur(${effects.blur}px)`;
        ctx.drawImage(offCanvas, 0, 0);
        ctx.filter = 'none';
      }

      // 3. Pixel Manipulation (Silhouette, Stained Glass)
      const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const data = imageData.data;
      const tintColor = effects.tint ? hexToRgb(effects.tint) : null;

      for (let i = 0; i < data.length; i += 4) {
        const r = data[i];
        const g = data[i + 1];
        const b = data[i + 2];
        const a = data[i + 3];

        if (effects.mode === 'silhouette') {
          // Sharp edges, absolute thresholding to eliminate white borders/fringing
          const luminance = 0.299 * r + 0.587 * g + 0.114 * b;
          
          if (luminance > effects.threshold || a < 128) {
            // Drop white/light backgrounds and semi-transparent fringe
            data[i + 3] = 0;
          } else {
            // Stark black, solid alpha
            data[i] = 0;
            data[i + 1] = 0;
            data[i + 2] = 0;
            data[i + 3] = 255;
          }
        } else if (effects.mode === 'stained-glass') {
          if (a < 5) continue;
          data[i + 3] = Math.min(255, a * 0.85);
          if (tintColor) {
            data[i] = Math.min(255, (r * 0.4 + tintColor.r * 0.6));
            data[i + 1] = Math.min(255, (g * 0.4 + tintColor.g * 0.6));
            data[i + 2] = Math.min(255, (b * 0.4 + tintColor.b * 0.6));
          } else {
            data[i] = Math.min(255, r * 1.3);
            data[i + 1] = Math.min(255, g * 1.3);
            data[i + 2] = Math.min(255, b * 1.3);
          }
        } else {
          // Original mode, just drop completely transparent
          if (a < 5) data[i + 3] = 0;
        }
      }

      ctx.putImageData(imageData, 0, 0);

      // 4. Feathering
      if (effects.feather > 0) {
         const maskCanvas = document.createElement('canvas');
         maskCanvas.width = canvas.width;
         maskCanvas.height = canvas.height;
         const maskCtx = maskCanvas.getContext('2d')!;
         
         maskCtx.putImageData(ctx.getImageData(0,0,canvas.width,canvas.height), 0, 0);
         
         ctx.clearRect(0,0,canvas.width,canvas.height);
         ctx.filter = `blur(${effects.feather}px)`;
         ctx.drawImage(maskCanvas, 0, 0);
         ctx.filter = 'none';
         
         ctx.globalCompositeOperation = 'source-in';
         ctx.drawImage(maskCanvas, 0, 0);
         ctx.globalCompositeOperation = 'source-over';
      }

      resolve(canvas.toDataURL('image/png'));
    };
    img.src = originalDataUrl;
  });
}

// Split a single part into two using a line defined by (x1, y1) to (x2, y2) in the part's local coordinates.
export async function splitPart(
  part: CutoutPart,
  x1: number, y1: number,
  x2: number, y2: number
): Promise<[CutoutPart | null, CutoutPart | null]> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      const canvasA = document.createElement('canvas');
      const canvasB = document.createElement('canvas');
      canvasA.width = img.width; canvasA.height = img.height;
      canvasB.width = img.width; canvasB.height = img.height;
      
      const ctxA = canvasA.getContext('2d')!;
      const ctxB = canvasB.getContext('2d')!;
      
      const tempCanvas = document.createElement('canvas');
      tempCanvas.width = img.width; tempCanvas.height = img.height;
      const tCtx = tempCanvas.getContext('2d')!;
      tCtx.drawImage(img, 0, 0);
      
      const imgData = tCtx.getImageData(0, 0, img.width, img.height);
      const data = imgData.data;
      
      const dataA = ctxA.createImageData(img.width, img.height);
      const dataB = ctxB.createImageData(img.width, img.height);
      
      let minXA = img.width, maxXA = 0, minYA = img.height, maxYA = 0;
      let minXB = img.width, maxXB = 0, minYB = img.height, maxYB = 0;
      let hasA = false, hasB = false;

      for (let y = 0; y < img.height; y++) {
        for (let x = 0; x < img.width; x++) {
          const idx = (y * img.width + x) * 4;
          if (data[idx + 3] === 0) continue; // skip transparent

          // Cross product to determine side of the line
          // (x2 - x1) * (y - y1) - (y2 - y1) * (x - x1)
          const crossProduct = (x2 - x1) * (y - y1) - (y2 - y1) * (x - x1);
          
          if (crossProduct > 0) {
            dataA.data[idx] = data[idx];
            dataA.data[idx+1] = data[idx+1];
            dataA.data[idx+2] = data[idx+2];
            dataA.data[idx+3] = data[idx+3];
            hasA = true;
            if (x < minXA) minXA = x; if (x > maxXA) maxXA = x;
            if (y < minYA) minYA = y; if (y > maxYA) maxYA = y;
          } else {
            dataB.data[idx] = data[idx];
            dataB.data[idx+1] = data[idx+1];
            dataB.data[idx+2] = data[idx+2];
            dataB.data[idx+3] = data[idx+3];
            hasB = true;
            if (x < minXB) minXB = x; if (x > maxXB) maxXB = x;
            if (y < minYB) minYB = y; if (y > maxYB) maxYB = y;
          }
        }
      }

      ctxA.putImageData(dataA, 0, 0);
      ctxB.putImageData(dataB, 0, 0);

      const createCroppedPart = async (
        sourceCanvas: HTMLCanvasElement, 
        minX: number, minY: number, maxX: number, maxY: number, 
        originalPart: CutoutPart
      ): Promise<CutoutPart> => {
        const pw = maxX - minX + 1;
        const ph = maxY - minY + 1;
        const cropCanvas = document.createElement('canvas');
        cropCanvas.width = pw; cropCanvas.height = ph;
        const cCtx = cropCanvas.getContext('2d')!;
        cCtx.drawImage(sourceCanvas, minX, minY, pw, ph, 0, 0, pw, ph);
        
        const dataUrl = cropCanvas.toDataURL('image/png');
        
        // Relocate anchors that fell into this part
        const newAnchors = originalPart.anchors
          .filter(a => {
             const ax = a.x; const ay = a.y;
             return ax >= minX && ax <= maxX && ay >= minY && ay <= maxY;
          })
          .map(a => ({ ...a, x: a.x - minX, y: a.y - minY }));

        return {
          id: Math.random().toString(36).substr(2, 9),
          originalDataUrl: dataUrl,
          processedDataUrl: dataUrl, // Requires re-processing later
          x: originalPart.x + minX,
          y: originalPart.y + minY,
          width: pw,
          height: ph,
          effects: { ...originalPart.effects },
          anchors: newAnchors
        };
      };

      Promise.all([
        hasA ? createCroppedPart(canvasA, minXA, minYA, maxXA, maxYA, part) : Promise.resolve(null),
        hasB ? createCroppedPart(canvasB, minXB, minYB, maxXB, maxYB, part) : Promise.resolve(null)
      ]).then(async ([partA, partB]) => {
         // Reprocess the new parts to ensure they have the effects applied
         if (partA) partA.processedDataUrl = await processPartEffects(partA.originalDataUrl, partA.effects);
         if (partB) partB.processedDataUrl = await processPartEffects(partB.originalDataUrl, partB.effects);
         resolve([partA, partB]);
      });
    };
    img.src = part.originalDataUrl;
  });
}