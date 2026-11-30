import { createContext, useContext, useEffect, useMemo, type ReactNode } from 'react';
import { Color, DataTexture, SRGBColorSpace } from 'three';

import type { Mechanic } from '../levels/mechanics';
import { BIOME_THEMES, type BiomeTheme } from './biomeThemes';

/**
 * The biome theme of a scene. Provided inside each Canvas (so it never depends on R3F bridging React context);
 * outside a provider the scene looks like the first biome.
 */
const BiomeThemeContext = createContext<BiomeTheme>(BIOME_THEMES.meadow);

export function BiomeThemeProvider({ theme, children }: { theme: BiomeTheme; children: ReactNode }) {
  return <BiomeThemeContext.Provider value={theme}>{children}</BiomeThemeContext.Provider>;
}

export function useBiomeTheme(): BiomeTheme {
  return useContext(BiomeThemeContext);
}

/** Whether `mechanic` is the biome's own: then it is drawn in its full style (ice, gold, wood, rafts, lava, portals). */
export function useSignature(mechanic: Mechanic): boolean {
  return useContext(BiomeThemeContext).signature === mechanic;
}

const SKY_STEPS = 64;

/** Pixels of a vertical gradient, top row first (`top` to `bottom`), for a 1-pixel-wide texture. */
export function gradientPixels(top: string, bottom: string, steps = SKY_STEPS): Uint8Array {
  const from = new Color(top);
  const to = new Color(bottom);
  const color = new Color();
  const pixels = new Uint8Array(steps * 4);
  for (let i = 0; i < steps; i++) {
    // DataTexture rows start at the bottom of the image.
    color.copy(to).lerp(from, i / (steps - 1));
    pixels[i * 4] = Math.round(color.r * 255);
    pixels[i * 4 + 1] = Math.round(color.g * 255);
    pixels[i * 4 + 2] = Math.round(color.b * 255);
    pixels[i * 4 + 3] = 255;
  }
  return pixels;
}

/** The theme's sky as the scene background: a screen-filling gradient, painted once per theme. */
export function SkyBackground() {
  const { sky } = useBiomeTheme();
  const [top, bottom] = sky;
  const texture = useMemo(() => {
    const result = new DataTexture(gradientPixels(top, bottom), 1, SKY_STEPS);
    result.colorSpace = SRGBColorSpace;
    result.needsUpdate = true;
    return result;
  }, [top, bottom]);
  useEffect(() => () => texture.dispose(), [texture]);
  return <primitive attach="background" object={texture} />;
}
