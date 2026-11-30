import {
  DRAG_TURN,
  IDLE_AFTER,
  IDLE_SPIN,
  MAX_PITCH,
  MIN_PITCH,
  createSpin,
  dragSpin,
  neighbourSkin,
  releaseSpin,
  stepSpin,
} from '../skinViewerMotion';

describe('skin viewer spin', () => {
  it('turns with the finger and tilts within limits', () => {
    const spin = createSpin();
    dragSpin(spin, 100, 0);
    expect(spin.yaw).toBeCloseTo(100 * DRAG_TURN);
    dragSpin(spin, 0, 10_000);
    expect(spin.pitch).toBe(MAX_PITCH);
    dragSpin(spin, 0, -20_000);
    expect(spin.pitch).toBe(MIN_PITCH);
  });

  it('holds still while the finger is down', () => {
    const spin = createSpin();
    dragSpin(spin, 10, 0);
    const yaw = spin.yaw;
    stepSpin(spin, 5);
    expect(spin.yaw).toBe(yaw);
  });

  it('keeps spinning after a flick, slowing down', () => {
    const spin = createSpin();
    dragSpin(spin, 0, 0);
    releaseSpin(spin, 300);
    const start = spin.velocity;
    expect(start).toBeGreaterThan(0);
    stepSpin(spin, 0.5);
    expect(spin.velocity).toBeLessThan(start);
    expect(spin.velocity).toBeGreaterThan(0);
  });

  it('goes back to the slow turntable spin when left alone', () => {
    const spin = createSpin();
    dragSpin(spin, 0, 0);
    releaseSpin(spin, 0);
    stepSpin(spin, IDLE_AFTER / 2);
    const yaw = spin.yaw;
    stepSpin(spin, IDLE_AFTER);
    expect(spin.yaw).toBeGreaterThan(yaw);
    const later = spin.yaw;
    stepSpin(spin, 1);
    expect(spin.yaw - later).toBeCloseTo(IDLE_SPIN);
  });
});

describe('neighbourSkin', () => {
  const ids = ['classic', 'mint', 'zebra'];

  it('steps forward and back', () => {
    expect(neighbourSkin(ids, 'mint', 1)).toBe('zebra');
    expect(neighbourSkin(ids, 'mint', -1)).toBe('classic');
  });

  it('wraps around at both ends', () => {
    expect(neighbourSkin(ids, 'zebra', 1)).toBe('classic');
    expect(neighbourSkin(ids, 'classic', -1)).toBe('zebra');
  });

  it('starts from the first skin when the current one is not in the list', () => {
    expect(neighbourSkin(ids, 'unknown', 1)).toBe('mint');
    expect(neighbourSkin([], 'classic', 1)).toBe('classic');
  });
});
