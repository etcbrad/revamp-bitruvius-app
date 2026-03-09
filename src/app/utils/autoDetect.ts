export async function autoDetectParts(
  imageUrl: string,
  tolerance = 60 // higher tolerance to catch compression artifacts/whites
): Promise<Array<{ x: number; y: number; width: number; height: number; dataUrl: string }>> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = img.width;
      canvas.height = img.height;
      const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
      ctx.drawImage(img, 0, 0);

      const width = canvas.width;
      const height = canvas.height;
      const imageData = ctx.getImageData(0, 0, width, height);
      const data = imageData.data;

      // Guess background color by averaging corners
      const corners = [
        [data[0], data[1], data[2]],
        [data[(width - 1) * 4], data[(width - 1) * 4 + 1], data[(width - 1) * 4 + 2]],
        [data[(height - 1) * width * 4], data[(height - 1) * width * 4 + 1], data[(height - 1) * width * 4 + 2]],
        [data[((height * width) - 1) * 4], data[((height * width) - 1) * 4 + 1], data[((height * width) - 1) * 4 + 2]],
      ];
      
      const bg = corners[0];

      function colorDistance(r1: number, g1: number, b1: number, r2: number, g2: number, b2: number) {
        return Math.sqrt((r1 - r2) ** 2 + (g1 - g2) ** 2 + (b1 - b2) ** 2);
      }

      function isBackground(idx: number) {
        const p = idx * 4;
        const a = data[p + 3];
        if (a < 10) return true;
        
        const dist = colorDistance(data[p], data[p + 1], data[p + 2], bg[0], bg[1], bg[2]);
        // Special case: if background is very light (white), treat anything bright as bg to combat fringing
        if (bg[0] > 200 && bg[1] > 200 && bg[2] > 200) {
            const luminance = 0.299 * data[p] + 0.587 * data[p+1] + 0.114 * data[p+2];
            if (luminance > 220) return true;
        }

        return dist < tolerance;
      }

      const visited = new Uint8Array(width * height);
      const parts: Array<{ x: number; y: number; width: number; height: number; dataUrl: string }> = [];

      for (let y = 0; y < height; y++) {
        for (let x = 0; x < width; x++) {
          const idx = y * width + x;
          if (visited[idx]) continue;

          if (isBackground(idx)) {
            visited[idx] = 1;
            continue;
          }

          let minX = x, maxX = x, minY = y, maxY = y;
          const componentPixels: number[] = [];
          
          const queue = [idx];
          visited[idx] = 1;

          let head = 0;
          while (head < queue.length) {
            const curr = queue[head++];
            const cx = curr % width;
            const cy = Math.floor(curr / width);

            if (cx < minX) minX = cx;
            if (cx > maxX) maxX = cx;
            if (cy < minY) minY = cy;
            if (cy > maxY) maxY = cy;

            componentPixels.push(curr);

            const neighbors = [
              curr - 1,
              curr + 1,
              curr - width,
              curr + width,
              curr - width - 1,
              curr - width + 1,
              curr + width - 1,
              curr + width + 1
            ];

            for (const n of neighbors) {
              if (n >= 0 && n < width * height && !visited[n]) {
                const nx = n % width;
                const ny = Math.floor(n / width);
                if (Math.abs(nx - cx) <= 1 && Math.abs(ny - cy) <= 1) {
                  if (!isBackground(n)) {
                    visited[n] = 1;
                    queue.push(n);
                  }
                }
              }
            }
          }

          if (componentPixels.length > 50) {
            const pad = 2;
            minX = Math.max(0, minX - pad);
            minY = Math.max(0, minY - pad);
            maxX = Math.min(width - 1, maxX + pad);
            maxY = Math.min(height - 1, maxY + pad);

            const pw = maxX - minX + 1;
            const ph = maxY - minY + 1;

            const pCanvas = document.createElement('canvas');
            pCanvas.width = pw;
            pCanvas.height = ph;
            const pCtx = pCanvas.getContext('2d')!;
            const pImageData = pCtx.createImageData(pw, ph);

            for (const p of componentPixels) {
              const px = p % width;
              const py = Math.floor(p / width);
              const destIdx = ((py - minY) * pw + (px - minX)) * 4;
              const srcIdx = p * 4;
              
              // Only transfer completely if it's not a white fringe
              pImageData.data[destIdx] = data[srcIdx];
              pImageData.data[destIdx + 1] = data[srcIdx + 1];
              pImageData.data[destIdx + 2] = data[srcIdx + 2];
              pImageData.data[destIdx + 3] = data[srcIdx + 3];
            }
            
            pCtx.putImageData(pImageData, 0, 0);

            parts.push({
              x: minX,
              y: minY,
              width: pw,
              height: ph,
              dataUrl: pCanvas.toDataURL('image/png')
            });
          }
        }
      }

      resolve(parts);
    };
    img.src = imageUrl;
  });
}
