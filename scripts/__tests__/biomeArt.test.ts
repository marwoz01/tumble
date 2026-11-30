import frames from '../../assets/biomes/frames.json';
import { BIOMES, type BiomeId } from '../../src/levels/biomes';
import { ISLANDS, biomeArt, islandsOf } from '../biomeArt';

const IDS: BiomeId[] = BIOMES.map((biome) => biome.id);

/** The cells of an island map that are land: everything but sky and rope bridges. */
function landOf(map: readonly string[]): [number, number][] {
  return map.flatMap((row, z) => [...row].flatMap((char, x): [number, number][] => (char === ' ' || char === '=' ? [] : [[x, z]])));
}

describe('biome pictures', () => {
  const art = biomeArt();

  it.each(IDS)('draws an island and four decorations for %s', (id) => {
    const files = art.jobs.map((job) => job.file);
    expect(files).toContain(`${id}-island.png`);
    for (const n of [0, 1, 2, 3]) expect(files).toContain(`${id}-prop-${n}.png`);
  });

  it('draws every picture of a set at one size and scale, so they line up in the menus', () => {
    const islands = art.jobs.filter((job) => job.file.endsWith('-island.png'));
    const props = art.jobs.filter((job) => job.file.includes('-prop-'));
    for (const set of [islands, props]) {
      const [first] = set;
      for (const job of set) {
        expect({ file: job.file, width: job.width, height: job.height, camera: job.camera }).toEqual({
          file: job.file,
          width: first?.width,
          height: first?.height,
          camera: first?.camera,
        });
      }
    }
  });

  it.each(IDS)('builds the %s island from rectangles of land, so each rock fits under its tiles', (id) => {
    for (const part of islandsOf(landOf(ISLANDS[id].map))) {
      const xs = part.map(([x]) => x);
      const zs = part.map(([, z]) => z);
      const area = (Math.max(...xs) - Math.min(...xs) + 1) * (Math.max(...zs) - Math.min(...zs) + 1);
      expect(part).toHaveLength(area);
    }
  });

  it.each(IDS)("stands the player's block on a free tile of the %s island", (id) => {
    const [x, z] = ISLANDS[id].stand;
    // Floor, a raft or a risen lava stone: nothing stands there yet.
    expect(['.', 'R', 'L', 'K']).toContain(ISLANDS[id].map[z]?.[x]);
  });

  it('matches the frames the menus read (run `npm run art` after changing the pictures)', () => {
    expect({ island: frames.island, prop: frames.prop, stands: frames.stands }).toEqual(art.frames);
  });
});
