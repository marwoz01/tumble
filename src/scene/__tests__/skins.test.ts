import { SKINS, codeHash, isSkinUnlocked, skinById, skinForCode, visibleSkins } from '../skins';

describe('skins', () => {
  it('have unique ids, the first is free and costs only go up', () => {
    const regular = SKINS.filter((s) => s.secretCode === undefined);
    expect(new Set(SKINS.map((s) => s.id)).size).toBe(SKINS.length);
    expect(regular[0]?.cost).toBe(0);
    regular.forEach((skin, i) => {
      const previous = regular[i - 1];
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

  describe('secret skin', () => {
    it('the code unlocks the leopard skin, ignoring case, spaces and accents', () => {
      for (const code of ['PANTERKA', 'panterka', ' Pan-Terka ', 'pąntęrka']) expect(skinForCode(code)?.id).toBe('leopard');
    });

    it('other codes unlock nothing', () => {
      for (const code of ['', '   ', 'PANTERA', 'TUMBLE', 'classic']) expect(skinForCode(code)).toBeNull();
    });

    it('only a hash of the code is stored', () => {
      const leopard = skinById('leopard');
      expect(leopard.secretCode).toBe(codeHash('PANTERKA'));
    });

    it('stays hidden and locked until found, whatever the stars', () => {
      const leopard = skinById('leopard');
      expect(visibleSkins([]).map((s) => s.id)).not.toContain('leopard');
      expect(visibleSkins(['leopard']).map((s) => s.id)).toContain('leopard');
      expect(isSkinUnlocked(leopard, 999, [])).toBe(false);
      expect(isSkinUnlocked(leopard, 0, ['leopard'])).toBe(true);
    });
  });
});
