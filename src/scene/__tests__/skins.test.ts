import { SKINS, isSkinUnlocked, skinById } from '../skins';

describe('skins', () => {
  it('have unique ids, the first is free and costs only go up', () => {
    expect(new Set(SKINS.map((s) => s.id)).size).toBe(SKINS.length);
    expect(SKINS[0]?.cost).toBe(0);
    SKINS.forEach((skin, i) => {
      const previous = SKINS[i - 1];
      if (previous) expect(skin.cost).toBeGreaterThan(previous.cost);
    });
  });

  it('unlock with enough stars', () => {
    const ocean = skinById('ocean');
    expect(isSkinUnlocked(ocean, ocean.cost - 1)).toBe(false);
    expect(isSkinUnlocked(ocean, ocean.cost)).toBe(true);
  });

  it('falls back to the classic skin for unknown ids', () => {
    expect(skinById('nope').id).toBe('classic');
  });
});
