/**
 * Extrae los 2 colores dominantes más representativos de un logo imagen (PNG/JPG/WebP/SVG)
 * usando Canvas 2D en el navegador, ignorando transparencia, blanco puro y negro puro.
 */

export interface ExtractedPalette {
  primary: string;
  secondary: string;
}

function rgbToHex(r: number, g: number, b: number): string {
  const clamp = (v: number) => Math.max(0, Math.min(255, Math.round(v)));
  return (
    '#' +
    [clamp(r), clamp(g), clamp(b)]
      .map((v) => v.toString(16).padStart(2, '0'))
      .join('')
  );
}

function shiftSecondaryHex(r: number, g: number, b: number): string {
  // Deriva un tono armonioso si el logo es monocromático
  const nr = Math.min(255, Math.round(r * 0.8 + 45));
  const ng = Math.min(255, Math.round(g * 0.85 + 25));
  const nb = Math.min(255, Math.round(b * 0.9 + 60));
  return rgbToHex(nr, ng, nb);
}

function colorDistance(
  a: { r: number; g: number; b: number },
  b: { r: number; g: number; b: number }
): number {
  return Math.hypot(a.r - b.r, a.g - b.g, a.b - b.b);
}

export function extractDominantColorsFromDataUrl(
  dataUrl: string
): Promise<ExtractedPalette | null> {
  return new Promise((resolve) => {
    if (typeof window === 'undefined') {
      resolve(null);
      return;
    }

    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const size = 48;
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(null);
          return;
        }

        ctx.drawImage(img, 0, 0, size, size);
        const { data } = ctx.getImageData(0, 0, size, size);

        const buckets = new Map<
          string,
          { r: number; g: number; b: number; weight: number }
        >();

        for (let i = 0; i < data.length; i += 4) {
          const r = data[i];
          const g = data[i + 1];
          const b = data[i + 2];
          const a = data[i + 3];

          // Ignorar píxeles transparentes
          if (a < 120) continue;

          const max = Math.max(r, g, b);
          const min = Math.min(r, g, b);
          const saturation = max === 0 ? 0 : (max - min) / max;

          // Ignorar fondos blancos o negros casi puros
          if (r > 238 && g > 238 && b > 238) continue;
          if (r < 20 && g < 20 && b < 20) continue;

          // Cuantizar en bloques de 24 para agrupar tonos cercanos
          const qr = Math.round(r / 24) * 24;
          const qg = Math.round(g / 24) * 24;
          const qb = Math.round(b / 24) * 24;
          const key = `${qr},${qg},${qb}`;

          // Ponderar ligeramente más los tonos vivos del logo frente a grises
          const weight = 1 + saturation * 2.5;
          const prev = buckets.get(key);
          if (prev) {
            prev.r = (prev.r * prev.weight + r * weight) / (prev.weight + weight);
            prev.g = (prev.g * prev.weight + g * weight) / (prev.weight + weight);
            prev.b = (prev.b * prev.weight + b * weight) / (prev.weight + weight);
            prev.weight += weight;
          } else {
            buckets.set(key, { r, g, b, weight });
          }
        }

        const sorted = Array.from(buckets.values()).sort(
          (a, b) => b.weight - a.weight
        );

        if (sorted.length === 0) {
          resolve(null);
          return;
        }

        const primary = sorted[0];
        const secondaryCandidate = sorted.find(
          (c) => colorDistance(primary, c) > 65
        );

        resolve({
          primary: rgbToHex(primary.r, primary.g, primary.b),
          secondary: secondaryCandidate
            ? rgbToHex(
                secondaryCandidate.r,
                secondaryCandidate.g,
                secondaryCandidate.b
              )
            : shiftSecondaryHex(primary.r, primary.g, primary.b),
        });
      } catch {
        resolve(null);
      }
    };
    img.onerror = () => resolve(null);
    img.src = dataUrl;
  });
}
