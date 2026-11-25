import { directionForSwipe } from '../swipeMapping';
import { screenBasis, toScreen } from '../view';

describe('directionForSwipe', () => {
  const basis = screenBasis();

  it('ignores short touches', () => {
    expect(directionForSwipe(5, 5, basis)).toBeNull();
  });

  it('maps a swipe along the on-screen image of each board axis to that direction', () => {
    const cases = [
      ['east', { x: 1, y: 0, z: 0 }],
      ['west', { x: -1, y: 0, z: 0 }],
      ['south', { x: 0, y: 0, z: 1 }],
      ['north', { x: 0, y: 0, z: -1 }],
    ] as const;
    for (const [direction, world] of cases) {
      const s = toScreen(world, basis);
      expect(directionForSwipe(s.x * 100, s.y * 100, basis)).toBe(direction);
    }
  });

  it('with the isometric camera, diagonal swipes follow the board axes', () => {
    // camera looks from the south-east: east goes down-right, south goes down-left
    expect(directionForSwipe(80, 60, basis)).toBe('east');
    expect(directionForSwipe(-80, -60, basis)).toBe('west');
    expect(directionForSwipe(-80, 60, basis)).toBe('south');
    expect(directionForSwipe(80, -60, basis)).toBe('north');
  });

  it('screen basis is orthonormal', () => {
    const { right, up } = basis;
    expect(Math.hypot(right.x, right.y, right.z)).toBeCloseTo(1);
    expect(Math.hypot(up.x, up.y, up.z)).toBeCloseTo(1);
    expect(right.x * up.x + right.y * up.y + right.z * up.z).toBeCloseTo(0);
    expect(right.y).toBeCloseTo(0); // horizon stays level
  });
});
