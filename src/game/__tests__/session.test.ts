import { applyMove, createSession, restart } from '../session';
import { level } from '../__fixtures__/level';

const board = level(['S##G']);

describe('session', () => {
  it('starts at the level start with no moves', () => {
    const session = createSession(board);
    expect(session.state.block).toEqual(board.start);
    expect(session.moves).toBe(0);
    expect(session.status).toBe('playing');
  });

  it('counts moves and reports the outcome', () => {
    const first = applyMove(createSession(board), 'east');
    expect(first.outcome).toBe('moved');
    expect(first.session.moves).toBe(1);
    const second = applyMove(first.session, 'east');
    expect(second.outcome).toBe('won');
    expect(second.session.status).toBe('won');
    expect(second.session.moves).toBe(2);
  });

  it('a fall ends the attempt', () => {
    const fell = applyMove(createSession(board), 'west').session;
    expect(fell.status).toBe('fell');
    expect(applyMove(fell, 'east').outcome).toBeNull();
  });

  it('ignores moves after the level is finished', () => {
    const won = applyMove(applyMove(createSession(board), 'east').session, 'east').session;
    const after = applyMove(won, 'west');
    expect(after.outcome).toBeNull();
    expect(after.session).toBe(won);
  });

  it('restart resets everything, including crumbled tiles and coins', () => {
    const tricky = level(['Sxx#', '#c#G']);
    const moved = applyMove(applyMove(createSession(tricky), 'east').session, 'east').session;
    expect(moved.state.broken).not.toBe(0);
    expect(restart(moved)).toEqual(createSession(tricky));
  });
});
