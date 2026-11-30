import { BIOMES } from '../../levels/biomes';
import { MECHANICS } from '../../levels/mechanics';
import { gradientPixels } from '../BiomeTheme';
import { BIOME_THEMES, themeOfBiome } from '../biomeThemes';
import { COLORS } from '../theme';

const HEX = /^#[0-9a-f]{6}$/i;

describe('biome themes', () => {
  it.each(BIOMES.map((biome) => [biome.id, biome] as const))('%s has a full palette and a sky', (id, biome) => {
    const theme = BIOME_THEMES[id];
    expect(theme.id).toBe(id);
    expect(Object.keys(theme.palette).sort()).toEqual(Object.keys(COLORS).sort());
    for (const color of [...Object.values(theme.palette), ...theme.sky]) expect(color).toMatch(HEX);
    // The biome's own mechanic is the one drawn in its full style.
    expect(theme.signature).toBe(biome.mechanic);
  });

  it('every mechanic is the signature of exactly one biome', () => {
    const signatures = Object.values(BIOME_THEMES).flatMap((theme) => (theme.signature ? [theme.signature] : []));
    expect([...signatures].sort()).toEqual([...MECHANICS].sort());
  });

  it('biomes look different from each other: no two share their floor colours', () => {
    const floors = Object.values(BIOME_THEMES).map((theme) => `${theme.palette.tileLight}/${theme.palette.tileDark}`);
    expect(new Set(floors).size).toBe(floors.length);
  });

  it('picks the theme by biome index, the first one when out of range', () => {
    expect(themeOfBiome(1).id).toBe('winter');
    expect(themeOfBiome(6).id).toBe('space');
    expect(themeOfBiome(99).id).toBe('meadow');
  });
});

describe('sky gradient', () => {
  it('runs from the bottom colour in the first row to the top colour in the last', () => {
    const pixels = gradientPixels('#ffffff', '#000000', 4);
    expect([...pixels.slice(0, 4)]).toEqual([0, 0, 0, 255]);
    expect([...pixels.slice(12, 16)]).toEqual([255, 255, 255, 255]);
  });
});
