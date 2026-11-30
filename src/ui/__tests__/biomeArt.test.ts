import { BIOMES } from '../../levels/biomes';
import { BIOME_ART, islandPlace, islandStand, propPlace, type PicturePlace } from '../biomeArt';

function expectInside(place: PicturePlace, point: { x: number; y: number }) {
  expect(point.x).toBeGreaterThan(0);
  expect(point.x).toBeLessThan(place.width);
  expect(point.y).toBeGreaterThan(0);
  expect(point.y).toBeLessThan(place.height);
}

describe('biome pictures in the menus', () => {
  it('has an island and four decorations for every biome', () => {
    for (const { id } of BIOMES) {
      expect(BIOME_ART[id].island).toBeDefined();
      expect(BIOME_ART[id].props).toHaveLength(4);
    }
  });

  it('scales a picture and its anchor with the width it is shown at', () => {
    const small = islandPlace(100);
    const big = islandPlace(200);
    expect(big.height).toBeCloseTo(small.height * 2);
    expect(big.anchorX).toBeCloseTo(small.anchorX * 2);
    expect(big.anchorY).toBeCloseTo(small.anchorY * 2);
    expect(islandStand('desert', 200).y).toBeCloseTo(islandStand('desert', 100).y * 2);
  });

  it("keeps the anchors and the player's spot on every island inside the pictures", () => {
    const island = islandPlace(184);
    expectInside(island, { x: island.anchorX, y: island.anchorY });
    for (const { id } of BIOMES) expectInside(island, islandStand(id, 184));
    const prop = propPlace(70);
    expectInside(prop, { x: prop.anchorX, y: prop.anchorY });
  });
});
