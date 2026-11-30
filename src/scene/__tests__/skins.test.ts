import { SKINS, codeHash, isSkinOwned, skinById, skinForCode, visibleSkins } from '../skins';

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

  it('free skins are always owned, the others once bought', () => {
    expect(isSkinOwned(skinById('classic'), [])).toBe(true);
    expect(isSkinOwned(skinById('neon'), [])).toBe(false);
    expect(isSkinOwned(skinById('neon'), ['neon'])).toBe(true);
  });

  it('every skin has a name and a swatch', () => {
    for (const skin of SKINS) {
      expect(skin.swatch.length).toBeGreaterThan(0);
      expect(skin.name.pl.length).toBeGreaterThan(0);
      expect(skin.name.en.length).toBeGreaterThan(0);
    }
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
      expect(isSkinOwned(leopard, [])).toBe(false);
      expect(isSkinOwned(leopard, ['leopard'])).toBe(true);
    });
  });
});
