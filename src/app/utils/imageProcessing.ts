import { useRef, useEffect, useState } from 'react';

export interface ProcessSettings {
  threshold: number;
  invert: boolean;
  smoothness: number;
}

export function useSilhouetteProcessor(imageUrl: string | null, settings: ProcessSettings) {
  const [processedUrl, setProcessedUrl] = useState<string | null>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const imgRef = useRef<HTMLImageElement>(null);

  useEffect(() => {
    if (!imageUrl) {
      setProcessedUrl(null);
      return;
    }

    const img = new Image();
    img.onload = () => {
      imgRef.current = img;
      processImage();
    };
    img.src = imageUrl;

    function processImage() {
      if (!imgRef.current || !canvasRef.current) return;
      
      const img = imgRef.current;
      const canvas = canvasRef.current;
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      if (!ctx) return;

      // Set canvas to image dimensions
      canvas.width = img.width;
      canvas.height = img.height;

      // Draw original image
      ctx.drawImage(img, 0, 0);

      // Get pixel data
      const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const data = imageData.data;

      for (let i = 0; i < data.length; i += 4) {
        const r = data[i];
        const g = data[i + 1];
        const b = data[i + 2];
        const a = data[i + 3];

        // Skip fully transparent pixels early if we aren't inverting the whole canvas
        if (a === 0) continue;

        // Calculate relative luminance
        const luminance = 0.299 * r + 0.587 * g + 0.114 * b;

        // Apply threshold
        let isDark = luminance < settings.threshold;
        
        if (settings.invert) {
           isDark = !isDark;
        }

        if (isDark) {
          // Set to stark black (Lotte Reiniger style)
          data[i] = 0;     // R
          data[i + 1] = 0; // G
          data[i + 2] = 0; // B
          data[i + 3] = a; // Keep original alpha to preserve existing edges
        } else {
          // Set to transparent
          data[i + 3] = 0; // Alpha
        }
      }

      ctx.putImageData(imageData, 0, 0);

      // Simple smoothing to emulate paper cuts (very basic blur)
      if (settings.smoothness > 0) {
        ctx.filter = `blur(${settings.smoothness}px)`;
        ctx.drawImage(canvas, 0, 0);
        
        // Re-threshold after blur to sharpen the edge (vector-like look)
        const smoothedData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const sData = smoothedData.data;
        for (let i = 0; i < sData.length; i += 4) {
            if (sData[i+3] > 128) {
                sData[i] = 0; sData[i+1] = 0; sData[i+2] = 0; sData[i+3] = 255;
            } else {
                sData[i+3] = 0;
            }
        }
        ctx.putImageData(smoothedData, 0, 0);
        ctx.filter = 'none';
      }

      setProcessedUrl(canvas.toDataURL('image/png'));
    }

  }, [imageUrl, settings]);

  return { processedUrl, canvasRef };
}
